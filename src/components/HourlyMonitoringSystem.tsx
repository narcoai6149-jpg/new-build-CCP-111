import React from 'react';
import { Clock, TrendingUp, TrendingDown, Info, ChevronRight } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { HourlyStat } from '@/src/services/marketService';

interface HourlyMonitoringSystemProps {
  hourlyHistory: HourlyStat[];
  extremeMilestones: any;
  logPage: number;
  setLogPage: (page: number | ((p: number) => number)) => void;
  LOGS_PER_PAGE: number;
}

export const HourlyMonitoringSystem: React.FC<HourlyMonitoringSystemProps> = React.memo(({
  hourlyHistory,
  extremeMilestones,
  logPage,
  setLogPage,
  LOGS_PER_PAGE
}) => {
  return (
    <div className="bg-[#0D0D0D] border border-blue-500/30 p-6 rounded-sm space-y-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-2 bg-blue-500/10 border-b border-l border-blue-500/20 text-[8px] font-mono text-blue-400 uppercase">
        24x7 Hourly Strategic Monitoring System
      </div>
      
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/20 rounded-sm">
            <Clock className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h2 className="font-mono text-sm uppercase tracking-widest text-white">24x7 全天候監察日誌</h2>
            <div className="text-[10px] font-mono text-blue-400/60 uppercase">24x7 Hourly Strategic Monitoring</div>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-sm border border-white/10">
            <button 
              onClick={() => setLogPage(p => Math.max(0, p - 1))}
              disabled={logPage === 0}
              className="p-1.5 bg-white/5 hover:bg-white/10 rounded-sm disabled:opacity-20 transition-colors"
            >
              <ChevronRight className="w-4 h-4 rotate-180 text-white" />
            </button>
            <span className="text-[10px] font-mono text-white/60 px-2 min-w-[60px] text-center">PAGE {logPage + 1}</span>
            <button 
              onClick={() => setLogPage(p => p + 1)}
              disabled={(logPage + 1) * LOGS_PER_PAGE >= hourlyHistory.length}
              className="p-1.5 bg-white/5 hover:bg-white/10 rounded-sm disabled:opacity-20 transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 p-3 rounded-sm flex items-center gap-3">
        <Info className="w-4 h-4 text-blue-400 shrink-0" />
        <p className="text-[10px] font-mono text-blue-400 leading-relaxed text-xs">
          <span className="font-bold">24x7 監察提示：</span>當前日誌以「每小時」為物理採樣單位進行全天候監控。
        </p>
      </div>

      {/* Extreme Milestones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {extremeMilestones?.high && (
          <div className="p-3 bg-orange-500/5 border border-orange-500/20 rounded-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-orange-500/20 rounded-full flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-orange-400" />
              </div>
              <div>
                <div className="text-[8px] font-mono text-orange-400 uppercase font-bold">最近一次極端高位 (CC ≥ 90)</div>
                <div className="text-[10px] font-mono text-white">
                  {new Date(extremeMilestones.high.time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  <span className="mx-2 text-white/20">|</span>
                  ${extremeMilestones.high.price.toLocaleString()}
                </div>
              </div>
            </div>
            <button 
              onClick={() => setLogPage(extremeMilestones.high!.page)}
              className="px-3 py-1.5 bg-orange-500/20 hover:bg-orange-500/40 border border-orange-500/30 rounded-sm text-[8px] font-mono text-orange-400 uppercase font-bold transition-all"
            >
              定位日誌 (Page {extremeMilestones.high.page + 1})
            </button>
          </div>
        )}
        {extremeMilestones?.low && (
          <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                <TrendingDown className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <div className="text-[8px] font-mono text-blue-400 uppercase font-bold">最近一次極端低位 (CC ≤ 10)</div>
                <div className="text-[10px] font-mono text-white">
                  {new Date(extremeMilestones.low.time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  <span className="mx-2 text-white/20">|</span>
                  ${extremeMilestones.low.price.toLocaleString()}
                </div>
              </div>
            </div>
            <button 
              onClick={() => setLogPage(extremeMilestones.low!.page)}
              className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/40 border border-blue-500/30 rounded-sm text-[8px] font-mono text-blue-400 uppercase font-bold transition-all"
            >
              定位日誌 (Page {extremeMilestones.low.page + 1})
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10">
              <th className="py-3 px-4 text-[10px] font-mono text-white/40 uppercase tracking-widest">Time</th>
              <th className="py-3 px-4 text-[10px] font-mono text-white/40 uppercase tracking-widest text-center">CC</th>
              <th className="py-3 px-4 text-[10px] font-mono text-white/40 uppercase tracking-widest text-center">Price (當時價格)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {hourlyHistory.slice().reverse().slice(logPage * LOGS_PER_PAGE, (logPage + 1) * LOGS_PER_PAGE).map((stat, i) => (
              <tr key={i} className="hover:bg-white/5 transition-colors text-xs">
                <td className="py-3 px-4 text-white/60 font-mono">
                  {new Date(stat.time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </td>
                <td className="py-3 px-4 text-center">
                   <span className={cn(
                    "font-mono font-bold px-2 py-0.5 rounded-sm",
                    stat.cc > 80 ? "bg-orange-500/20 text-orange-400" : 
                    stat.cc < 20 ? "bg-blue-500/20 text-blue-400" : "text-white/60"
                  )}>
                    {stat.cc.toFixed(1)}
                  </span>
                </td>
                <td className="py-3 px-4 text-center font-mono text-white/40">
                   ${stat.price.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});

HourlyMonitoringSystem.displayName = 'HourlyMonitoringSystem';
