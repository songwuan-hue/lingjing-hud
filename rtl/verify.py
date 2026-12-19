"""Cycle-level test of the synthesized ASCII AIGER netlist. Python 3.9+.
Each bit of a Python integer is a separate testbench lane. Only the reference
model knows the dice rules. The circuit model evaluates the gates written
by Yosys. One step advances all flip-flops on one synchronous clock edge.
"""
import csv
import hashlib
import itertools
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CASES = list(itertools.product(range(8), repeat=3))
MASK = (1 << len(CASES)) - 1


def pack(flags):
    return sum(1 << i for i, flag in enumerate(flags) if flag)


def check(value, expected, name):
    if value != expected:
        raise AssertionError(f"{name}: got {value}, expected {expected}")


class Circuit:
    def __init__(self, path):
        lines = iter(path.read_text(encoding='utf-8').splitlines())
        header = next(lines).split()
        check(header[0], 'aag', 'format')
        m, i, l, o, a = map(int, header[1:6])
        check(m, i + l + a, 'literal allocation')
        self.input_ids = [int(next(lines)) for _ in range(i)]
        self.flops = [tuple(map(int, next(lines).split()[:2])) for _ in range(l)]
        self.output_ids = [int(next(lines)) for _ in range(o)]
        self.gates = [tuple(map(int, next(lines).split())) for _ in range(a)]
        for y, p, q in self.gates:
            if y % 2 or p >= y or q >= y:
                raise ValueError("Expected a topologically sorted netlist")
        self.inputs, self.outputs = {}, {}
        for item in lines:
            if item == 'c':
                break
            tag, name = item.split(' ', 1)
            if tag[0] == 'i':
                self.inputs[name] = self.input_ids[int(tag[1:])]
            elif tag[0] == 'o':
                self.outputs[name] = self.output_ids[int(tag[1:])]
        check(len(self.inputs), 12, 'input bits')
        check(len(self.outputs), 163, 'output bits')
        self.v = [0, MASK] * (m + 1)

    def set_lit(self, index, data):
        self.v[index] = data
        self.v[index ^ 1] = data ^ MASK

    def evaluate(self):
        data = self.v
        for y, p, q in self.gates:
            data[y] = data[p] & data[q]
            data[y ^ 1] = data[y] ^ MASK

    def step(self, reset=0, start=0, cases=None):
        # In synchronous AIGER, updating all flop states is the clock event.
        port = {'clk': MASK, 'rst': reset, 'start': start}
        if cases is not None:
            for j in range(3):
                for b in range(3):
                    port[f'die{j}[{b}]'] = pack((x[j] >> b) & 1 for x in cases)
        for name, literal in self.inputs.items():
            self.set_lit(literal, port.get(name, 0))
        self.evaluate()
        next_values = [self.v[d] for _, d in self.flops]
        for (q, _), value in zip(self.flops, next_values):
            self.set_lit(q, value)
        self.evaluate()

    def bits(self, name):
        return self.v[self.outputs[name]]

    def byte(self, name, lane, lo=0):
        return sum(((self.bits(f'{name}[{lo + i}]') >> lane) & 1) << i
                   for i in range(8))

    def result(self, lane):
        return [self.byte(field, lane)
                for field in ('total', 'n_small', 'n_big', 'n_triple')] + [
                    self.byte('sums', lane, 8 * j) for j in range(16)]


def golden(known):
    """Independent reference: filter all 216 equally likely ordered outcomes."""
    if 7 in known:
        return [0] * 20
    histogram = [0] * 16
    low = high = triples = count = 0
    for outcome in itertools.product(range(1, 7), repeat=3):
        if any(x and x != y for x, y in zip(known, outcome)):
            continue
        count += 1
        points = sum(outcome)
        histogram[points - 3] += 1
        if len(set(outcome)) == 1:
            triples += 1
        elif 4 <= points <= 10:
            low += 1
        elif 11 <= points <= 17:
            high += 1
    check(low + high + triples, count, 'reference partition')
    return [count, low, high, triples] + histogram


def run(dut, cases, inject_busy_start=False):
    latency = [0 if 7 in x else 6 ** x.count(0) for x in cases]
    invalid = pack(x == 0 for x in latency)
    dut.step(start=MASK, cases=cases)
    rows = []
    for t in range(218):
        active = pack(t < x for x in latency)
        check(dut.bits('busy'), active, f'busy at {t}')
        check(dut.bits('done'), pack(t == x for x in latency), f'done at {t}')
        check(dut.bits('error'), invalid if t == 0 else 0, f'error at {t}')
        for i, known in enumerate(cases):
            if t == latency[i]:
                expected = golden(known)
                actual = dut.result(i)
                check(actual, expected, f'counts for {known}')
                if 7 not in known:
                    rows.append([*known, *actual])
        # All input dice change to zero after request acceptance.
        dut.step(start=active if inject_busy_start else 0)
    for i, known in enumerate(cases):
        check(dut.result(i), golden(known), f'hold for {known}')
    check(len(rows), 343, 'valid inputs')
    return sorted(rows)


def main():
    path = HERE / 'dice3_counts.aag'
    dut = Circuit(path)
    # Stress synchronous reset in the middle of a calculation.
    for q, _ in dut.flops:
        dut.set_lit(q, MASK)
    dut.step(reset=MASK, start=MASK)
    dut.step(start=MASK, cases=[(0, 0, 0)] * 512)
    for _ in range(5):
        dut.step()
    check(dut.bits('busy'), MASK, 'mid-count state')
    dut.step(reset=MASK, start=MASK)
    for name in dut.outputs:
        check(dut.bits(name), 0, 'reset ' + name)
    rows = run(dut, CASES)
    # Reverse the lane order and immediately run again without reset.
    check(run(dut, CASES[::-1], True), rows, 'second batch with spurious starts')
    check(rows[0][3:7], [216, 105, 105, 6], 'all concealed')
    if '--export' in sys.argv:
        with (HERE / 'counts.csv').open('w', newline='', encoding='ascii') as f:
            out = csv.writer(f)
            out.writerow(['die0', 'die1', 'die2', 'total', 'small', 'big', 'triple']
                         + [f'sum_{i}' for i in range(3, 19)])
            out.writerows(rows)
    print(f'PASS {len(dut.flops)} flip-flops, {len(dut.gates)} AND nodes.')
    print('PASS 343 legal inputs, 169 rejected inputs, 2 batches (1024 transactions).')
    print('PASS histogram 3..18, partition, idle hold, start while busy, reset, latency.')
    print('000 ->', rows[0][3:])
    for file in ('dice3_counts.v', 'synth.ys', 'dice3_counts.aag', 'verify.py'):
        print(hashlib.sha256((HERE / file).read_bytes()).hexdigest(), file)


if __name__ == '__main__':
    main()
