import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, AlertTriangle, Gauge, Clock, ShieldAlert, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { StressState } from '@/src/App';

interface StressTerminalProps {
  stress: StressState | null;
  timeframe: string;
}

export const StressTerminal: React.FC<StressTerminalProps> = React.memo(({ stress, timeframe }) => {
  const signals = useMemo(() => {
    if (!stress) return [];
    
    return [
      {
        id: 'vacuum',
        label: 'VACUUM ZONE',
        desc: '加速真空區 (Inertia Vacuum)',
        icon: Gauge,
        data: stress.vacuum,
      },
      {
        id: 'reversal',
        label: 'REVERSAL',
        desc: '反轉倒數偵測 (Reversal Countdown)',
        icon: Clock,
        data: stress.reversal,
      },
      {
        id: 'superPower',
        label: 'SUPER POWER',
        desc: '極端動能爆發 (Extreme Momentum)',
        icon: Zap,
        data: stress.superPower,
      },
      {
        id: 'divergence',
        label: 'DIVERGENCE',
        desc: '動能背離偵測 (Momentum Exhaustion)',
        icon: AlertTriangle,
        data: stress.divergence,
      }
    ];
  }, [stress]);

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-sm overflow-hidden flex flex-col h-full shadow-2xl">
      {/* Header */}
      <div className="px-3 py-2 bg-white/5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-4 h-4 text-white/60" />
          <span className="text-[11px] font-mono font-bold text-white uppercase tracking-[0.2em]">物理壓力終端 (Structural Stress Gauge)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
          <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">Scanning {timeframe.toUpperCase()}</span>
        </div>
      </div>

      {/* Main Signal Area */}
      <div className="p-3 grid grid-cols-4 gap-2 flex-1">
        {signals.map((sig) => {
          const isActive = sig.data.active;
          const isConfirmed = sig.data.confirmed || sig.data.count >= 12; // 12 cycles = confirmed
          const type = sig.data.type;
          
          // Color Logic: Amber Gold for UP, Electric Blue for DOWN
          const activeColor = type === 'up' ? 'text-orange-400' : 'text-blue-400';
          const activeBg = type === 'up' ? 'bg-orange-500/20' : 'bg-blue-500/20';
          const activeBorder = type === 'up' ? 'border-orange-500/50' : 'border-blue-500/50';
          const shadowColor = type === 'up' ? 'shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'shadow-[0_0_15px_rgba(59,130,246,0.3)]';

          // Directional Warnings
          const getWarning = () => {
            if (!isConfirmed) return null;
            const dir = type === 'up' ? '向上' : '向下';
            switch(sig.id) {
              case 'superPower': return `極端動能已${dir}鎖定，趨勢進入非理性狂飆。`;
              case 'divergence': return `檢測到結構性${dir}背離，警告反轉風險極高。`;
              case 'vacuum': return `進入${dir}加速真空區，缺乏物理阻力，慣性跳空確認。`;
              case 'reversal': return `${dir}反轉倒計時已確認，物理重心正在激烈移位。`;
              default: return '';
            }
          };

          const warning = getWarning();

          return (
            <div 
              key={sig.id}
              className={cn(
                "p-2 rounded-sm border transition-all duration-500 flex flex-col gap-1.5 relative overflow-hidden",
                isActive ? cn(activeBg, activeBorder, shadowColor) : "bg-white/2 border-white/5 opacity-50 grayscale"
              )}
            >
              {/* Confirmed Badge */}
              <AnimatePresence>
                {isConfirmed && (
                  <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={`${sig.id}-confirmed`}
                    className={cn(
                      "absolute top-0 right-0 px-2 py-0.5 text-[7px] font-mono font-bold uppercase z-10",
                      type === 'up' ? "bg-orange-500 text-black shadow-[0_0_8px_orange]" : "bg-blue-500 text-black shadow-[0_0_8px_blue]"
                    )}
                  >
                    Confirmed {type.toUpperCase()}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Progress Background (Frequency Monitor) */}
              <div className="absolute bottom-0 left-0 h-0.5 bg-white/10 w-full">
                <motion.div 
                  className={cn("h-full transition-all duration-1000", isActive ? (type === 'up' ? "bg-orange-400" : "bg-blue-400") : "bg-white/20")}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((sig.data.count / 12) * 100, 100)}%` }} 
                />
              </div>

              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <sig.icon className={cn("w-4 h-4", isActive ? activeColor : "text-white/20")} />
                    <span className={cn("text-[11px] font-mono font-bold uppercase tracking-widest", isActive ? activeColor : "text-white/40")}>
                      {sig.label}
                    </span>
                    {isActive && (
                      <motion.div 
                        animate={{ scale: [1, 1.2, 1], rotate: type === 'up' ? 0 : 180 }} 
                        transition={{ repeat: Infinity, duration: 1 }}
                      >
                        <TrendingUp className={cn("w-3 h-3", type === 'up' ? "text-orange-400" : "text-blue-400")} />
                      </motion.div>
                    )}
                  </div>
                  <span className="text-[8px] font-mono text-white/30 truncate max-w-[150px]">{sig.desc}</span>
                </div>
                <div className="text-right">
                  <div className="text-[7px] font-mono text-white/20 uppercase leading-none">本日累計 (Count)</div>
                  <div className={cn("text-lg font-mono font-black", isActive ? "text-white" : "text-white/20")}>
                    {sig.data.count.toString().padStart(2, '0')}
                  </div>
                </div>
              </div>

              {/* Confirm Hint Text */}
              <AnimatePresence>
                {warning && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-1 pt-1 border-t border-white/5"
                  >
                    <p className={cn("text-[9px] font-bold leading-tight", activeColor)}>
                      {warning}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Flash Intensity Effect */}
              {isActive && !isConfirmed && (
                <motion.div 
                  animate={{ opacity: [0, 0.4, 0] }}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  className={cn("absolute inset-0 pointer-events-none", activeBg)}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* New: Momentum Supply Gauge (Warrior Layer) */}
      {stress && (
        <div className="px-3 py-2 bg-[#0F0F0F] border-t border-white/5 space-y-1.5">
          <div className="flex justify-between items-center">
             <div className="flex items-center gap-2">
                <Gauge className="w-3 h-3 text-white/40" />
                <span className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em] font-mono">動能剩餘量 (Momentum Supply)</span>
             </div>
             <span className={cn(
               "text-[9px] font-mono font-bold",
               (stress.momentumSupply ?? 100) > 70 ? "text-green-400" : (stress.momentumSupply ?? 100) > 30 ? "text-orange-400" : "text-red-500 animate-pulse"
             )}>
               {(stress.momentumSupply ?? 0).toFixed(1)}% AVAILABLE
             </span>
          </div>
          <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
             <motion.div 
               initial={{ width: 0 }}
               animate={{ width: `${stress.momentumSupply ?? 0}%` }}
               className={cn(
                 "h-full rounded-full transition-all duration-1000",
                 (stress.momentumSupply ?? 100) > 70 ? "bg-gradient-to-r from-green-600 to-green-400 shadow-[0_0_8px_rgba(34,197,94,0.4)]" : 
                 (stress.momentumSupply ?? 100) > 30 ? "bg-gradient-to-r from-orange-600 to-orange-400 shadow-[0_0_8px_rgba(249,115,22,0.4)]" : 
                 "bg-gradient-to-r from-red-600 to-red-400 shadow-[0_0_8px_rgba(239,68,68,0.4)]"
               )}
             />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[7px] font-mono font-bold text-white/20 uppercase tracking-tighter">Energy Decay Dynamics</span>
            <div className="flex items-center gap-1.5">
               {stress.isExhaustedBounce && (
                 <div className="px-1 py-0.5 bg-red-500/10 border border-red-500/30 rounded-xs flex items-center gap-1 animate-pulse">
                    <AlertTriangle className="w-2.5 h-2.5 text-red-500" />
                    <span className="text-[7px] font-black text-red-500 uppercase tracking-tighter italic">虛彈警示 (Exhausted Bounce)</span>
                 </div>
               )}
               <span className="text-[8px] font-mono text-white/40 uppercase">
                 {(stress.momentumSupply ?? 100) < 40 ? '⚠️ 注意：動能正在枯竭' : '儲備正常'}
               </span>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info */}
      <div className="px-3 py-1.5 bg-black/40 border-t border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[8px] font-mono text-white/30 uppercase">
          <Clock className="w-2.5 h-2.5" />
          每日 0:00 UTC 重置訊號
        </div>
        <div className="text-[8px] font-mono text-white/20 italic">
          Power by CCP Emotional Pivot Theory
        </div>
      </div>
    </div>
  );
});

StressTerminal.displayName = 'StressTerminal';
