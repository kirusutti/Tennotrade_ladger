import React, { useState } from 'react';
import { Target, Plus, Trash2, CheckCircle2, Circle, Coins } from 'lucide-react';
import { WishlistItem, evaluateWishlistProgress } from '../utils/tradeLogic';

interface WishlistTabProps {
  wishlist: WishlistItem[];
  netProfitPt: number;
  manualPtOverride: number | null;
  onSetManualPtOverride: (val: number | null) => void;
  onAddWishlistItem: (name: string, targetPt: number) => void;
  onToggleWishlistPurchased: (id: string) => void;
  onDeleteWishlistItem: (id: string) => void;
}

export const WishlistTab: React.FC<WishlistTabProps> = ({
  wishlist,
  netProfitPt,
  manualPtOverride,
  onSetManualPtOverride,
  onAddWishlistItem,
  onToggleWishlistPurchased,
  onDeleteWishlistItem,
}) => {
  const [newName, setNewName] = useState('');
  const [newTargetPt, setNewTargetPt] = useState('');
  const [formError, setFormError] = useState('');

  const useManual = manualPtOverride !== null;
  const activePt = useManual ? manualPtOverride : Math.max(0, netProfitPt);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const parsedPt = Number(newTargetPt);
    if (!cleanName) {
      setFormError('欲しいアイテム名を入力してください');
      return;
    }
    if (!newTargetPt || isNaN(parsedPt) || parsedPt <= 0) {
      setFormError('必要Ptには1以上の数値を入力してください');
      return;
    }
    onAddWishlistItem(cleanName, Math.round(parsedPt));
    setNewName('');
    setNewTargetPt('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Reference Platinum Balance Selector (Net Profit vs Manual Hand-Held Pt) */}
      <section
        aria-label="目標達成判定の基準プラチナ設定"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-display font-semibold text-slate-100">
              達成率の基準プラチナ: {activePt.toLocaleString()} Pt
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            収支ログの純利益（{netProfitPt.toLocaleString()} Pt）と連動するか、現在の手持ちPtを直接入力して判定できます
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSetManualPtOverride(null)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !useManual
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-[#090D16] text-slate-300 border-slate-700 hover:border-slate-600'
            }`}
          >
            純利益と自動連動 ({Math.max(0, netProfitPt)} Pt)
          </button>

          <div className="flex items-center gap-1.5 bg-[#090D16] border border-slate-700 rounded-xl px-3 py-1 min-h-[40px]">
            <label htmlFor="manual-pt-input" className="text-xs text-slate-400 whitespace-nowrap">
              手持ちPt指定:
            </label>
            <input
              id="manual-pt-input"
              type="number"
              min={0}
              value={manualPtOverride !== null ? manualPtOverride : ''}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  onSetManualPtOverride(null);
                } else {
                  const num = Math.max(0, Math.round(Number(raw) || 0));
                  onSetManualPtOverride(num);
                }
              }}
              placeholder={String(Math.max(0, netProfitPt))}
              className="w-20 bg-transparent text-sm font-mono font-bold text-cyan-300 focus:outline-none text-right tabular-nums"
            />
            <span className="text-xs font-mono text-slate-400">Pt</span>
          </div>
        </div>
      </section>

      {/* 2. Add New Wishlist Target Form */}
      <form
        onSubmit={handleAddSubmit}
        aria-label="ウィッシュリスト追加フォーム"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Target className="w-4 h-4 text-cyan-400" />
          <span>新しい目標アイテムを追加</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <label htmlFor="wish-name" className="block text-xs text-slate-400 mb-1">
              欲しいアイテム名
            </label>
            <input
              id="wish-name"
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="例: デラックススキン / Warframeスロット / フォーマバンドル"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="wish-pt" className="block text-xs text-slate-400 mb-1">
              必要プラチナ (Pt)
            </label>
            <input
              id="wish-pt"
              type="number"
              min={1}
              value={newTargetPt}
              onChange={(e) => {
                setNewTargetPt(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="165"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="sm:col-span-3 flex items-end">
            <button
              type="submit"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>目標を追加</span>
            </button>
          </div>
        </div>
        {formError && <p className="text-xs text-rose-400">{formError}</p>}
      </form>

      {/* 3. Wishlist Cards with Progress Bars & Remaining Pt / Purchasable Status */}
      <section aria-label="ウィッシュリスト一覧" className="space-y-3">
        {wishlist.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-slate-800 p-8 text-center text-sm text-slate-400">
            ウィッシュリストが空です。欲しいスキンやスロット、アルケインなどの目標Ptを登録しましょう。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {wishlist.map((item) => {
              const progress = evaluateWishlistProgress(activePt, item.targetPt);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col justify-between gap-4 ${
                    item.purchased
                      ? 'bg-[#0D1320] border-slate-800/70 opacity-75'
                      : progress.isPurchasable
                      ? 'bg-[#111827] border-amber-500/60'
                      : 'bg-[#111827] border-slate-800'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleWishlistPurchased(item.id)}
                        aria-label={`${item.name} を${item.purchased ? '未購入に戻す' : '購入済みにする'}`}
                        className="flex items-start gap-2.5 text-left group cursor-pointer min-w-0 flex-1"
                      >
                        <span className="mt-0.5 text-amber-400 shrink-0">
                          {item.purchased ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-500 group-hover:text-amber-400" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <h4
                            className={`text-base font-semibold truncate ${
                              item.purchased
                                ? 'line-through text-slate-400'
                                : 'text-slate-100'
                            }`}
                          >
                            {item.name}
                          </h4>
                          <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                            目標: {item.targetPt.toLocaleString()} Pt · 現在:{' '}
                            {activePt.toLocaleString()} Pt ({progress.progressPercent}%)
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteWishlistItem(item.id)}
                        aria-label={`ウィッシュリストから ${item.name} を削除`}
                        className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full h-3 rounded-lg bg-[#090D16] border border-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${item.purchased ? 100 : progress.progressPercent}%` }}
                        className={`h-full transition-all ${
                          item.purchased
                            ? 'bg-emerald-500'
                            : progress.isPurchasable
                            ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                            : 'bg-gradient-to-r from-cyan-600 to-cyan-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Status footer */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-xs">
                    <span className="text-slate-400">
                      {item.purchased ? 'ステータス: 購入済み達成' : '購入判定'}
                    </span>

                    {item.purchased ? (
                      <span className="font-semibold text-emerald-400">
                        購入済み ✓
                      </span>
                    ) : progress.isPurchasable ? (
                      <span className="font-semibold text-amber-300">
                        購入可能！ (余剰 +{(activePt - item.targetPt).toLocaleString()} Pt)
                      </span>
                    ) : (
                      <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                        あと {progress.remainingPt.toLocaleString()} Pt
                      </span>
                    )}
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
