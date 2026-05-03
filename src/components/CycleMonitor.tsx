import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Activity, Clock, Zap, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface KlineData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface CCPResult {
  cc: number;
  cp: number;
  slope: number;
  isExtreme: boolean;
  isPivot: boolean;
  time: number;
}

interface CycleMonitorProps {
  history: KlineData[];
  currentPrice: number;
  isExhaustedBounce?: boolean;
}

/**
 * CCP 核心運算函數
 */
export const calculateCCP = (prices: number[], window: number = 20) => {
  if (prices.length < window) return null;
  const currentPrice = prices[prices.length - 1];
  const slice = prices.slice(-window);
  
  const min = Math.min(...slice);
  const max = Math.max(...slice);
  const range = max - min || 1;

  const cc = ((currentPrice - min) / range) * 100;

  const prevSlice = prices.slice(-(window + 1), -1);
  const prevMin = Math.min(...prevSlice);
  const prevMax = Math.max(...prevSlice);
  const prevCC = ((prices[prices.length - 2] - prevMin) / (prevMax - prevMin || 1)) * 100;
  const slope = cc - prevCC;

  return {
    cc,
    cp: cc - 50,
    slope,
    isExtreme: cc > 95 || cc < 5,
    isPivot: cc > 45 && cc < 55
  };
};

export const CycleMonitor: React.FC<CycleMonitorProps> = ({ history, currentPrice, isExhaustedBounce }) => {
  const stats = useMemo(() => {
    if (history.length < 20) return null;

    const prices = history.map(h => h.close);
    const results: CCPResult[] = [];

    // Calculate historical CCP sequence
    for (let i = 20; i <= prices.length; i++) {
        const slice = prices.slice(0, i);
        const res = calculateCCP(slice);
        if (res) {
            results.push({ ...res, time: history[i-1].time });
        }
    }

    // Current State
    const current = results[results.length - 1];

    // Cycle Analysis Logic:
    // "From first 'Pressure' light to peak/reversal point"
    // Pressure light = Idx > 20 (CC > 70) or Idx < -20 (CC < 30)
    
    const topReversalDurations: number[] = [];
    const bottomReversalDurations: number[] = [];
    let currentCycleData: { type: 'top' | 'bottom', startTime: number, currentDuration: number } | null = null;

    let activeCycle: { type: 'top' | 'bottom', startTime: number, peakIdx: number, peakTime: number } | null = null;

    for (let i = 1; i < results.length; i++) {
        const prev = results[i-1];
        const now = results[i];

        // Detect crossing 0 (Pivot)
        const crossedUp = prev.cp <= 0 && now.cp > 0;
        const crossedDown = prev.cp >= 0 && now.cp < 0;

        // Peak Reversal Logic (Idx > 0 zone)
        if (now.cp > 0) {
            if (now.cp > 20 && (!activeCycle || activeCycle.type !== 'top')) {
                // First "Pressure" light in Top zone
                activeCycle = { type: 'top', startTime: now.time, peakIdx: now.cp, peakTime: now.time };
            } else if (activeCycle?.type === 'top') {
                if (now.cp > activeCycle.peakIdx) {
                    activeCycle.peakIdx = now.cp;
                    activeCycle.peakTime = now.time;
                }
            }
        }

        // Bottom Reversal Logic (Idx < 0 zone)
        if (now.cp < 0) {
            if (now.cp < -20 && (!activeCycle || activeCycle.type !== 'bottom')) {
                // First "Pressure" light in Bottom zone
                activeCycle = { type: 'bottom', startTime: now.time, peakIdx: now.cp, peakTime: now.time };
            } else if (activeCycle?.type === 'bottom') {
                if (now.cp < activeCycle.peakIdx) {
                    activeCycle.peakIdx = now.cp;
                    activeCycle.peakTime = now.time;
                }
            }
        }

        // Cycle Conclusion (Cross back to 0)
        if ((crossedDown && activeCycle?.type === 'top') || (crossedUp && activeCycle?.type === 'bottom')) {
            const duration = (activeCycle.peakTime - activeCycle.startTime) / (1000 * 60 * 60); // Hours
            if (activeCycle.type === 'top') topReversalDurations.push(duration);
            else bottomReversalDurations.push(duration);
            activeCycle = null;
        }

        // Track live cycle for UI
        if (i === results.length - 1 && activeCycle) {
            currentCycleData = {
                type: activeCycle.type,
                startTime: activeCycle.startTime,
                currentDuration: (now.time - activeCycle.startTime) / (1000 * 60 * 60)
            };
        }
    }

    const avgTop = topReversalDurations.length > 0 
        ? topReversalDurations.reduce((a, b) => a + b, 0) / topReversalDurations.length 
        : 72; // Default to 72 if no data
    const avgBottom = bottomReversalDurations.length > 0 
        ? bottomReversalDurations.reduce((a, b) => a + b, 0) / bottomReversalDurations.length 
        : 72;

    return {
        current,
        avgTop,
        avgBottom,
        topCount: topReversalDurations.length,
        bottomCount: bottomReversalDurations.length,
        currentCycle: currentCycleData
    };
  }, [history]);

  if (!stats || !stats.current) return null;

  const { current, avgTop, avgBottom, topCount, bottomCount, currentCycle } = stats;

  const cycleProgress = useMemo(() => {
    if (!currentCycle) return 0;
    const avg = currentCycle.type === 'top' ? avgTop : avgBottom;
    return Math.min(100, (currentCycle.currentDuration / avg) * 100);
  }, [currentCycle, avgTop, avgBottom]);

  const archmageAdvice = useMemo(() => {
    if (!currentCycle) return "時空輪轉中，尚未進入顯著情緒周期。";
    const avg = currentCycle.type === 'top' ? avgTop : avgBottom;
    const remaining = avg - currentCycle.currentDuration;
    const isCritical = currentCycle.currentDuration > avg * 0.8 && Math.abs(current.cp) > 40;

    if ((currentCycle?.currentDuration ?? 0) > avg) {
        const d = ((currentCycle?.currentDuration ?? 0) / 24).toFixed(1);
        const a = (avg / 24).toFixed(1);
        const unitCurrent = (currentCycle?.currentDuration ?? 0) > 24 ? `${d}d` : `${(currentCycle?.currentDuration ?? 0).toFixed(1)}h`;
        const unitAvg = avg > 24 ? `${a}d` : `${avg.toFixed(1)}h`;
        return `時空透支 (Blow Through)！當前周期 (${unitCurrent}) 已超越平均 (${unitAvg})。結構可能發生變異，正尋找新的引力中心。`;
    }
    
    if (isCritical) {
        const d = ((currentCycle?.currentDuration ?? 0) / 24).toFixed(1);
        const a = (avg / 24).toFixed(1);
        const unitCurrent = (currentCycle?.currentDuration ?? 0) > 24 ? `${d}d` : `${(currentCycle?.currentDuration ?? 0).toFixed(1)}h`;
        const unitAvg = avg > 24 ? `${a}d` : `${avg.toFixed(1)}h`;
        return `顯現！周期已持續 ${unitCurrent} (平均 ${unitAvg})，且情緒極化 (Idx ${current.cp.toFixed(0)})。大回調或穿膜突破機率進入「爆發邊緣」。`;
    }

    const unitRem = remaining > 24 ? `${(remaining / 24).toFixed(1)} 天` : `${Math.max(0, remaining).toFixed(1)} 小時`;
    
    if (isExhaustedBounce) {
      return `【物理預警】：發現「弱能反彈」。情緒在 30-40 區域徘徊過久，回歸中性引力的能量可能已枯竭。需提早標定撤退點。`;
    }

    return `周期演進中。預計離情緒回歸 (Idx 0) 還有約 ${unitRem} 時空容量。`;
  }, [currentCycle, avgTop, avgBottom, current, isExhaustedBounce]);

  return (
    <div className="bg-[#0b0c10] border border-white/5 rounded-sm overflow-hidden font-mono shadow-2xl">
      {/* Header - Archmage Jurisdiction */}
      <div className="p-4 flex items-center justify-between border-b border-white/5 bg-gradient-to-r from-purple-950/20 to-transparent">
        <div className="flex items-center gap-3">
          <div className="p-1 px-2 border border-purple-500/50 rounded-sm bg-purple-500/10">
            <span className="text-[7px] text-purple-400 font-bold tracking-widest block leading-none">大法師</span>
          </div>
          <h2 className="text-xs font-bold text-white tracking-[0.2em] uppercase">逆轉權杖 (Great Cycle Monitor)</h2>
        </div>
        <div className="text-[9px] text-white/30 tracking-widest uppercase">
          Historical 200D Space-Time Analysis
        </div>
      </div>

      {/* Archmage Voice (大法師法旨) */}
      <div className="px-4 py-3 bg-purple-500/5 border-b border-purple-500/10 flex items-start gap-3">
        <div className="w-1 h-auto self-stretch bg-purple-500/30 rounded-full" />
        <div className="flex-1">
          <div className="text-[8px] text-purple-400/60 uppercase font-bold mb-1 tracking-wider">Archmage Projection (時空預視)</div>
          <p className="text-[10px] text-purple-200/90 leading-relaxed italic">
            「{archmageAdvice}」
          </p>
        </div>
      </div>

      {/* Main Gauge Area */}
      <div className="relative h-[240px] p-4 flex gap-6">
        {/* Left: Indicator Ring (Vertical Gauge) */}
        <div className="flex flex-col justify-between w-12 h-full relative">
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-white/10" />
            
            {/* Range markers */}
            {[100, 75, 50, 25, 0].map(val => (
                <div key={val} className="absolute left-1/2 -translate-x-1/2 flex items-center w-6" style={{ bottom: `${val}%` }}>
                    <div className="w-2 h-[1px] bg-white/20" />
                    <span className="text-[6px] text-white/20 ml-1">{val - 50}</span>
                </div>
            ))}

            {/* The IDX Indicator */}
            <motion.div 
              className={cn(
                "absolute left-1/2 -translate-x-1/2 w-10 h-10 rounded-full border-2 bg-[#0b0c10] flex flex-col items-center justify-center z-10 shadow-lg transition-transform hover:scale-110 cursor-help",
                current.cp > 20 ? "border-orange-500 shadow-orange-500/20" : current.cp < -20 ? "border-blue-500 shadow-blue-500/20" : "border-white/20 shadow-white/5"
              )}
              initial={{ bottom: '50%' }}
              animate={{ bottom: `${(current.cp + 50)}%` }}
              transition={{ type: 'spring', stiffness: 50, damping: 10 }}
            >
              <span className="text-[7px] text-white/40 uppercase font-black">Idx</span>
              <span className="text-xs font-black text-white leading-none">{current.cp.toFixed(0)}</span>
            </motion.div>
        </div>

        {/* Right: Zones list */}
        <div className="flex-1 flex flex-col gap-1 py-1">
          {/* Zone Blocks */}
          <div className={cn(
            "flex-1 flex items-center justify-between px-3 rounded-sm text-[9px] font-bold tracking-wider transition-all border",
            current.cc > 95 ? "bg-orange-950/40 text-orange-400 border-orange-500/50 shadow-[0_0_15px_rgba(234,88,12,0.1)]" : "bg-white/[0.02] text-white/20 border-transparent"
          )}>
            <span>SUPER HIGH [MAX PRESSURE]</span>
            <span>&gt;95.0</span>
          </div>
          
          <div className={cn(
            "flex-1 flex items-center justify-between px-3 rounded-sm text-[9px] font-bold tracking-wider transition-all border",
            current.cc > 75 && current.cc <= 95 ? "bg-orange-900/10 text-orange-400/80 border-orange-500/20" : "bg-white/[0.02] text-white/10 border-transparent"
          )}>
            <span>HIGH RISK ZONE</span>
            <span>IDX +25~+45</span>
          </div>
          
          <div className={cn(
            "flex-1 flex items-center justify-between px-3 rounded-sm text-[9px] font-bold tracking-wider transition-all border",
            current.cc > 25 && current.cc <= 75 ? "bg-white/5 text-white/50 border-white/10" : "bg-white/[0.02] text-white/10 border-transparent"
          )}>
            <span>STABLE BUFFER (EQUILIBRIUM)</span>
            <span>IDX 0 ± 25</span>
          </div>
          
          <div className={cn(
            "flex-1 flex items-center justify-between px-3 rounded-sm text-[9px] font-bold tracking-wider transition-all border",
            current.cc > 5 && current.cc <= 25 ? "bg-blue-900/10 text-blue-400/80 border-blue-500/20" : "bg-white/[0.02] text-white/10 border-transparent"
          )}>
            <span>FOCUS ZONE [LOW RISK]</span>
            <span>IDX -25~-45</span>
          </div>
          
          <div className={cn(
            "flex-1 flex items-center justify-between px-3 rounded-sm text-[9px] font-bold tracking-wider transition-all border",
            current.cc <= 5 ? "bg-blue-950/40 text-blue-400 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.1)]" : "bg-white/[0.02] text-white/20 border-transparent"
          )}>
            <span>SUPER FOCUS [ULTIMATE MOAT]</span>
            <span>&lt;5.0</span>
          </div>
        </div>
      </div>

      {/* NEW: Cycle Duration Meter (Thermometer) */}
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
                <Clock className="w-3 h-3 text-purple-400" />
                <span className="text-[10px] font-bold text-white/60 tracking-wider">周期容量進度 (Cycle Progress)</span>
            </div>
            {currentCycle && (
                <div className="text-[10px] text-white font-mono">
                    <span className="text-purple-400">
                        {currentCycle.currentDuration > 24 
                          ? `${(currentCycle.currentDuration / 24).toFixed(1)}d` 
                          : `${currentCycle.currentDuration.toFixed(1)}h`}
                    </span>
                    <span className="text-white/20 mx-1">/</span>
                    <span className="text-white/40">
                        {(currentCycle.type === 'top' ? avgTop : avgBottom) > 24
                          ? `${((currentCycle.type === 'top' ? avgTop : avgBottom) / 24).toFixed(1)}d`
                          : `${(currentCycle.type === 'top' ? avgTop : avgBottom).toFixed(1)}h`}
                    </span>
                </div>
            )}
        </div>
        <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
            <motion.div 
              className={cn(
                "h-full transition-all duration-1000",
                currentCycle?.currentDuration ? (
                    currentCycle.currentDuration > (currentCycle.type === 'top' ? avgTop : avgBottom)
                    ? "bg-red-500" 
                    : cycleProgress > 80 ? "bg-orange-500" : "bg-purple-500"
                ) : "bg-white/10"
              )}
              initial={{ width: 0 }}
              animate={{ width: `${cycleProgress}%` }}
            />
            {/* Anchor lines */}
            <div className="absolute top-0 bottom-0 left-[80%] w-[1px] bg-white/20 border-l border-dashed" />
            <div className="absolute top-0 left-[80.5%] text-[6px] text-white/20 uppercase">Warn</div>
        </div>
        {!currentCycle && (
            <div className="text-[8px] text-white/20 mt-1 uppercase text-center tracking-widest">周期離散中，未標定錨點</div>
        )}
      </div>

      {/* Historical Efficiency */}
      <div className="grid grid-cols-2 gap-[1px] bg-white/5 p-[1px]">
        <div className="bg-[#0b0c10] p-4 flex flex-col gap-1">
            <div className="flex items-center gap-2 text-orange-400/60">
                <ArrowUp className="w-2.5 h-2.5" />
                <span className="text-[8px] uppercase tracking-wider">Avg Top-Pivot Duration</span>
            </div>
            <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold text-orange-500">
                    {avgTop > 24 ? (avgTop / 24).toFixed(1) : avgTop.toFixed(1)}
                </span>
                <span className="text-[8px] text-white/30 uppercase font-black">{avgTop > 24 ? 'Days' : 'H'}</span>
            </div>
        </div>

        <div className="bg-[#0b0c10] p-4 flex flex-col gap-1 text-right">
            <div className="flex items-center gap-2 text-blue-400/60 justify-end">
                <span className="text-[8px] uppercase tracking-wider">Avg Bottom-Pivot Duration</span>
                <ArrowDown className="w-2.5 h-2.5" />
            </div>
            <div className="flex items-baseline gap-2 justify-end">
                <span className="text-xl font-bold text-blue-500">
                    {avgBottom > 24 ? (avgBottom / 24).toFixed(1) : avgBottom.toFixed(1)}
                </span>
                <span className="text-[8px] text-white/30 uppercase font-black">{avgBottom > 24 ? 'Days' : 'H'}</span>
            </div>
        </div>
      </div>

      {/* Legend / Tip */}
      <div className="px-4 py-2 bg-white/[0.01] border-t border-white/5 opacity-50">
        <p className="text-[8px] text-white/40 leading-relaxed">
          * 0 為時空錨點。Idx 持續偏離超過 {avgTop.toFixed(0)}h 且未回歸觸及 0 時，視為「時空穿透 (Blow Through)」，舊的支點策略失效。
        </p>
      </div>
    </div>
  );
};
