import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_COMMANDS,
  formatChatCommand,
  calculateLedgerSummary,
  computeDailyProgression,
  computeTopEarners,
  evaluateWishlistProgress,
  transactionsToCsv,
  TradeTransaction,
} from './tradeLogic';

test('formatChatCommand formats whisper with IGN and omits /w {IGN} when IGN is empty', () => {
  const inviteCmd = BUILTIN_COMMANDS[0]; // /invite {IGN}
  const whisperCmd = BUILTIN_COMMANDS[1]; // Inviting you now!

  assert.equal(formatChatCommand('TennoPrime', inviteCmd), '/invite TennoPrime');
  assert.equal(formatChatCommand('   ', inviteCmd), '/invite');

  assert.equal(formatChatCommand('TennoPrime', whisperCmd), '/w TennoPrime Inviting you now!');
  assert.equal(formatChatCommand('', whisperCmd), 'Inviting you now!');
  assert.equal(formatChatCommand('   ', whisperCmd), 'Inviting you now!');
});

test('calculateLedgerSummary computes sales, expenses, and netProfit accurately', () => {
  const txs: TradeTransaction[] = [
    { id: '1', itemName: 'Primeセット', type: 'sell', amount: 80, memo: '', date: '2026-12-01', createdAt: 1 },
    { id: '2', itemName: 'Archon Mod', type: 'sell', amount: 25, memo: '', date: '2026-12-02', createdAt: 2 },
    { id: '3', itemName: 'Riven Mod', type: 'buy', amount: 40, memo: '', date: '2026-12-02', createdAt: 3 },
  ];

  const summary = calculateLedgerSummary(txs);
  assert.equal(summary.totalSales, 105);
  assert.equal(summary.totalExpenses, 40);
  assert.equal(summary.netProfit, 65);
  assert.equal(summary.sellCount, 2);
  assert.equal(summary.buyCount, 1);
});

test('computeTopEarners returns top 5 items sorted by cumulative sales Pt', () => {
  const txs: TradeTransaction[] = [
    { id: '1', itemName: 'Primeセット', type: 'sell', amount: 80, memo: '', date: '2026-12-03', createdAt: 1 },
    { id: '2', itemName: 'Primeセット', type: 'sell', amount: 80, memo: '', date: '2026-12-02', createdAt: 2 },
    { id: '3', itemName: 'Archon Mod', type: 'sell', amount: 25, memo: '', date: '2026-12-03', createdAt: 3 },
    { id: '4', itemName: 'Corrupted Mod', type: 'sell', amount: 15, memo: '', date: '2026-12-03', createdAt: 4 },
    { id: '5', itemName: 'Expensive Buy', type: 'buy', amount: 500, memo: '', date: '2026-12-03', createdAt: 5 },
  ];

  const earners = computeTopEarners(txs, '7d', '2026-12-03');
  assert.equal(earners.length, 3);
  assert.equal(earners[0].itemName, 'Primeセット');
  assert.equal(earners[0].totalPt, 160);
  assert.equal(earners[0].sharePercent, 100);
  assert.equal(earners[1].itemName, 'Archon Mod');
  assert.equal(earners[1].totalPt, 25);
});

test('computeDailyProgression produces 7 daily entries for 7d period', () => {
  const txs: TradeTransaction[] = [
    { id: '1', itemName: 'Primeセット', type: 'sell', amount: 80, memo: '', date: '2026-12-03', createdAt: 1 },
    { id: '2', itemName: 'Part', type: 'buy', amount: 20, memo: '', date: '2026-12-03', createdAt: 2 },
  ];
  const points = computeDailyProgression(txs, '7d', '2026-12-03');
  assert.equal(points.length, 7);
  const last = points[points.length - 1];
  assert.equal(last.date, '2026-12-03');
  assert.equal(last.sales, 80);
  assert.equal(last.expenses, 20);
  assert.equal(last.net, 60);
});

test('evaluateWishlistProgress calculates percentage, remaining Pt, and purchasable status', () => {
  const p1 = evaluateWishlistProgress(150, 200);
  assert.equal(p1.progressPercent, 75);
  assert.equal(p1.remainingPt, 50);
  assert.equal(p1.isPurchasable, false);

  const p2 = evaluateWishlistProgress(265, 225);
  assert.equal(p2.progressPercent, 100);
  assert.equal(p2.remainingPt, 0);
  assert.equal(p2.isPurchasable, true);
});

test('transactionsToCsv formats valid CSV with headers', () => {
  const txs: TradeTransaction[] = [
    { id: '1', itemName: 'Archon Mod', type: 'sell', amount: 25, memo: 'Quick trade, nice!', date: '2026-12-03', createdAt: 1 },
  ];
  const csv = transactionsToCsv(txs);
  assert.ok(csv.includes('日付,種別,アイテム名,金額(Pt),収支符号付(Pt),メモ'));
  assert.ok(csv.includes('2026-12-03,売却(+),Archon Mod,25,25,"Quick trade, nice!"'));
});
