import React, { useState, useEffect, useCallback } from 'react';
import {
  Terminal,
  Coins,
  BarChart3,
  Target,
  Minus,
  Plus,
  RotateCcw,
  Check,
  Shield,
} from 'lucide-react';
import {
  CustomPhrase,
  DEFAULT_CUSTOM_PHRASES,
  DEFAULT_PRESETS,
  DEFAULT_WISHLIST,
  TradePreset,
  TradeTransaction,
  TransactionType,
  WishlistItem,
  buildInitialSeedTransactions,
  calculateLedgerSummary,
  formatLocalDate,
} from './utils/tradeLogic';
import { CommandsTab } from './components/CommandsTab';
import { LedgerTab } from './components/LedgerTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { WishlistTab } from './components/WishlistTab';

type TabKey = 'commands' | 'ledger' | 'analytics' | 'wishlist';

const STORAGE_KEYS = {
  IGN: 'wf_trade_ign_v1',
  REMAINING_TRADES: 'wf_trade_remaining_v1',
  MAX_TRADES: 'wf_trade_max_v1',
  CUSTOM_PHRASES: 'wf_trade_custom_phrases_v1',
  PRESETS: 'wf_trade_presets_v1',
  TRANSACTIONS: 'wf_trade_transactions_v1',
  WISHLIST: 'wf_trade_wishlist_v1',
  MANUAL_PT: 'wf_trade_manual_pt_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('commands');

  // Persistent States (all automatically saved to localStorage)
  const [ign, setIgn] = useState<string>(() => loadFromStorage(STORAGE_KEYS.IGN, ''));
  const [maxTrades, setMaxTrades] = useState<number>(() =>
    loadFromStorage(STORAGE_KEYS.MAX_TRADES, 22)
  );
  const [remainingTrades, setRemainingTrades] = useState<number>(() =>
    loadFromStorage(STORAGE_KEYS.REMAINING_TRADES, 22)
  );
  const [customPhrases, setCustomPhrases] = useState<CustomPhrase[]>(() =>
    loadFromStorage(STORAGE_KEYS.CUSTOM_PHRASES, DEFAULT_CUSTOM_PHRASES)
  );
  const [presets, setPresets] = useState<TradePreset[]>(() =>
    loadFromStorage(STORAGE_KEYS.PRESETS, DEFAULT_PRESETS)
  );
  const [transactions, setTransactions] = useState<TradeTransaction[]>(() =>
    loadFromStorage(
      STORAGE_KEYS.TRANSACTIONS,
      buildInitialSeedTransactions(formatLocalDate(new Date()))
    )
  );
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.WISHLIST, DEFAULT_WISHLIST)
  );
  const [manualPtOverride, setManualPtOverride] = useState<number | null>(() =>
    loadFromStorage<number | null>(STORAGE_KEYS.MANUAL_PT, null)
  );

  // Max Trades inline editor toggle
  const [editingMaxTrades, setEditingMaxTrades] = useState(false);
  const [maxTradesDraft, setMaxTradesDraft] = useState(String(maxTrades));

  // Toast state
  const [toast, setToast] = useState<{ title: string; subtitle?: string } | null>(null);

  const showToast = useCallback((title: string, subtitle?: string) => {
    setToast({ title, subtitle });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Save to localStorage whenever state updates
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.IGN, JSON.stringify(ign));
  }, [ign]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MAX_TRADES, JSON.stringify(maxTrades));
  }, [maxTrades]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REMAINING_TRADES, JSON.stringify(remainingTrades));
  }, [remainingTrades]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_PHRASES, JSON.stringify(customPhrases));
  }, [customPhrases]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(presets));
  }, [presets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MANUAL_PT, JSON.stringify(manualPtOverride));
  }, [manualPtOverride]);

  const summary = calculateLedgerSummary(transactions);

  // Handlers for remaining trades
  const handleDecrementTrade = () => {
    setRemainingTrades((prev) => Math.max(0, prev - 1));
  };

  const handleIncrementTrade = () => {
    setRemainingTrades((prev) => prev + 1);
  };

  const handleResetTrades = () => {
    setRemainingTrades(maxTrades);
    showToast('残りトレード回数をリセットしました', `${maxTrades} / ${maxTrades}`);
  };

  const handleSaveMaxTrades = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(1, Math.min(99, Math.round(Number(maxTradesDraft) || 22)));
    setMaxTrades(parsed);
    setRemainingTrades(parsed);
    setEditingMaxTrades(false);
    showToast(`上限を ${parsed} 回に設定しました`);
  };

  // Handlers for Custom Phrases
  const handleAddCustomPhrase = (label: string, phrase: string) => {
    const newItem: CustomPhrase = {
      id: `cust-${Date.now()}`,
      label,
      phrase,
    };
    setCustomPhrases((prev) => [...prev, newItem]);
    showToast('定型文を追加しました', phrase);
  };

  const handleDeleteCustomPhrase = (id: string) => {
    setCustomPhrases((prev) => prev.filter((item) => item.id !== id));
  };

  // Handlers for Transactions & Presets
  const handleAddTransaction = (
    txData: Omit<TradeTransaction, 'id' | 'createdAt'>,
    decrementTradeCount: boolean
  ) => {
    const newTx: TradeTransaction = {
      ...txData,
      id: `tx-${Date.now()}`,
      createdAt: Date.now(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    if (decrementTradeCount) {
      setRemainingTrades((prev) => Math.max(0, prev - 1));
    }
    const sign = newTx.type === 'sell' ? '+' : '-';
    showToast(
      `収支を記録しました (${sign}${newTx.amount} Pt)`,
      decrementTradeCount ? '残りトレード回数 -1' : newTx.itemName
    );
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddPreset = (itemName: string, amount: number, type: TransactionType) => {
    const newPreset: TradePreset = {
      id: `preset-${Date.now()}`,
      label: `${itemName} (${amount}Pt)`,
      itemName,
      amount,
      type,
    };
    setPresets((prev) => [...prev, newPreset]);
    showToast('プリセットを追加しました', newPreset.label);
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  // Handlers for Wishlist
  const handleAddWishlistItem = (name: string, targetPt: number) => {
    const newItem: WishlistItem = {
      id: `wish-${Date.now()}`,
      name,
      targetPt,
      purchased: false,
      createdAt: Date.now(),
    };
    setWishlist((prev) => [newItem, ...prev]);
    showToast('ウィッシュリストに追加しました', `${name} (${targetPt} Pt)`);
  };

  const handleToggleWishlistPurchased = (id: string) => {
    setWishlist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, purchased: !item.purchased } : item
      )
    );
  };

  const handleDeleteWishlistItem = (id: string) => {
    setWishlist((prev) => prev.filter((item) => item.id !== id));
  };

  const tabs: { key: TabKey; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      key: 'commands',
      label: '定型文＆コマンド',
      shortLabel: '定型文',
      icon: <Terminal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
    },
    {
      key: 'ledger',
      label: '収支ログ',
      shortLabel: '収支ログ',
      icon: <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
    },
    {
      key: 'analytics',
      label: 'グラフ分析',
      shortLabel: 'グラフ',
      icon: <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
    },
    {
      key: 'wishlist',
      label: 'ウィッシュリスト',
      shortLabel: '目標Pt',
      icon: <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Compact Persistent Status Header */}
      <header className="bg-[#0D1322] border-b border-slate-800/90">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col gap-2.5">
          {/* Row 1: Brand Title & Persistent Status Counters (Remaining Trades + Current Net Profit) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <h1 className="text-sm sm:text-lg font-display font-bold tracking-tight text-slate-100 whitespace-nowrap">
                TENNO TRADE LEDGER
              </h1>
            </div>

            {/* Persistent Compact Status Strip: Remaining Trades & Net Profit (Pt) */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              {/* Remaining Daily Trades Widget */}
              <div
                aria-label="本日の残りトレード回数"
                className="flex items-center justify-between gap-1.5 sm:gap-2 bg-[#090D16] border border-slate-800 rounded-xl px-2.5 py-1.5 flex-1 sm:flex-initial"
              >
                <div className="pr-0.5 min-w-0">
                  <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5 whitespace-nowrap">
                    残りトレード回数
                  </div>
                  <div className="flex items-baseline gap-1 font-mono tabular-nums">
                    <span
                      data-testid="remaining-trades-value"
                      className={`text-sm sm:text-lg font-bold ${
                        remainingTrades === 0 ? 'text-rose-400' : 'text-cyan-300'
                      }`}
                    >
                      {remainingTrades}
                    </span>
                    <span className="text-xs text-slate-500">/</span>
                    {editingMaxTrades ? (
                      <form onSubmit={handleSaveMaxTrades} className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={maxTradesDraft}
                          onChange={(e) => setMaxTradesDraft(e.target.value)}
                          aria-label="上限トレード回数を変更"
                          className="w-11 px-1 py-0.5 text-xs font-mono bg-slate-900 border border-amber-400 rounded text-amber-200"
                          autoFocus
                        />
                        <button
                          type="submit"
                          className="px-1.5 py-0.5 text-[11px] bg-amber-500 text-slate-950 font-semibold rounded cursor-pointer"
                        >
                          確定
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMaxTradesDraft(String(maxTrades));
                          setEditingMaxTrades(true);
                        }}
                        title="タップして初期上限(MR上限)を変更"
                        className="text-[11px] sm:text-xs text-slate-400 hover:text-amber-300 underline decoration-dotted underline-offset-2 cursor-pointer whitespace-nowrap"
                      >
                        {maxTrades} <span className="hidden sm:inline">(上限変更)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* -1 / +1 / Reset buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleDecrementTrade}
                    aria-label="残りトレード回数を1減らす (-1)"
                    className="min-w-[34px] min-h-[34px] sm:min-w-[36px] sm:min-h-[36px] px-1.5 sm:px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center justify-center border border-slate-700 transition-colors cursor-pointer"
                  >
                    <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span>1</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleIncrementTrade}
                    aria-label="残りトレード回数を1増やす (+1)"
                    className="min-w-[34px] min-h-[34px] sm:min-w-[36px] sm:min-h-[36px] px-1.5 sm:px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center justify-center border border-slate-700 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span>1</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTrades}
                    aria-label="残りトレード回数をリセット"
                    title="上限値にリセット"
                    className="min-w-[34px] min-h-[34px] sm:min-w-[36px] sm:min-h-[36px] px-1.5 sm:px-2 rounded-lg bg-slate-800/90 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 text-xs font-medium flex items-center justify-center gap-1 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden md:inline">リセット</span>
                  </button>
                </div>
              </div>

              {/* Persistent Current Net Profit Display */}
              <div
                aria-label="現在の純利益 (Pt)"
                className="bg-[#090D16] border border-amber-500/40 rounded-xl px-3 py-1.5 flex items-center shrink-0"
              >
                <div>
                  <div className="text-[10px] sm:text-[11px] text-amber-300/80 leading-none mb-0.5 whitespace-nowrap">
                    現在の純利益
                  </div>
                  <div
                    data-testid="header-net-profit"
                    className={`text-sm sm:text-lg font-mono font-bold tabular-nums leading-tight whitespace-nowrap ${
                      summary.netProfit >= 0 ? 'text-amber-300' : 'text-rose-400'
                    }`}
                  >
                    {summary.netProfit >= 0 ? '+' : ''}
                    {summary.netProfit.toLocaleString()} <span className="text-xs font-normal">Pt</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: 4-Tab Navigation Bar */}
          <nav
            role="tablist"
            aria-label="メイン機能タブ"
            className="grid grid-cols-4 gap-1.5 bg-[#090D16] p-1.5 rounded-xl border border-slate-800"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-h-[44px] px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-6">
        {activeTab === 'commands' && (
          <CommandsTab
            ign={ign}
            onIgnChange={setIgn}
            customPhrases={customPhrases}
            onAddCustomPhrase={handleAddCustomPhrase}
            onDeleteCustomPhrase={handleDeleteCustomPhrase}
            onCopySuccess={(copiedText) => showToast('Copied!', copiedText)}
          />
        )}

        {activeTab === 'ledger' && (
          <LedgerTab
            transactions={transactions}
            presets={presets}
            onAddTransaction={handleAddTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onAddPreset={handleAddPreset}
            onDeletePreset={handleDeletePreset}
            onShowToast={(msg) => showToast(msg)}
          />
        )}

        {activeTab === 'analytics' && <AnalyticsTab transactions={transactions} />}

        {activeTab === 'wishlist' && (
          <WishlistTab
            wishlist={wishlist}
            netProfitPt={summary.netProfit}
            manualPtOverride={manualPtOverride}
            onSetManualPtOverride={setManualPtOverride}
            onAddWishlistItem={handleAddWishlistItem}
            onToggleWishlistPurchased={handleToggleWishlistPurchased}
            onDeleteWishlistItem={handleDeleteWishlistItem}
          />
        )}
      </main>

      {/* Toast Notification (Copied! / Action feedback) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="toast-notification"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#111827] border border-cyan-400/80 text-slate-100 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3"
        >
          <div className="w-7 h-7 rounded-lg bg-cyan-500 text-slate-950 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-cyan-300">{toast.title}</div>
            {toast.subtitle && (
              <div className="text-xs font-mono text-slate-300 truncate">{toast.subtitle}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
