import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Clock } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface SignalLogPanelProps {
  signalLog: { time: string; msg: string; type: 'warn' | 'info' | 'success' }[];
}

export const SignalLogPanel: React.FC<SignalLogPanelProps> = React.memo(({ signalLog }) => {
  return (
    <div className="bg-[#0D0D0D] border border-white/5 p-4 rounded-sm flex flex-col h-[280px]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-3 h-3 text-orange-400" />
          <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Real-time Signals (實時監控信號)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" />
          <span className="text-[8px] font-mono text-white/20 uppercase tracking-widest">Deep Pulse Engine</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        <AnimatePresence mode="popLayout" initial={false}>
          {signalLog.map((log, i) => (
            <motion.div 
              key={`${log.time}-${i}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "p-2.5 bg-white/5 border-l-2 text-[10px] font-mono flex items-start gap-3 rounded-r-sm",
                log.type === 'warn' ? "border-orange-500 bg-orange-500/5 text-orange-200" :
                log.type === 'success' ? "border-green-500 bg-green-500/5 text-green-200" : "border-blue-500 bg-blue-500/5 text-blue-200"
              )}
            >
              <Clock className="w-3 h-3 mt-0.5 opacity-40 shrink-0" />
              <div className="space-y-1">
                <span className="opacity-40 tabular-nums">[{log.time}]</span>
                <p className="font-bold leading-relaxed">{log.msg}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {signalLog.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20 gap-3 grayscale">
            <Zap className="w-8 h-8" />
            <span className="text-[8px] font-mono uppercase tracking-[0.2em]">Listening for signals...</span>
          </div>
        )}
      </div>
    </div>
  );
});

SignalLogPanel.displayName = 'SignalLogPanel';
