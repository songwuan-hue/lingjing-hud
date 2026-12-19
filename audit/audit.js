/* 灵镜 · 投前核验 | SPDX-License-Identifier: MIT
 * 只分析当前 JSON。金额单位人民币元，均为非负整数。
 * Node: const {analyze} = require('./audit.js')
 * Browser: window.LensAudit.analyze(input)
 */
(function (root) {
  'use strict';
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  function number(value, label, limit = 1e12) {
    check(Number.isSafeInteger(value) && value >= 0 && value <= limit, label + '须为限额内的非负整数');
    return value;
  }
  function text(value, label, max = 100) {
    check(typeof value === 'string' && value.length <= max && value === value.trim() &&
          value.length > 0 && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value), label + '格式有误');
    return value;
  }
  function id(value) {
    check(/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(text(value, '编号', 40)), '编号仅允许字母、数字、短横线及下划线');
    return value;
  }
  function date(value, label) {
    const s = text(value, label, 10);
    const t = Date.parse(s + 'T00:00:00Z');
    check(/^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(t) &&
      new Date(t).toISOString().slice(0, 10) === s, label + '日期无效');
    return s;
  }
  function rows(array, label, required) {
    check(Array.isArray(array) && array.length <= 20000 && (!required || array.length), label + '格式或条数有误');
    const seen = new Set();
    for (const r of array) {
      check(r && typeof r === 'object', label + '有空行');
      const key = id(r.id);
      check(!seen.has(key), label + '编号重复 ' + key);
      seen.add(key);
    }
  }
  function period(end) {
    const d = new Date(date(end, '截止日') + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    check(d.getUTCDate() === 1, '截止日应为月末');
    return [3, 2, 1].map(offset =>
      new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - offset, 1)).toISOString().slice(0, 7));
  }
  function analyze(data) {
    check(data && data.deck && data.deck.currency === 'CNY', '需要人民币口径的融资材料');
    const { deck, contracts, payments, cashflow } = data;
    const project = text(deck.project, '项目名', 50);
    const product = text(deck.product, '产品');
    const claimedSigned = number(deck.signed, '声明签约数', 2e7);
    const claimedPaid = number(deck.paid, '声明打款数', 2e7);
    check(claimedPaid <= claimedSigned, '声明打款数超过声明签约数，请核对材料');
    const months = period(deck.asOf);
    rows(contracts, '合同台账', true);
    rows(payments, '回款流水', false);
    check(Array.isArray(cashflow) && cashflow.length === 3, '需要最近三个完整月份的资金表');

    // 同一客户多份正式合同只算一家，意向记录始终排除。
    const binding = new Map(), clients = new Set(), intents = [];
    for (const row of contracts) {
      const client = id(row.client);
      check(date(row.date, row.id) <= deck.asOf, '记录日期晚于截止日 ' + row.id);
      if (row.type === 'intent') { intents.push(row); continue; }
      check(row.type === 'contract', '未知合同类型 ' + row.id);
      binding.set(row.id, row);
      clients.add(client);
    }
    const repeated = intents.filter(row => clients.has(row.client));
    const signed = clients.size;

    // 按合同核回款，按原收款单核退款，再按客户汇总。
    const credit = new Map(), receipts = new Map();
    const books = months.map(month => ({month, receipts: 0, refunds: 0}));
    for (const row of payments) {
      const idx = months.indexOf(date(row.date, row.id).slice(0, 7));
      check(idx >= 0, '流水超出本次三个月核验期 ' + row.id);
      const agreement = binding.get(id(row.contract));
      check(agreement && agreement.date <= row.date, '流水找不到当时生效的正式合同 ' + row.id);
      check(id(row.client) === agreement.client, '客户与合同不匹配 ' + row.id);
      number(row.amount, row.id, 1e10);
      check(row.amount > 0, '回款或退款必须大于零 ' + row.id);
      check(row.kind === 'receipt' || row.kind === 'refund', '未知流水类别 ' + row.id);
      if (row.kind === 'refund') continue;
      check(!row.original, '收款行不应带原流水号 ' + row.id);
      receipts.set(row.id, {row, left: row.amount});
      books[idx].receipts += row.amount;
      credit.set(row.client, (credit.get(row.client) || 0) + row.amount);
    }
    for (const row of payments.filter(r => r.kind === 'refund')) {
      const origin = receipts.get(id(row.original));
      check(origin && origin.row.contract === row.contract && row.date >= origin.row.date,
        '原回款缺失、合同不符或退款日期在先 ' + row.id);
      check(row.amount <= origin.left, '累计退款超过原收款 ' + row.id);
      origin.left -= row.amount;
      credit.set(row.client, credit.get(row.client) - row.amount);
      books[months.indexOf(row.date.slice(0, 7))].refunds += row.amount;
    }
    const paid = credit.size;
    const retained = [...credit.keys()].filter(client => credit.get(client) > 0);
    const returned = [...credit.keys()].filter(client => credit.get(client) === 0);
    const netPaid = retained.length, refunded = returned.length;
    const netPaidRate = signed ? netPaid / signed : null;

    // 同时核对每月的收入、退款、首尾余额及跨月衔接。不接受缺月或对不上账的材料。
    const flow = books.map((book, i) => {
      const row = cashflow[i], m = months[i];
      check(row && row.month === m, '资金表应按顺序列出 ' + m);
      for (const field of ['opening', 'receipts', 'refunds', 'expenses', 'closing']) number(row[field], m + ' 金额');
      check(row.receipts === book.receipts && row.refunds === book.refunds, m + ' 回款或退款与流水不符');
      check(!i || row.opening === cashflow[i - 1].closing, m + ' 期初余额与上月期末不符');
      const outflow = row.expenses + row.refunds - row.receipts;
      check(row.opening - outflow === row.closing, m + ' 期末余额无法勾稽');
      return {month: m, opening: row.opening, receipts: row.receipts, refunds: row.refunds,
        expenses: row.expenses, closing: row.closing, outflow};
    });
    const cash = flow[2].closing;
    const burn = flow.reduce((sum, month) => sum + month.outflow, 0) / flow.length;
    const runway = burn > 0 ? cash / burn : null;

    // 演示初筛规则：对外客户数不符、存在全退客户或按近三月平均净流出不足六个月。
    const flags = [];
    if (claimedSigned !== signed) flags.push('签约客户数不符');
    if (claimedPaid !== paid) flags.push('打款客户数不符');
    if (refunded) flags.push('存在全额退款客户');
    if (runway !== null && runway < 6) flags.push('现金支撑不足六个月');
    const decision = flags.length ? '暂缓投资' : signed ? '继续核验' : '资料不足';
    const questions = [
      claimedSigned > signed && claimedSigned - signed === repeated.length && contracts.length === claimedSigned
        ? '这 ' + repeated.length + ' 条渠道意向为何计入签约？' + (refunded ? '退款后，能出示 ' + netPaid + ' 家客户的净回款凭证吗？' : '能出示对应合同吗？')
        : '能提供去重后的正式合同和对应的净回款凭证吗？',
      runway === null ? '这三个月的经营净现金流能持续吗？' : '下一笔钱从哪里来，最晚何时到账？'
    ];
    return {
      project, product, asOf: deck.asOf, claimedSigned, claimedPaid, signed, paid,
      contracts: binding.size, duplicateContracts: binding.size - signed,
      intents: intents.length, repeatedIntents: repeated.length, repeatedIds: repeated.map(r => r.id),
      refunded, netPaid, netPaidRate, retained, returned, flow, burn, cash, runway,
      decision, flags, questions
    };
  }
  const api = Object.freeze({analyze});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LensAudit = api;
})(globalThis);

