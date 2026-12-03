import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  X,
} from 'lucide-react';
import {
  TradePreset,
  TradeTransaction,
  TransactionType,
  calculateLedgerSummary,
  formatLocalDate,
  transactionsToCsv,
} from '../utils/tradeLogic';

interface LedgerTabProps {
  transactions: TradeTransaction[];
  presets: TradePreset[];
  onAddTransaction: (
    tx: Omit<TradeTransaction, 'id' | 'createdAt'>,
    decrementTradeCount: boolean
  ) => void;
  onDeleteTransaction: (id: string) => void;
  onAddPreset: (itemName: string, amount: number, type: TransactionType) => void;
  onDeletePreset: (id: string) => void;
  onShowToast: (msg: string) => void;
}

export const LedgerTab: React.FC<LedgerTabProps> = ({
  transactions,
  presets,
  onAddTransaction,
  onDeleteTransaction,
  onAddPreset,
  onDeletePreset,
  onShowToast,
}) => {
  const [itemName, setItemName] = useState('');
  const [type, setType] = useState<TransactionType>('sell');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [date, setDate] = useState(() => formatLocalDate(new Date()));
  const [decrementTrade, setDecrementTrade] = useState(true);
  const [formError, setFormError] = useState('');

  // Preset creation form toggle
  const [showPresetForm, setShowPresetForm] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetPt, setNewPresetPt] = useState('');
  const [presetEditMode, setPresetEditMode] = useState(false);

  const summary = calculateLedgerSummary(transactions);

  const handleApplyPreset = (preset: TradePreset) => {
    setItemName(preset.itemName);
    setAmount(String(preset.amount));
    setType(preset.type);
    setFormError('');
  };

  const handleAddTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = itemName.trim();
    const parsedPt = Number(amount);
    if (!cleanName) {
      setFormError('アイテム名を入力してください');
      return;
    }
    if (!amount || isNaN(parsedPt) || parsedPt <= 0) {
      setFormError('金額 (Pt) には1以上の数値を入力してください');
      return;
    }

    onAddTransaction(
      {
        itemName: cleanName,
        type,
        amount: Math.round(parsedPt),
        memo: memo.trim(),
        date: date || formatLocalDate(new Date()),
      },
      decrementTrade
    );

    setItemName('');
    setAmount('');
    setMemo('');
    setFormError('');
  };

  const handleAddPresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newPresetName.trim();
    const parsedPt = Number(newPresetPt);
    if (!cleanName || isNaN(parsedPt) || parsedPt <= 0) return;
    onAddPreset(cleanName, Math.round(parsedPt), 'sell');
    setNewPresetName('');
    setNewPresetPt('');
    setShowPresetForm(false);
  };

  const handleExportCsv = () => {
    if (transactions.length === 0) return;
    const csv = transactionsToCsv(transactions);
    const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
    const blob = new Blob([bom, csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warframe-trade-ledger-${formatLocalDate(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('CSVエクスポート完了');
  };

  const sortedTransactions = [...transactions].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });

  return (
    <div className="space-y-6">
      {/* 1. Summary Cards (総売上 / 総支出 / 純利益) */}
      <section aria-label="収支サマリー" className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>総売上 (売却 {summary.sellCount}件)</span>
            <ArrowUpRight className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-mono font-bold text-cyan-300 tabular-nums">
            +{summary.totalSales.toLocaleString()} <span className="text-sm font-normal">Pt</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>総支出 (購入 {summary.buyCount}件)</span>
            <ArrowDownRight className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-mono font-bold text-rose-300 tabular-nums">
            -{summary.totalExpenses.toLocaleString()} <span className="text-sm font-normal">Pt</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-amber-500/40 p-4">
          <div className="flex items-center justify-between text-xs text-amber-300/90 mb-1">
            <span>現在の純利益 (Net Profit)</span>
            <span className="text-xs font-mono text-amber-400">TOTAL</span>
          </div>
          <div
            className={`text-2xl font-mono font-bold tabular-nums ${
              summary.netProfit >= 0 ? 'text-amber-300' : 'text-rose-400'
            }`}
          >
            {summary.netProfit >= 0 ? '+' : ''}
            {summary.netProfit.toLocaleString()} <span className="text-sm font-normal">Pt</span>
          </div>
        </div>
      </section>

      {/* 2. Quick Presets Bar */}
      <section
        aria-label="よく売るアイテムのプリセット"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm sm:text-base font-display font-semibold text-slate-100">
              よく売るアイテムのプリセット
            </h2>
            <span className="text-xs text-slate-400 hidden sm:inline">
              (1タップで下のフォームに自動入力)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPresetForm((v) => !v)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-300 border border-slate-700 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>プリセット追加</span>
            </button>
            {presets.length > 0 && (
              <button
                type="button"
                onClick={() => setPresetEditMode((v) => !v)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  presetEditMode
                    ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                    : 'bg-slate-800/70 hover:bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {presetEditMode ? '削除完了' : 'プリセット削除'}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <div key={preset.id} className="inline-flex items-stretch">
              <button
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`min-h-[44px] px-3.5 py-2 bg-[#090D16] hover:bg-slate-800/90 border border-slate-700/90 hover:border-amber-400/70 text-sm text-slate-100 font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  presetEditMode ? 'rounded-l-xl border-r-0' : 'rounded-xl'
                }`}
              >
                <span>{preset.itemName}</span>
                <span className="font-mono text-xs text-amber-300 tabular-nums">
                  +{preset.amount}Pt
                </span>
              </button>
              {presetEditMode && (
                <button
                  type="button"
                  onClick={() => onDeletePreset(preset.id)}
                  aria-label={`プリセット ${preset.itemName} を削除`}
                  className="min-h-[44px] px-2.5 rounded-r-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/50 text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {showPresetForm && (
          <form
            onSubmit={handleAddPresetSubmit}
            className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <div className="sm:col-span-6">
              <input
                type="text"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="プリセット名 (例: Riven Mod 未開封)"
                aria-label="新しいプリセットのアイテム名"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#090D16] border border-slate-700 text-sm text-slate-100 placeholder-slate-500"
              />
            </div>
            <div className="sm:col-span-4">
              <input
                type="number"
                min={1}
                value={newPresetPt}
                onChange={(e) => setNewPresetPt(e.target.value)}
                placeholder="売却Pt (例: 20)"
                aria-label="新しいプリセットの金額Pt"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#090D16] border border-slate-700 text-sm font-mono text-slate-100 placeholder-slate-500"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                保存
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 3. Transaction Entry Form */}
      <form
        onSubmit={handleAddTxSubmit}
        aria-label="取引入力フォーム"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-display font-semibold text-slate-100">
            新規トレード収支を記録
          </h2>

          {/* Type Segmented Control: 売却＋ / 購入− */}
          <div
            role="group"
            aria-label="取引種別"
            className="inline-flex p-1 rounded-xl bg-[#090D16] border border-slate-800"
          >
            <button
              type="button"
              onClick={() => setType('sell')}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'sell'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              売却 (＋Pt)
            </button>
            <button
              type="button"
              onClick={() => setType('buy')}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'buy'
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              購入 (−Pt)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label htmlFor="tx-item-name" className="block text-xs text-slate-400 mb-1">
              アイテム名 *
            </label>
            <input
              id="tx-item-name"
              type="text"
              value={itemName}
              onChange={(e) => {
                setItemName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="例: Archon Mod / Wisp Prime Set"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="tx-amount" className="block text-xs text-slate-400 mb-1">
              金額 (Pt) *
            </label>
            <input
              id="tx-amount"
              type="number"
              min={1}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="25"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="tx-date" className="block text-xs text-slate-400 mb-1">
              取引日
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-7">
            <label htmlFor="tx-memo" className="sr-only">
              任意メモ
            </label>
            <input
              id="tx-memo"
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="任意メモ (ランクや相手IGN、セット内訳など)"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="sm:col-span-5 flex items-center justify-end">
            <button
              type="submit"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>収支ログに登録する</span>
            </button>
          </div>
        </div>

        {/* Decrement trade count checkbox (default checked) */}
        <div className="pt-1 flex items-center justify-between flex-wrap gap-2">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer select-none min-h-[36px]">
            <input
              type="checkbox"
              checked={decrementTrade}
              onChange={(e) => setDecrementTrade(e.target.checked)}
              className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
            />
            <span>登録と同時に本日の残りトレード回数を 1 減らす</span>
          </label>
          {formError && <p className="text-xs text-rose-400">{formError}</p>}
        </div>
      </form>

      {/* 4. History List ordered by Date + Individual Delete + CSV Export */}
      <section
        aria-label="収支履歴一覧"
        className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden"
      >
        <div className="p-4 sm:px-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            <h2 className="text-base font-display font-semibold text-slate-100">
              取引履歴 ({sortedTransactions.length}件)
            </h2>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sortedTransactions.length === 0}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>CSVエクスポート</span>
          </button>
        </div>

        {sortedTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            まだ取引履歴がありません。上のプリセットまたはフォームから最初のトレードを記録してください。
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {sortedTransactions.map((tx) => {
              const isSell = tx.type === 'sell';
              return (
                <div
                  key={tx.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
                      <span className="font-mono tabular-nums">{tx.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isSell ? 'text-cyan-400 font-medium' : 'text-rose-400 font-medium'}>
                        {isSell ? '売却' : '購入'}
                      </span>
                      {tx.memo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate text-slate-400">{tx.memo}</span>
                        </>
                      )}
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-slate-100 truncate">
                      {tx.itemName}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-base sm:text-lg font-mono font-bold tabular-nums ${
                        isSell ? 'text-cyan-300' : 'text-rose-400'
                      }`}
                    >
                      {isSell ? '+' : '-'}
                      {tx.amount.toLocaleString()} Pt
                    </span>

                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx.id)}
                      aria-label={`${tx.date} ${tx.itemName} の履歴を削除`}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
