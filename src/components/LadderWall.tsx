import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, TrendingUp, TrendingDown, Activity, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../lib/utils';
import { LadderResult } from '../services/marketService';

interface LadderWallProps {
  data?: LadderResult;
  allData?: {
    destiny: Record<string, LadderResult>;
    battlefield: Record<string, LadderResult>;
    tactical: Record<string, LadderResult>;
  };
  timeframe: string;
}

export const LadderWall: React.FC<LadderWallProps> = ({ data, allData, timeframe }) => {
  if (!data || data.steps.length === 0) {
    return (
      <div className="bg-[#0A0A0A] border border-white/5 p-6 rounded-sm flex items-center justify-center h-[400px]">
        <div className="text-center space-y-2">
          <Layers className="w-8 h-8 text-white/10 mx-auto animate-pulse" />
          <p className="text-[10px] font-mono text-cyan-400/20 uppercase tracking-widest">物理梯級引擎初始化中...</p>
        </div>
      </div>
    );
  }

  const { current, steps } = data;
  
  // Determine direction based on previous step
  const lastFinalizedStep = steps.length > 1 ? steps[steps.length - 2] : null;
  const isMovingUp = lastFinalizedStep ? current.price > lastFinalizedStep.price : current.cc >= 50;

  // Calculate Historical Extremes
  const surgeSteps = steps.filter(s => s.type === 'Surge');
  const normalSteps = steps.filter(s => s.type === 'Normal');
  const breachSteps = steps.filter(s => s.type === 'Breach');

  const maxSurge = surgeSteps.length > 0 ? surgeSteps.reduce((max, s) => s.level > max.level ? s : max, surgeSteps[0]) : null;
  const maxNormal = normalSteps.length > 0 ? normalSteps.reduce((max, s) => s.level > max.level ? s : max, normalSteps[0]) : null;
  const minNormal = normalSteps.length > 0 ? normalSteps.reduce((min, s) => s.level < min.level ? s : min, normalSteps[0]) : null;
  const minBreach = breachSteps.length > 0 ? breachSteps.reduce((min, s) => s.level < min.level ? s : min, breachSteps[0]) : null;

  const formatDate = (time: number) => {
    const d = new Date(time);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const strategySummary = React.useMemo(() => {
    if (!allData) return null;

    const getTF = (tf: string) => (allData.destiny[tf] || allData.battlefield[tf] || allData.tactical[tf]);

    // Gather states for short, medium, long
    const tactical = getTF('1h') || getTF('30m') || getTF('15m');
    const battlefield = getTF('1d') || getTF('4h');
    const destiny = getTF('1w') || getTF('1M');

    let shortDesc = "短線盤整中";
    if (tactical) {
      const cc = tactical.current.cc;
      if (cc < 30) shortDesc = "短線有新動力在推";
      else if (cc > 80) shortDesc = "短線動能竭盡衝刺中";
      else if (cc < 55 && cc > 45) shortDesc = "短線情緒回歸支點";
      else shortDesc = "短線動能穩步位移";
    }

    let mediumDesc = "中線趨勢平穩";
    if (battlefield) {
      const cc = battlefield.current.cc;
      const type = battlefield.current.type;
      const is1D = !!allData.battlefield['1d'];
      const tfLabel = is1D ? "(1D) " : "";
      
      if (cc > 80) mediumDesc = `唯獨中線 ${tfLabel}跑太快了會累`;
      else if (type === 'Breach') mediumDesc = `中線 ${tfLabel}結構性修復中`;
      else if (cc < 40) mediumDesc = `中線 ${tfLabel}動力蓄勢待發`;
      else mediumDesc = `中線 ${tfLabel}結構穩健`;
    }

    let longDesc = "長線重心穩定";
    if (destiny) {
      const cc = destiny.current.cc;
      const level = Math.abs(destiny.current.level);
      if (level <= 5 && cc < 40) longDesc = "長線有護城河在守";
      else if (cc < 20) longDesc = "長線價值凹陷(深度折價)";
      else if (cc > 85) longDesc = "長線警覺超載位";
      else longDesc = "長線結構持續向上";
    }

    return `「${shortDesc}，${longDesc}，${mediumDesc}。」`;
  }, [allData]);

  const tiers = [
    { label: 'S', name: 'SURGE MAX', step: maxSurge, subLabel: 'HISTORICAL OVERFLOW' },
    { label: 'N100', name: 'NORMAL MAX', step: maxNormal, subLabel: 'CEILING' },
    { label: 'NOW', name: 'CURRENT LADDER', step: current, isCurrent: true, subLabel: `ACTIVE ${current.type.toUpperCase()} MODE` },
    { label: 'N0', name: 'NORMAL MIN', step: minNormal, subLabel: 'FLOOR' },
    { label: 'B', name: 'BREACH MIN', step: minBreach, subLabel: 'HISTORICAL DRAIN' },
  ];

  return (
    <div className="bg-[#050505] border border-white/5 rounded-sm overflow-hidden flex flex-col h-full font-mono">
      {/* Header with Multi-TF Overview */}
      <div className="p-4 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-cyan-500/20 rounded-sm flex items-center justify-center border border-cyan-500/30 shadow-[0_0_10px_rgba(34,211,238,0.2)]">
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <div className="text-[10px] text-cyan-300/50 uppercase tracking-widest leading-none mb-1">物理梯級定位器</div>
            <div className="flex items-center gap-1">
              <div className="text-xs font-black text-white uppercase italic tracking-tighter">{timeframe} LADDER POSITION</div>
              {isMovingUp ? (
                <ArrowUp className="w-3 h-3 text-green-400" />
              ) : (
                <ArrowDown className="w-3 h-3 text-red-400" />
              )}
            </div>
          </div>
        </div>
        
        {allData && (
          <div className="flex flex-col gap-1.5 items-end pr-1">
            {[
              { title: '宿命', keys: ['1M', '1w'] },
              { title: '戰場', keys: ['1d', '4h', '1h'] },
              { title: '揮刀', keys: ['30m', '15m', '5m'] }
            ].map(group => (
              <div key={group.title} className="flex items-center gap-1.5">
                <span className="text-[8px] font-bold text-white/30 tracking-tight">{group.title}</span>
                <div className="flex items-center gap-1">
                  {group.keys.map(tf => {
                    const tfData = (allData.destiny as any)[tf] || (allData.battlefield as any)[tf] || (allData.tactical as any)[tf];
                    const tfLabel = tf.toUpperCase();
                    const displayLabel = tf === '1M' ? 'MO' : tfLabel[0];
                    const active = tf === timeframe.toLowerCase() || (tf === '1d' && timeframe === '24H');
                    if (!tfData) return null;
                    return (
                      <div 
                         key={tf} 
                         className={cn(
                           "px-1.5 py-0.5 rounded-sm text-[8px] font-black border transition-all min-w-[32px] text-center",
                           active ? "border-cyan-500 text-cyan-400 bg-cyan-500/10 scale-105 shadow-[0_0_6px_rgba(34,211,238,0.2)]" : "border-white/5 text-cyan-400/20"
                         )}
                      >
                        {displayLabel}:{tfData.current.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main 5-Tier Layout */}
      <div className="flex-1 flex flex-col p-2 gap-1 overflow-y-auto overflow-x-hidden">
        {tiers.map((tier) => {
          const isNow = tier.isCurrent;
          const displayStep = tier.step;
          
          let statusColor = "text-white";
          let showBlink = false;
          
          if (isNow && displayStep?.statusType) {
            if (displayStep.statusType === 'stability') {
              statusColor = "text-white";
            } else if (displayStep.statusType === 'danger') {
              statusColor = "text-[#FF5F1F]"; // Fluorescent Orange
              showBlink = true;
            } else if (displayStep.statusType === 'opportunity') {
              statusColor = "text-cyan-400"; // Cyan
            }
          }

          return (
            <div 
              key={tier.label}
              className={cn(
                "flex-1 min-h-[65px] rounded-sm border transition-all duration-700 flex items-center px-4 relative overflow-hidden",
                isNow 
                  ? "bg-white/[0.03] border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.05)]" 
                  : "bg-white/[0.01] border-white/5 opacity-60"
              )}
            >
              {/* Background scanline for active slot */}
              {isNow && (
                <motion.div 
                  animate={{ opacity: [0.1, 0.3, 0.1] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none"
                />
              )}

              {/* Tag Section */}
              <div className="w-16 flex flex-col items-center border-r border-white/5 mr-4 py-2">
                <div className={cn(
                  "text-[11px] font-black italic tracking-tighter",
                  isNow ? "text-white" : "text-white/40"
                )}>
                  <div className="flex items-center gap-0.5">
                    {tier.label}
                    {isNow && (isMovingUp ? (
                      <ArrowUp className="w-2.5 h-2.5 text-green-400" />
                    ) : (
                      <ArrowDown className="w-2.5 h-2.5 text-red-400" />
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Data Section */}
              <div className="flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between mb-1">
                  <div className={cn(
                    "text-[9px] leading-none uppercase tracking-[0.2em] font-bold",
                    isNow ? "text-white/60" : "text-white/20"
                  )}>
                    {tier.name}
                  </div>
                  {isNow && displayStep?.statusLabel && (
                    <motion.div 
                      animate={showBlink ? { opacity: [1, 0.4, 1] } : {}}
                      transition={{ duration: 0.8, repeat: Infinity }}
                      className={cn("text-[9px] font-black px-1.5 py-0.5 rounded-[2px] bg-white/5 border border-white/10", statusColor)}
                    >
                      {displayStep.statusLabel}
                    </motion.div>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-3">
                    <div className={cn(
                      "text-xl font-black italic tracking-tighter transition-all",
                      isNow ? statusColor : "text-white/40"
                    )}>
                      {displayStep ? displayStep.label : '---'}
                    </div>
                    <div className={cn(
                      "text-sm font-mono font-bold transition-all",
                      isNow ? "text-white" : "text-white/20"
                    )}>
                      {displayStep ? `$ ${displayStep.price.toLocaleString()}` : '$ ---'}
                    </div>
                  </div>

                  {/* NOW vs OLD Contrast */}
                  {isNow && displayStep?.oldPrice && (
                    <div className="flex items-center gap-3 pr-2">
                      <div className="h-[1px] w-12 bg-white/10" />
                      <div className="flex flex-col items-end">
                        <div className="text-[7px] text-white/30 uppercase tracking-tighter mb-0.5">OLD 同層對比</div>
                        <div className="text-[10px] font-mono font-bold text-white/50 tracking-tighter">
                          $ {displayStep.oldPrice.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Date / Status Section - Only for Historical */}
              {!isNow && (
                <div className="text-right border-l border-white/5 pl-4 ml-2">
                  <div className="text-[10px] font-black font-mono tracking-tighter text-white/20">
                    {displayStep ? formatDate(displayStep.time) : '--/--'}
                  </div>
                </div>
              )}

              {/* Active Indicator Bar */}
              {isNow && (
                <motion.div 
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="absolute right-0 top-0 bottom-0 w-1.5 bg-cyan-400 shadow-[0_0_15px_#22d3ee]"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Strategy Summary Section */}
      <AnimatePresence>
        {strategySummary && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-3 bg-cyan-400/[0.03] border-t border-white/5"
          >
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <div className="w-1.5 h-6 bg-cyan-500/40 rounded-full" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-widest mb-1.5 opacity-60 flex items-center gap-2">
                  <Activity className="w-3 h-3" />
                  物理梯級戰略總結
                </div>
                <div className="text-xs font-medium text-white/90 leading-relaxed font-sans italic">
                  {strategySummary}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <div className="p-3 bg-white/[0.02] border-t border-white/5 flex items-center justify-between text-[9px] text-cyan-400/30 uppercase tracking-widest font-bold">
        <div className="flex items-center gap-3">
          <Activity className="w-3 h-3 text-cyan-500/40" />
          <span>CC {current.cc.toFixed(1)}</span>
          <span className="opacity-20">/</span>
          <span className={cn(
            "transition-colors",
            current.cc > 0 && current.cc < 100 ? "text-cyan-400/60" : "text-yellow-500/80"
          )}>
            {current.cc > 0 && current.cc < 100 ? 'CC-DRIVEN' : 'PRICE-DRIVEN'} MODE
          </span>
        </div>
        <div className="flex items-center gap-2">
          <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" 
          />
          <span className="text-cyan-400/40">MAR-01 BASELINE ACTIVE</span>
        </div>
      </div>

      <style>{`
        .vertical-text {
          writing-mode: vertical-rl;
          transform: rotate(180deg);
        }
      `}</style>
    </div>
  );
};
