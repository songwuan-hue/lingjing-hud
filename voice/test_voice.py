"""Tests for the loopback speech adapter. No real recordings or models."""
import array
import unittest
import server


def block(samples, amplitude=0):
    return array.array("h", [amplitude] * 320 * samples).tobytes()


class ScriptedEngine:
    def __init__(self):
        self.calls = []

    def transcribe(self, pcm):
        self.calls.append(pcm)
        return ["签约一百家", "三家付款"][len(self.calls) - 1]


class AudioTests(unittest.TestCase):
    def test_silence(self):
        self.assertEqual(server.transcribe(ScriptedEngine(), block(400)), [])

    def test_click_noise(self):
        self.assertEqual(list(server.segments(block(2, 2000) + block(30))), [])

    def test_utterance_splitting(self):
        engine = ScriptedEngine()
        pcm = block(20) + block(30, 1500) + block(35) + block(42, 2300) + block(25)
        lines = server.transcribe(engine, pcm)
        self.assertEqual(lines, [[.30, 1.12, "签约一百家"], [1.60, 2.66, "三家付款"]])
        self.assertEqual(len(engine.calls), 2)

    def test_short_gap_preserved(self):
        pcm = block(20, 450) + block(12) + block(25, 700)
        self.assertEqual(len(list(server.segments(pcm))), 1)

    def test_engine_input_contract(self):
        # Validate inputs without loading a native DLL or an acoustic model.
        engine = server.Engine.__new__(server.Engine)
        self.assertEqual(engine.transcribe(b""), "")
        with self.assertRaises(ValueError):
            engine.transcribe(b"x")
        with self.assertRaises(TypeError):
            engine.transcribe("x")


if __name__ == "__main__":
    unittest.main()

