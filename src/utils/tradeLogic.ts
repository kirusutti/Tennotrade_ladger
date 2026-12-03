export type TransactionType = 'sell' | 'buy';

export interface TradeTransaction {
  id: string;
  itemName: string;
  type: TransactionType;
  amount: number; // positive integer Pt
  memo: string;
  date: string; // YYYY-MM-DD
  createdAt: number; // timestamp ms
}

export interface TradePreset {
  id: string;
  label: string;
  itemName: string;
  amount: number;
  type: TransactionType;
}

export interface CustomPhrase {
  id: string;
  label: string;
  phrase: string;
  isCommandOnly?: boolean; // e.g. /invite {IGN}
}

export interface WishlistItem {
  id: string;
  name: string;
  targetPt: number;
  purchased: boolean;
  createdAt: number;
}

export type AnalyticsPeriod = '7d' | '30d' | 'all';

export const BUILTIN_COMMANDS: CustomPhrase[] = [
  {
    id: 'cmd-invite',
    label: '招待コマンド',
    phrase: '/invite {IGN}',
    isCommandOnly: true,
  },
  {
    id: 'cmd-inviting-now',
    label: '招待送信連絡',
    phrase: 'Inviting you now!',
  },
  {
    id: 'cmd-in-mission',
    label: 'ミッション中待機',
    phrase: 'In a mission, give me 2 mins pls!',
  },
  {
    id: 'cmd-pls-invite',
    label: '招待お願い',
    phrase: 'Ready! Please invite me when you can.',
  },
  {
    id: 'cmd-thanks',
    label: 'お礼',
    phrase: 'Ty! Have a great day!',
  },
  {
    id: 'cmd-sold-out',
    label: '売り切れ謝罪',
    phrase: 'Sorry, just sold it!',
  },
];

export const DEFAULT_CUSTOM_PHRASES: CustomPhrase[] = [
  {
    id: 'cust-1',
    label: 'トレード空き確認',
    phrase: 'Hi! Still interested in buying?',
  },
  {
    id: 'cust-2',
    label: 'Dojo読み込み待機',
    phrase: 'Loading into Dojo, one sec!',
  },
];

export const DEFAULT_PRESETS: TradePreset[] = [
  {
    id: 'preset-archon',
    label: 'Archon Mod (25Pt)',
    itemName: 'Archon Mod',
    amount: 25,
    type: 'sell',
  },
  {
    id: 'preset-syndicate',
    label: 'シンジケート増強Mod (15Pt)',
    itemName: 'シンジケート増強Mod',
    amount: 15,
    type: 'sell',
  },
  {
    id: 'preset-corrupted',
    label: 'Corrupted Mod (15Pt)',
    itemName: 'Corrupted Mod',
    amount: 15,
    type: 'sell',
  },
  {
    id: 'preset-prime-set',
    label: 'Primeセット (80Pt)',
    itemName: 'Primeセット',
    amount: 80,
    type: 'sell',
  },
];

/**
 * Generates the chat string to copy based on IGN and phrase definition.
 * - For `/invite {IGN}`: returns `/invite {IGN}` if IGN is set, or `/invite` if IGN is empty.
 * - For whisper phrases: returns `/w {IGN} {phrase}` if IGN is non-empty,
 *   or `{phrase}` (automatically omitting `/w {IGN} `) when IGN is blank.
 */
export function formatChatCommand(ign: string, item: CustomPhrase): string {
  const cleanIgn = ign.trim();
  if (item.isCommandOnly) {
    if (!cleanIgn) {
      return item.phrase.replace(/\s*\{IGN\}/g, '').trim();
    }
    return item.phrase.replace(/\{IGN\}/g, cleanIgn);
  }
  const cleanPhrase = item.phrase.replace(/^\/w\s+\{IGN\}\s+/i, '').trim();
  if (!cleanIgn) {
    return cleanPhrase;
  }
  return `/w ${cleanIgn} ${cleanPhrase}`;
}

export interface LedgerSummary {
  totalSales: number;
  totalExpenses: number;
  netProfit: number;
  sellCount: number;
  buyCount: number;
}

export function calculateLedgerSummary(transactions: TradeTransaction[]): LedgerSummary {
  let totalSales = 0;
  let totalExpenses = 0;
  let sellCount = 0;
  let buyCount = 0;

  for (const tx of transactions) {
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.type === 'sell') {
      totalSales += amt;
      sellCount += 1;
    } else {
      totalExpenses += amt;
      buyCount += 1;
    }
  }

  return {
    totalSales,
    totalExpenses,
    netProfit: totalSales - totalExpenses,
    sellCount,
    buyCount,
  };
}

/**
 * Filter transactions by period relative to a reference date (YYYY-MM-DD).
 */
export function filterTransactionsByPeriod(
  transactions: TradeTransaction[],
  period: AnalyticsPeriod,
  referenceDateStr?: string
): TradeTransaction[] {
  if (period === 'all') {
    return [...transactions];
  }

  const days = period === '7d' ? 7 : 30;
  const refDate = referenceDateStr ? parseLocalDate(referenceDateStr) : new Date();
  refDate.setHours(23, 59, 59, 999);

  const cutoff = new Date(refDate);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  cutoff.setHours(0, 0, 0, 0);

  return transactions.filter((tx) => {
    const d = parseLocalDate(tx.date);
    return d.getTime() >= cutoff.getTime() && d.getTime() <= refDate.getTime();
  });
}

export function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }
  return new Date(dateStr);
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface DailyPtPoint {
  date: string; // YYYY-MM-DD
  shortDate: string; // MM/DD
  sales: number;
  expenses: number;
  net: number;
}

/**
 * Aggregates daily Platinum progression for the selected period.
 */
export function computeDailyProgression(
  transactions: TradeTransaction[],
  period: AnalyticsPeriod,
  referenceDateStr?: string
): DailyPtPoint[] {
  const filtered = filterTransactionsByPeriod(transactions, period, referenceDateStr);
  const byDate = new Map<string, { sales: number; expenses: number }>();

  if (period === '7d' || period === '30d') {
    const days = period === '7d' ? 7 : 30;
    const refDate = referenceDateStr ? parseLocalDate(referenceDateStr) : new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(refDate);
      d.setDate(d.getDate() - i);
      const key = formatLocalDate(d);
      byDate.set(key, { sales: 0, expenses: 0 });
    }
  }

  for (const tx of filtered) {
    const cur = byDate.get(tx.date) || { sales: 0, expenses: 0 };
    if (tx.type === 'sell') {
      cur.sales += tx.amount;
    } else {
      cur.expenses += tx.amount;
    }
    byDate.set(tx.date, cur);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  return sortedDates.map((date) => {
    const entry = byDate.get(date)!;
    const [, mm = '', dd = ''] = date.split('-');
    return {
      date,
      shortDate: `${Number(mm)}/${Number(dd)}`,
      sales: entry.sales,
      expenses: entry.expenses,
      net: entry.sales - entry.expenses,
    };
  });
}

export interface TopEarnerItem {
  itemName: string;
  totalPt: number;
  count: number;
  sharePercent: number; // 0-100 relative to top 1 item
}

/**
 * Computes top 5 highest-earning items (by cumulative sales Pt) within the selected period.
 */
export function computeTopEarners(
  transactions: TradeTransaction[],
  period: AnalyticsPeriod,
  referenceDateStr?: string,
  limit = 5
): TopEarnerItem[] {
  const filtered = filterTransactionsByPeriod(transactions, period, referenceDateStr);
  const map = new Map<string, { totalPt: number; count: number }>();

  for (const tx of filtered) {
    if (tx.type !== 'sell') continue;
    const name = tx.itemName.trim();
    if (!name) continue;
    const prev = map.get(name) || { totalPt: 0, count: 0 };
    prev.totalPt += tx.amount;
    prev.count += 1;
    map.set(name, prev);
  }

  const sorted = Array.from(map.entries())
    .map(([itemName, data]) => ({
      itemName,
      totalPt: data.totalPt,
      count: data.count,
      sharePercent: 0,
    }))
    .sort((a, b) => b.totalPt - a.totalPt || b.count - a.count)
    .slice(0, limit);

  const maxPt = sorted.length > 0 ? sorted[0].totalPt : 0;
  return sorted.map((item) => ({
    ...item,
    sharePercent: maxPt > 0 ? Math.round((item.totalPt / maxPt) * 100) : 0,
  }));
}

export interface WishlistProgress {
  progressPercent: number;
  remainingPt: number;
  isPurchasable: boolean;
}

export function evaluateWishlistProgress(currentPt: number, targetPt: number): WishlistProgress {
  const safeTarget = Math.max(1, targetPt);
  const safeCurrent = Math.max(0, currentPt);
  const rawPercent = Math.floor((safeCurrent / safeTarget) * 100);
  const progressPercent = Math.min(100, Math.max(0, rawPercent));
  const remainingPt = Math.max(0, safeTarget - safeCurrent);
  return {
    progressPercent,
    remainingPt,
    isPurchasable: safeCurrent >= safeTarget,
  };
}

export function transactionsToCsv(transactions: TradeTransaction[]): string {
  const header = ['日付', '種別', 'アイテム名', '金額(Pt)', '収支符号付(Pt)', 'メモ'];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => {
    const signed = tx.type === 'sell' ? tx.amount : -tx.amount;
    const typeLabel = tx.type === 'sell' ? '売却(+)' : '購入(-)';
    return [
      escapeCsv(tx.date),
      escapeCsv(typeLabel),
      escapeCsv(tx.itemName),
      escapeCsv(tx.amount),
      escapeCsv(signed),
      escapeCsv(tx.memo),
    ].join(',');
  });

  return [header.join(','), ...rows].join('\r\n');
}

export function buildInitialSeedTransactions(todayStr: string): TradeTransaction[] {
  const baseDate = parseLocalDate(todayStr);
  const offsetDate = (daysAgo: number) => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - daysAgo);
    return formatLocalDate(d);
  };

  return [
    {
      id: 'seed-1',
      itemName: 'Primeセット',
      type: 'sell',
      amount: 80,
      memo: 'Wisp Prime Set (warframe.market)',
      date: offsetDate(0),
      createdAt: Date.now() - 1000 * 60 * 45,
    },
    {
      id: 'seed-2',
      itemName: 'Archon Mod',
      type: 'sell',
      amount: 25,
      memo: 'Archon Vitality R0',
      date: offsetDate(0),
      createdAt: Date.now() - 1000 * 60 * 90,
    },
    {
      id: 'seed-3',
      itemName: 'シンジケート増強Mod',
      type: 'sell',
      amount: 15,
      memo: 'Reactive Storm',
      date: offsetDate(1),
      createdAt: Date.now() - 1000 * 60 * 60 * 24,
    },
    {
      id: 'seed-4',
      itemName: 'Corrupted Mod',
      type: 'sell',
      amount: 15,
      memo: 'Blind Rage R0',
      date: offsetDate(1),
      createdAt: Date.now() - 1000 * 60 * 60 * 26,
    },
    {
      id: 'seed-5',
      itemName: 'Arcane Energize (R0)',
      type: 'sell',
      amount: 45,
      memo: 'Eidolon Drop',
      date: offsetDate(2),
      createdAt: Date.now() - 1000 * 60 * 60 * 48,
    },
    {
      id: 'seed-6',
      itemName: 'Warframeスロット用パーツ仕入',
      type: 'buy',
      amount: 20,
      memo: '不足パーツ購入',
      date: offsetDate(3),
      createdAt: Date.now() - 1000 * 60 * 60 * 72,
    },
    {
      id: 'seed-7',
      itemName: 'Primeセット',
      type: 'sell',
      amount: 80,
      memo: 'Gauss Prime Set',
      date: offsetDate(4),
      createdAt: Date.now() - 1000 * 60 * 60 * 96,
    },
    {
      id: 'seed-8',
      itemName: 'Archon Mod',
      type: 'sell',
      amount: 25,
      memo: 'Archon Stretch',
      date: offsetDate(5),
      createdAt: Date.now() - 1000 * 60 * 60 * 120,
    },
  ];
}

export const DEFAULT_WISHLIST: WishlistItem[] = [
  {
    id: 'wish-1',
    name: 'Warframeスロット (×2)',
    targetPt: 40,
    purchased: false,
    createdAt: Date.now() - 300000,
  },
  {
    id: 'wish-2',
    name: 'フォーマバンドル (3個パック ×2)',
    targetPt: 70,
    purchased: false,
    createdAt: Date.now() - 200000,
  },
  {
    id: 'wish-3',
    name: 'デラックススキン バンドル',
    targetPt: 225,
    purchased: false,
    createdAt: Date.now() - 100000,
  },
  {
    id: 'wish-4',
    name: 'Arcane Energize (Rank 5)',
    targetPt: 600,
    purchased: false,
    createdAt: Date.now() - 50000,
  },
];
