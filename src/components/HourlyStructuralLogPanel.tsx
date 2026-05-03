import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Clock, TrendingUp, TrendingDown, Target, Zap } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface HourlyStructuralLogPanelProps {
  reports: {
    time: string;
    msg: string;
    type: 'report' | 'signal';
    tf?: string;
    status?: 'bull' | 'bear' | 'neutral';
    cc?: number;
  }[];
}

export const HourlyStructuralLogPanel: React.FC<HourlyStructuralLogPanelProps> = ({ reports }) => {
  return (
    <div className="bg-[#0D0D0D] border border-purple-500/20 rounded-sm flex flex-col h-[400px] shadow-[0_0_20px_rgba(168,85,247,0.05)]">
      <div className="bg-purple-500/5 px-4 py-3 border-b border-purple-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-purple-500" />
          <h2 className="text-[11px] font-mono font-bold text-white uppercase tracking-[0.2em]">4H 結構時序監控 (Hourly Structural Log)</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />
          <span className="text-[9px] font-mono text-purple-400/60 uppercase tracking-widest leading-none">Focus: 4H Anchor</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-purple-500/20 scrollbar-track-transparent">
        <AnimatePresence initial={false}>
          {reports.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-20 gap-3 grayscale">
              <Clock className="w-8 h-8" />
              <span className="text-[10px] font-mono uppercase tracking-[0.2em]">Awaiting hourly sequence...</span>
            </div>
          ) : (
            reports.map((report, i) => (
              <motion.div
                key={`${report.time}-${i}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "p-3 rounded-sm border-l-2 font-mono flex flex-col gap-2 transition-all hover:bg-white/[0.02]",
                  report.type === 'report' 
                    ? "bg-white/5 border-white/10" 
                    : "bg-purple-500/5 border-purple-500/40"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[10px] text-white/40">
                    <Clock className="w-3 h-3" />
                    <span>{report.time}</span>
                  </div>
                  {report.status && (
                    <div className={cn(
                      "px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-tighter",
                      report.status === 'bull' ? "bg-green-500/20 text-green-400" :
                      report.status === 'bear' ? "bg-red-500/20 text-red-400" : "bg-white/10 text-white/40"
                    )}>
                      {report.status}
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-3">
                  {report.type === 'report' ? (
                    <Target className="w-4 h-4 text-white/20 mt-0.5 shrink-0" />
                  ) : (
                    <Zap className="w-4 h-4 text-purple-500 mt-0.5 shrink-0 animate-pulse" />
                  )}
                  <div className="space-y-1">
                    <p className={cn(
                      "text-xs leading-relaxed",
                      report.type === 'report' ? "text-white/80" : "text-purple-400 font-bold"
                    )}>
                      {report.msg}
                    </p>
                    {report.cc !== undefined && (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-white/5 h-1 rounded-full overflow-hidden max-w-[60px]">
                          <div 
                            className={cn("h-full", report.cc > 50 ? "bg-green-500" : "bg-red-500")}
                            style={{ width: `${report.cc}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-white/30">CC: {report.cc.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {report.type === 'report' && (
                  <div className="flex items-center gap-3 pt-1 border-t border-white/5">
                    {report.status === 'bull' ? (
                      <TrendingUp className="w-3 h-3 text-green-500/40" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-red-500/40" />
                    )}
                    <span className="text-[9px] text-white/20 uppercase tracking-widest italic leading-none">
                      {report.status === 'bull' ? "Physical Structure Locked" : "Gravity Pull Dominant"}
                    </span>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <div className="p-3 bg-purple-500/5 border-t border-purple-500/20">
        <div className="flex items-center justify-between text-[8px] font-mono text-white/20 uppercase tracking-widest">
          <span>Max Persistence: 24 Hours</span>
          <span>Sample Rate: 1H Snapshot</span>
        </div>
      </div>
    </div>
  );
};
