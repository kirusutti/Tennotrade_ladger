import React, { useState } from 'react';
import { Copy, Check, User, X, Plus, Trash2, Terminal, MessageSquare } from 'lucide-react';
import { BUILTIN_COMMANDS, CustomPhrase, formatChatCommand } from '../utils/tradeLogic';

interface CommandsTabProps {
  ign: string;
  onIgnChange: (val: string) => void;
  customPhrases: CustomPhrase[];
  onAddCustomPhrase: (label: string, phrase: string) => void;
  onDeleteCustomPhrase: (id: string) => void;
  onCopySuccess: (copiedText: string) => void;
}

export const CommandsTab: React.FC<CommandsTabProps> = ({
  ign,
  onIgnChange,
  customPhrases,
  onAddCustomPhrase,
  onDeleteCustomPhrase,
  onCopySuccess,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newPhrase, setNewPhrase] = useState('');
  const [lastCopiedId, setLastCopiedId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const handleCopy = async (item: CustomPhrase) => {
    const output = formatChatCommand(ign, item);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(output);
      } else {
        const ta = document.createElement('textarea');
        ta.value = output;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch {
      // Fallback if clipboard blocked in headless context
    }
    setLastCopiedId(item.id);
    onCopySuccess(output);
    setTimeout(() => {
      setLastCopiedId((prev) => (prev === item.id ? null : prev));
    }, 1400);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimLabel = newLabel.trim();
    const trimPhrase = newPhrase.trim();
    if (!trimPhrase) {
      setFormError('英語フレーズを入力してください');
      return;
    }
    onAddCustomPhrase(trimLabel || 'カスタム定型文', trimPhrase);
    setNewLabel('');
    setNewPhrase('');
    setFormError('');
  };

  const hasIgn = ign.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* 1. Target Player IGN Input Box at the very top */}
      <section
        aria-label="取引相手プレイヤー名 (IGN)"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <label
            htmlFor="ign-input"
            className="text-sm font-semibold text-amber-300 flex items-center gap-2"
          >
            <User className="w-4 h-4 text-amber-400 shrink-0" />
            <span>取引相手のプレイヤー名 (IGN)</span>
          </label>
          <span className="text-xs text-slate-400">
            {hasIgn
              ? `連動中: /w ${ign.trim()} ... を自動付与`
              : '空欄時は /w {IGN} を省いた英語フレーズのみコピー'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              id="ign-input"
              type="text"
              value={ign}
              onChange={(e) => onIgnChange(e.target.value)}
              placeholder="例: TennoPrime_99 (空欄でも英語フレーズ単体コピー可)"
              className="w-full min-h-[48px] pl-4 pr-10 py-2.5 rounded-xl bg-[#090D16] border border-slate-700/80 text-slate-100 placeholder-slate-500 text-base font-mono focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={() => onIgnChange('')}
            aria-label="IGNをクリア"
            disabled={!ign}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none text-slate-200 font-medium text-sm flex items-center gap-1.5 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>クリア</span>
          </button>
        </div>
      </section>

      {/* 2. Built-in Game Chat Command Generator Buttons */}
      <section aria-label="標準トレードコマンド＆定型文" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-display font-semibold text-slate-100 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            <span>ワンタップ・チャットコマンド</span>
          </h2>
          <span className="text-xs text-slate-400">タップで即座にクリップボードへコピー</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {BUILTIN_COMMANDS.map((cmd) => {
            const preview = formatChatCommand(ign, cmd);
            const isCopied = lastCopiedId === cmd.id;
            return (
              <button
                key={cmd.id}
                type="button"
                onClick={() => handleCopy(cmd)}
                className={`group text-left min-h-[72px] p-4 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                  isCopied
                    ? 'bg-cyan-950/60 border-cyan-400 text-cyan-100'
                    : 'bg-[#111827] hover:bg-[#172033] border-slate-800 hover:border-amber-500/50 text-slate-100'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-amber-300 group-hover:text-amber-200">
                      {cmd.label}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-xs text-slate-400">
                      {cmd.isCommandOnly ? '招待' : hasIgn ? 'Whisper連動' : 'フレーズ単体'}
                    </span>
                  </div>
                  <p className="text-sm font-mono text-cyan-300/95 truncate">
                    {preview}
                  </p>
                </div>

                <div
                  className={`min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isCopied
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800/80 group-hover:bg-amber-500/20 text-slate-300 group-hover:text-amber-300'
                  }`}
                >
                  {isCopied ? <Check className="w-5 h-5" /> : <Copy className="w-4 h-4" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Custom English Phrases Section */}
      <section aria-label="自分用の英語定型文" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-display font-semibold text-slate-100 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-400" />
            <span>自分用の英語定型文 ({customPhrases.length})</span>
          </h2>
          <span className="text-xs text-slate-400">IGN入力時は自動で /w {'{IGN}'} が付与されます</span>
        </div>

        {customPhrases.length === 0 ? (
          <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 text-center text-sm text-slate-400">
            登録されたカスタム定型文はありません。下のフォームからよく使う英語フレーズを追加できます。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customPhrases.map((item) => {
              const preview = formatChatCommand(ign, item);
              const isCopied = lastCopiedId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition-colors flex items-stretch justify-between overflow-hidden ${
                    isCopied
                      ? 'bg-cyan-950/60 border-cyan-400'
                      : 'bg-[#111827] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="flex-1 text-left p-4 min-w-0 flex items-center justify-between gap-3 hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-200 mb-1 truncate">
                        {item.label}
                      </div>
                      <p className="text-sm font-mono text-cyan-300/90 truncate">
                        {preview}
                      </p>
                    </div>
                    <span
                      className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center shrink-0 ${
                        isCopied
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteCustomPhrase(item.id)}
                    aria-label={`${item.label} を削除`}
                    className="min-w-[48px] px-3 flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 border-l border-slate-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Custom Phrase Form */}
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-slate-200">新しい英語定型文を追加</h3>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label htmlFor="custom-phrase-label" className="block text-xs text-slate-400 mb-1">
                見出しラベル (日本語メモ)
              </label>
              <input
                id="custom-phrase-label"
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="例: 値引き交渉お断り"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="sm:col-span-6">
              <label htmlFor="custom-phrase-text" className="block text-xs text-slate-400 mb-1">
                英語フレーズ (/w {'{IGN}'} は自動付与されるため不要)
              </label>
              <input
                id="custom-phrase-text"
                type="text"
                value={newPhrase}
                onChange={(e) => {
                  setNewPhrase(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="例: Sorry, price is firm!"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#090D16] border border-slate-700 text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="sm:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>追加</span>
              </button>
            </div>
          </div>
          {formError && <p className="text-xs text-rose-400">{formError}</p>}
        </form>
      </section>
    </div>
  );
};
