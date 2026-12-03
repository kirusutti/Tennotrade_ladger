import React, { useState } from 'react';
import { BarChart3, Trophy, Calendar } from 'lucide-react';
import {
  AnalyticsPeriod,
  TradeTransaction,
  computeDailyProgression,
  computeTopEarners,
  filterTransactionsByPeriod,
  calculateLedgerSummary,
} from '../utils/tradeLogic';

interface AnalyticsTabProps {
  transactions: TradeTransaction[];
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ transactions }) => {
  const [period, setPeriod] = useState<AnalyticsPeriod>('7d');
  const [chartMode, setChartMode] = useState<'bar' | 'line'>('bar');

  const dailyPoints = computeDailyProgression(transactions, period);
  const topEarners = computeTopEarners(transactions, period);
  const periodTransactions = filterTransactionsByPeriod(transactions, period);
  const periodSummary = calculateLedgerSummary(periodTransactions);

  const maxDailyValue = Math.max(
    10,
    ...dailyPoints.map((p) => Math.max(p.sales, Math.abs(p.net)))
  );

  const periodLabels: { key: AnalyticsPeriod; label: string }[] = [
    { key: '7d', label: '直近7日' },
    { key: '30d', label: '直近30日' },
    { key: 'all', label: '全期間' },
  ];

  // SVG line chart points calculation
  const svgWidth = 720;
  const svgHeight = 220;
  const padX = 40;
  const padY = 24;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const lineCoords = dailyPoints.map((pt, idx) => {
    const x =
      dailyPoints.length <= 1
        ? padX + plotW / 2
        : padX + (idx / (dailyPoints.length - 1)) * plotW;
    const val = Math.max(0, pt.sales);
    const y = padY + plotH - (val / maxDailyValue) * plotH;
    return { x, y, pt };
  });

  const polylinePoints = lineCoords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="space-y-6">
      {/* Period Selector & Period KPI Strip */}
      <section
        aria-label="分析期間切り替え"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-center gap-2.5">
          <Calendar className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="text-base font-display font-semibold text-slate-100">
              プラチナ収支グラフ分析
            </h2>
            <p className="text-xs text-slate-400">
              選択期間の売上: +{periodSummary.totalSales.toLocaleString()} Pt · 純利益:{' '}
              {periodSummary.netProfit >= 0 ? '+' : ''}
              {periodSummary.netProfit.toLocaleString()} Pt
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="期間切り替え"
          className="inline-flex p-1 rounded-xl bg-[#090D16] border border-slate-800 self-start sm:self-auto"
        >
          {periodLabels.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPeriod(item.key)}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                period === item.key
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* 1. Daily Platinum Progression Chart */}
      <section
        aria-label="日別のプラチナ獲得推移"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-display font-semibold text-slate-100">
              日別のプラチナ獲得推移
            </h3>
          </div>

          <div
            role="group"
            aria-label="グラフ表示形式"
            className="inline-flex p-1 rounded-lg bg-[#090D16] border border-slate-800"
          >
            <button
              type="button"
              onClick={() => setChartMode('bar')}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartMode === 'bar'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              棒グラフ
            </button>
            <button
              type="button"
              onClick={() => setChartMode('line')}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartMode === 'line'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              折れ線グラフ
            </button>
          </div>
        </div>

        {dailyPoints.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            対象期間の取引データがありません。
          </div>
        ) : chartMode === 'bar' ? (
          <div className="pt-2">
            <div className="h-56 flex items-end gap-1.5 sm:gap-3 pt-6 pb-2 px-2 border-b border-slate-800 overflow-x-auto">
              {dailyPoints.map((pt) => {
                const heightPercent = Math.round((pt.sales / maxDailyValue) * 100);
                return (
                  <div
                    key={pt.date}
                    className="flex-1 min-w-[36px] h-full flex flex-col items-center justify-end group"
                  >
                    <span className="text-[11px] font-mono text-cyan-300 tabular-nums mb-1">
                      {pt.sales > 0 ? `+${pt.sales}` : '0'}
                    </span>
                    <div className="w-full max-w-[44px] h-[150px] flex items-end justify-center bg-slate-900/60 rounded-t-lg overflow-hidden">
                      <div
                        style={{ height: `${Math.max(pt.sales > 0 ? 8 : 2, heightPercent)}%` }}
                        className={`w-full rounded-t-lg transition-all ${
                          pt.sales > 0
                            ? 'bg-gradient-to-t from-cyan-600 to-cyan-400 group-hover:from-amber-500 group-hover:to-amber-300'
                            : 'bg-slate-800'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-3 px-2 pt-2 overflow-x-auto">
              {dailyPoints.map((pt) => (
                <div
                  key={pt.date}
                  className="flex-1 min-w-[36px] text-center text-[11px] font-mono text-slate-400 tabular-nums"
                >
                  {pt.shortDate}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-56 text-cyan-400"
              role="img"
              aria-label="日別プラチナ獲得推移の折れ線グラフ"
            >
              {/* Horizontal reference lines */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padY + plotH * (1 - ratio);
                const labelVal = Math.round(maxDailyValue * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={svgWidth - padX}
                      y2={y}
                      stroke="#1E293B"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {labelVal}
                    </text>
                  </g>
                );
              })}

              {lineCoords.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                  points={polylinePoints}
                />
              )}

              {lineCoords.map(({ x, y, pt }) => (
                <g key={pt.date}>
                  <circle cx={x} cy={y} r="4.5" fill="#F59E0B" stroke="#090D16" strokeWidth="2" />
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    className="fill-cyan-300 text-[10px] font-mono"
                  >
                    {pt.sales > 0 ? `+${pt.sales}` : ''}
                  </text>
                  <text
                    x={x}
                    y={svgHeight - 4}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {pt.shortDate}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
      </section>

      {/* 2. Top 5 Best Earning Items Horizontal Bar Chart */}
      <section
        aria-label="稼ぎ頭アイテムランキング"
        className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-display font-semibold text-slate-100">
              稼ぎ頭アイテムランキング (累計売上 トップ5)
            </h3>
          </div>
          <span className="text-xs text-slate-400">アイテム別合計獲得Pt</span>
        </div>

        {topEarners.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            選択期間内の売却データがありません。
          </div>
        ) : (
          <div className="space-y-3.5">
            {topEarners.map((item, index) => (
              <div key={item.itemName} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                        index === 0
                          ? 'bg-amber-500 text-slate-950'
                          : index === 1
                          ? 'bg-slate-300 text-slate-950'
                          : index === 2
                          ? 'bg-amber-700 text-amber-100'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="font-semibold text-slate-100 truncate">
                      {item.itemName}
                    </span>
                    <span className="text-xs text-slate-400 shrink-0">
                      ({item.count}回売却)
                    </span>
                  </div>

                  <div className="font-mono font-bold text-amber-300 tabular-nums shrink-0">
                    +{item.totalPt.toLocaleString()} Pt
                  </div>
                </div>

                <div className="w-full h-3 rounded-lg bg-[#090D16] border border-slate-800/90 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(6, item.sharePercent)}%` }}
                    className={`h-full rounded-lg transition-all ${
                      index === 0
                        ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                        : 'bg-gradient-to-r from-cyan-600 to-cyan-400'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
