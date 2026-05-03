import React from 'react';
import { type BacktestResult } from '../services/marketService';
import { TrendingUp, TrendingDown, Target, Activity, ShieldCheck } from 'lucide-react';
import { cn } from '../lib/utils';

interface BacktestSummaryPanelProps {
  results: Record<string, BacktestResult | null>;
  selectedTimeframe: string;
}

export const BacktestSummaryPanel: React.FC<BacktestSummaryPanelProps> = ({ results, selectedTimeframe }) => {
  const result = results[selectedTimeframe];

  if (!result) return null;

  return (
    <div className="bg-[#0D0D0D] border border-white/10 rounded-sm overflow-hidden mb-8">
      <div className="bg-white/[0.02] px-4 py-2 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-orange-500" />
          <h2 className="text-[11px] font-mono font-bold text-white uppercase tracking-[0.2em]">戰略績效回測報告 (Strategic Backtest Report)</h2>
        </div>
        <div className="text-[9px] font-mono text-white/30 uppercase tracking-widest">
          Timeframe: {selectedTimeframe} | Sample: 1000 Candles
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 divide-x divide-white/5">
        <div className="p-6 flex flex-col items-center justify-center gap-1">
          <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">勝率 (Win Rate)</span>
          <div className="text-3xl font-mono font-bold text-green-400">
            {result.winRate?.toFixed(1) || '0.0'}%
          </div>
          <div className="w-24 h-1 bg-white/5 rounded-full overflow-hidden mt-1">
            <div 
              className="h-full bg-green-500 transition-all duration-1000" 
              style={{ width: `${result.winRate || 0}%` }} 
            />
          </div>
        </div>

        <div className="p-6 flex flex-col items-center justify-center gap-1">
          <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">累積收益 (Total PnL)</span>
          <div className={cn(
            "text-3xl font-mono font-bold",
            (result.totalPnL || 0) >= 0 ? "text-green-400" : "text-red-400"
          )}>
            {(result.totalPnL || 0) > 0 ? '+' : ''}{result.totalPnL?.toFixed(2) || '0.00'}%
          </div>
          <span className="text-[8px] font-mono text-white/20 uppercase tracking-tighter">Based on Unit Capital</span>
        </div>

        <div className="p-6 flex flex-col items-center justify-center gap-1">
          <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">交易次數 (Trades)</span>
          <div className="text-3xl font-mono font-bold text-white">
            {result.totalTrades || 0}
          </div>
          <div className="flex items-center gap-2 text-[8px] font-mono text-white/40">
             <span className="text-green-400/60">{result.wins || 0} Wins</span>
             <span>/</span>
             <span className="text-red-400/60">{(result.totalTrades || 0) - (result.wins || 0)} Losses</span>
          </div>
        </div>

        <div className="p-6 flex flex-col items-center justify-center gap-2">
          <div className="flex items-center gap-2 text-[9px] font-mono text-white/40 uppercase">
            <ShieldCheck className="w-3 h-3 text-orange-500/50" />
            Max Drawdown
          </div>
          <div className="text-xl font-mono font-bold text-red-500/80">
            -{result.maxDrawdown?.toFixed(2) || '0.00'}%
          </div>
          <div className="text-[8px] font-mono text-white/20 text-center uppercase leading-tight">
            戰略邊際風險控制有效
          </div>
        </div>
      </div>

      <div className="bg-white/[0.01] px-6 py-3 border-t border-white/5 flex items-center gap-8 overflow-x-auto whitespace-nowrap scrollbar-none">
        <div className="flex items-center gap-2">
          <Activity className="w-3 h-3 text-white/20" />
          <span className="text-[9px] font-mono text-white/40 uppercase">平均持倉:</span>
          <span className="text-[9px] font-mono text-white/80">{result.avgHoldTime?.toFixed(1) || '0.0'} 週期</span>
        </div>
        <div className="flex items-center gap-2 border-l border-white/5 pl-8">
          <TrendingUp className="w-3 h-3 text-green-500/40" />
          <span className="text-[9px] font-mono text-white/40 uppercase">平均獲利:</span>
          <span className="text-[9px] font-mono text-green-400">+{result.avgWin?.toFixed(2) || '0.00'}%</span>
        </div>
        <div className="flex items-center gap-2 border-l border-white/5 pl-8">
          <TrendingDown className="w-3 h-3 text-red-500/40" />
          <span className="text-[9px] font-mono text-white/40 uppercase">平均虧損:</span>
          <span className="text-[9px] font-mono text-red-400">-{result.avgLoss?.toFixed(2) || '0.00'}%</span>
        </div>
        <div className="flex items-center gap-2 border-l border-white/5 pl-8">
          <span className="text-[9px] font-mono text-white/40 uppercase">盈虧比 (R/R):</span>
          <span className="text-[9px] font-mono text-white font-bold">{result.profitFactor?.toFixed(2) || '0.00'}</span>
        </div>
      </div>
    </div>
  );
};
