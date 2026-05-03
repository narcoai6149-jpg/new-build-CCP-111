import React from 'react';
import { motion } from 'motion/react';
import { Layers, AlertTriangle, X, TrendingUp, TrendingDown, Search, ShieldAlert, Zap, Info, Target, Percent, Activity, Clock, Sun, CloudRain, Wind, Tornado } from 'lucide-react';
import { cn } from '../lib/utils';
import { CCPStats } from '../services/marketService';

interface MoatLayer {
  label: string;
  price: number;
  probability: number;
  description: string;
  strategy: string;
}

interface MoatSystemProps {
  stats: Record<string, CCPStats | null>;
  lockedPivots: Record<string, number | null>;
  history: Record<string, CCPStats[]>;
  livePrice: number;
  sevenTypeAlarm: {
    active: boolean;
    isConfirmed: boolean;
    triggeredAt: number | null;
    alertTimeframe: string;
    lastAnchor?: number;
    neutralTouched?: boolean;
  };
  setSevenTypeAlarm: React.Dispatch<React.SetStateAction<any>>;
  setLockedPivots: React.Dispatch<React.SetStateAction<any>>;
  setSignalLog: React.Dispatch<React.SetStateAction<any>>;
  fetchLongHistory: (symbol: string, tf: string, limit: number) => Promise<any[]>;
  identifyHistoricalPivot: (history: any[]) => number | null;
  marketDiagnosis?: {
    downsideLayers?: MoatLayer[];
    upsideLayers?: MoatLayer[];
  };
  lastFetchTimestamps: Record<string, number | null>;
}

export const MoatSystem: React.FC<MoatSystemProps> = ({
  stats,
  lockedPivots,
  history,
  livePrice,
  sevenTypeAlarm,
  setSevenTypeAlarm,
  setLockedPivots,
  setSignalLog,
  fetchLongHistory,
  identifyHistoricalPivot,
  marketDiagnosis,
  lastFetchTimestamps
}) => {
  const [activeView, setActiveView] = React.useState<'1h' | '4h'>('4h');

  const renderMoatPanel = (tf: '1h' | '4h') => {
    const s = stats[tf];
    if (!s) return null;

    const pivotValue = lockedPivots[tf] || (s.rangeMin + s.rangeMax) / 2;
    const deviation = ((livePrice - pivotValue) / pivotValue) * 100;

    return (
      <div className={cn(
        "flex-1 p-6 space-y-6 border rounded-sm transition-all",
        activeView === tf ? "border-purple-500/50 bg-purple-500/5" : "border-white/5 bg-black/20"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <div className="text-[11px] font-mono text-purple-400/60 uppercase tracking-widest flex items-center gap-3">
              <span>{tf.toUpperCase()} {lockedPivots[tf] ? "情緒支點基準" : "結構重心基準"}</span>
            </div>
            <div className="text-base font-mono font-bold text-purple-400 tabular-nums tracking-tighter">
              ${pivotValue.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest">偏離 (Dev)</div>
            <div className={cn(
              "text-base font-mono font-bold tabular-nums",
              deviation >= 0 ? "text-green-400" : "text-red-400"
            )}>
              {deviation >= 0 ? '+' : ''}{deviation.toFixed(2)}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1 p-3 bg-purple-500/10 rounded-xs border border-purple-500/20">
            <span className="text-[10px] font-mono text-purple-300 font-bold uppercase tracking-tight">CC 50 樞軸</span>
            <span className="text-[9px] font-mono font-bold text-white/90">
              ${pivotValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex flex-col gap-1 p-3 bg-blue-500/10 rounded-xs border border-blue-500/20">
            <span className="text-[10px] font-mono text-blue-400 font-bold uppercase tracking-tight">CC 0 底線</span>
            <span className="text-[9px] font-mono font-bold text-white/90">
              ${s.rangeMin.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="space-y-4">
           <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-white/40 uppercase">當前 CC 狀態</span>
              <span className={cn("font-bold", s.cc > 50 ? "text-green-400" : "text-red-400")}>
                {s.cc.toFixed(1)} {s.cc > 50 ? 'Above' : 'Below'}
              </span>
           </div>
           <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
              <div 
                className={cn("h-full transition-all duration-500", s.cc > 50 ? "bg-green-500" : "bg-red-500")}
                style={{ width: `${s.cc}%` }}
              />
           </div>
        </div>
      </div>
    );
  };

  const getEnvironment = () => {
    const tf = sevenTypeAlarm.alertTimeframe || '4h';
    const s = stats[tf];
    const series = history[tf] || [];
    if (!s) return { label: '戰略晴天 (Clear Sky)', icon: Sun, color: 'text-sky-400', bg: 'bg-sky-400/10', desc: '安心買', border: 'border-sky-400/50', score: 0, activeRules: [] };

    let score = 0;
    const activeRules: { id: string; label: string; score: number; reason?: string }[] = [];

    // Define 3-day window in candle counts
    const threeDayCandles = tf === '4h' ? 18 : (tf === '1h' ? 72 : (tf === '15m' ? 288 : 18));
    const recentSeries = series.slice(-threeDayCandles);

    // A. 自適應動能 (ATR) - 3天穩定性邏輯
    // 過去3天內出現極端動能的頻率
    if (recentSeries.length > 0) {
      const extremeEvents = recentSeries.filter(h => Math.abs(h.velocity) > 4 || h.accel > 1.5).length;
      if (extremeEvents >= 3) {
        score += 1;
        activeRules.push({ 
          id: 'A', 
          label: '動能異常 (3-Day Volatility Storm)', 
          score: 1,
          reason: `3天內出現 ${extremeEvents} 次極端動能` 
        });
      }
    } else if (Math.abs(s.velocity) > 4 || s.accel > 1.5) {
      // Fallback to current if no series
      score += 1;
      activeRules.push({ 
        id: 'A', 
        label: '動能異常 (Adaptive Volatility Boost)', 
        score: 1,
        reason: `V: ${Math.abs(s.velocity).toFixed(1)} / A: ${s.accel.toFixed(1)}` 
      });
    }

    // B. 時間衰減 (Decay) - 3天穩定性邏輯
    if (sevenTypeAlarm.active && sevenTypeAlarm.triggeredAt) {
      const hoursSinceTrigger = (Date.now() - sevenTypeAlarm.triggeredAt) / (1000 * 60 * 60);
      if (hoursSinceTrigger > 72) {
        score += 2;
        activeRules.push({ 
          id: 'B', 
          label: '長期僵死 (Severe Structural Decay)', 
          score: 2,
          reason: `警報持續 > 3天 (${hoursSinceTrigger.toFixed(0)}h)` 
        });
      } else if (hoursSinceTrigger > 24) {
        score += 1;
        activeRules.push({ 
          id: 'B', 
          label: '警報滯後 (Extended Breach Duration)', 
          score: 1,
          reason: `已持續 ${hoursSinceTrigger.toFixed(1)}h` 
        });
      }
    }

    // C. 成交量鎖定 (Volume) - 3天穩定性邏輯
    const watershed = (lockedPivots[tf] || (s.rangeMin + s.rangeMax) / 2);
    const isBreaching = s.price < watershed;
    
    if (isBreaching) {
       // Check 3-day volume trend
       const negativeCandles = recentSeries.filter(h => h.price < (lockedPivots[tf] || watershed));
       const lowVolumeNegatives = negativeCandles.filter(h => h.volumeRatio < 1.0).length;
       const lowVolumeRatio = negativeCandles.length > 0 ? lowVolumeNegatives / negativeCandles.length : 0;

       if (lowVolumeRatio > 0.5) {
         score += 1;
         activeRules.push({ 
           id: 'C', 
           label: '量能枯竭 (3-Day Volume Atrophy)', 
           score: 1,
           reason: `3天內 ${Math.round(lowVolumeRatio * 100)}% 跌勢無量` 
         });
       } else if (s.volumeRatio < 1.2) {
         score += 1;
         activeRules.push({ 
           id: 'C', 
           label: '量能不足 (Volume Confirmation Leak)', 
           score: 1,
           reason: `量比: ${s.volumeRatio.toFixed(2)}x` 
         });
       }
    }

    // D. 3天觀測位 (Trend analysis) - 強制對齊幣安 0:00 UTC 日線基準
    const dailySeries = history['1d'] || [];
    const dailyPivot = lockedPivots['1d'];

    if (dailySeries.length >= 3 && dailyPivot) {
      const dToday = dailySeries[dailySeries.length - 1];
      const dYesterday = dailySeries[dailySeries.length - 2];
      const dBefore = dailySeries[dailySeries.length - 3];
      
      const isAboveBefore = dBefore.price > dailyPivot;
      const isAboveYesterday = dYesterday.price > dailyPivot;
      const isAboveToday = dToday.price > dailyPivot;

      // 1. 結構性坍塌：剛跌穿或持續在下方且走低
      if (isAboveYesterday && !isAboveToday) {
        score += 2;
        activeRules.push({ 
          id: 'D', 
          label: '趨勢坍塌 (Daily Pivot Breach)', 
          score: 2, 
          reason: `日線跌穿支點: $${dToday.price.toLocaleString()} < $${dailyPivot.toLocaleString()}` 
        });
      }
      // 2. 持續受壓：連續三天走低
      else if (dBefore.price > dYesterday.price && dYesterday.price > dToday.price) {
        score += 1;
        activeRules.push({ 
          id: 'D', 
          label: '價格走低 (Persistent Downtrend)', 
          score: 1, 
          reason: `收盤價連三降 (價格重心下移)` 
        });
      }
      // 3. 陷落區間：若整體都在支點下方
      else if (!isAboveToday && !isAboveYesterday) {
        score += 2;
        activeRules.push({ 
          id: 'D', 
          label: '陷落區間 (Sub-Pivot Zone)', 
          score: 2, 
          reason: `價格持續低於支點，結構未修復` 
        });
      }
    }

    // Override: Structural Breach Active?
    if (sevenTypeAlarm.active) {
      const breachScore = sevenTypeAlarm.alertTimeframe === '4h' ? 3 : 2;
      if (score < breachScore) {
          activeRules.push({ id: 'E', label: '結構性擊穿 (Structural Breach Active)', score: breachScore - score });
          score = breachScore;
      }
    }

    const baseEnv = { score, activeRules };

    if (score >= 3) {
      return { 
        ...baseEnv,
        label: '紅色風暴 (Red Storm)', 
        icon: Tornado, 
        color: 'text-red-500', 
        bg: 'bg-red-500/10',
        desc: '等待新支持確認 - 風險極高',
        border: 'border-red-500'
      };
    }
    
    if (score === 2) {
      return { 
        ...baseEnv,
        label: '黃色風暴 (Yellow Storm)', 
        icon: CloudRain, 
        color: 'text-yellow-500', 
        bg: 'bg-yellow-500/10',
        desc: '小注 + 10% 止蝕 - 結構性承壓',
        border: 'border-yellow-500/50'
      };
    }

    if (score === 1) {
      return { 
        ...baseEnv,
        label: '有雲小心 (Cloudy)', 
        icon: Wind, 
        color: 'text-orange-400', 
        bg: 'bg-orange-400/10',
        desc: '可買不要高追 - 存在干擾因子',
        border: 'border-orange-400/50'
      };
    }
    
    return { 
      ...baseEnv,
      label: '戰略晴天 (Clear Sky)', 
      icon: Sun, 
      color: 'text-sky-400', 
      bg: 'bg-sky-400/10',
      desc: '安心買 - 所有結構指標健康',
      border: 'border-sky-400/50'
    };
  };

  const env = getEnvironment();

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 mt-6"
    >
      {/* Strategic Weather Station */}
      <div className={cn("p-4 rounded-sm border flex items-center gap-4 transition-all duration-500", env.bg, env.border)}>
        <div className={cn("p-2 rounded-full bg-black/40", env.color)}>
          <env.icon className="w-6 h-6 animate-pulse" />
        </div>
        <div className="flex-1">
          <div className={cn("text-xs font-mono font-bold uppercase tracking-widest flex items-center gap-2", env.color)}>
            <span>{env.label}</span>
            <span className="px-1.5 py-0.5 bg-black/40 rounded-full text-[10px] ring-1 ring-white/10 shadow-[0_0_10px_rgba(255,255,255,0.1)]">{env.score} 分</span>
          </div>
          <div className="text-[10px] font-mono text-white/60 leading-tight mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
            <span>{env.desc}</span>
            {env.activeRules.map(r => (
              <span key={r.id} className="text-[9px] text-white/50 italic flex items-center gap-1 bg-white/5 px-1 rounded-xs border border-white/10">
                <ShieldAlert className="w-2.5 h-2.5 text-red-400" />
                {r.label} <span className="text-white/30">[{r.reason}]</span>
              </span>
            ))}
          </div>
        </div>
        <div className="hidden md:flex flex-col items-end gap-1">
          <div className="text-[8px] font-mono text-white/30 uppercase">對齊強度</div>
          <div className="flex gap-0.5">
             {[1,2,3,4,5].map(i => (
               <div key={i} className={cn("w-3 h-1 rounded-full", i <= (5 - env.score) ? env.bg.replace('/10', '/80') : 'bg-white/5')} />
             ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-purple-400" />
          <h2 className="font-mono text-sm uppercase tracking-widest text-purple-400 font-bold">防城河系統 (Structural Moat System)</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/30 rounded-sm">
            <span className="text-[10px] font-mono text-purple-400 uppercase">戰略基準:</span>
            <span className="text-[10px] font-mono text-white font-bold uppercase">{sevenTypeAlarm.alertTimeframe}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1H Moat (Left) */}
        <div className={cn(
          "transition-all duration-500",
          sevenTypeAlarm.alertTimeframe === '1h' ? "ring-2 ring-purple-500 ring-offset-4 ring-offset-[#0A0A0A]" : "opacity-60"
        )}>
          {renderMoatPanel('1h')}
          <button 
            onClick={() => setSevenTypeAlarm((prev: any) => ({ ...prev, alertTimeframe: '1h', active: false }))}
            className={cn(
              "w-full mt-2 py-1.5 text-[9px] font-mono uppercase tracking-widest border transition-all rounded-sm",
              sevenTypeAlarm.alertTimeframe === '1h' 
                ? "bg-purple-500 border-purple-400 text-white font-bold" 
                : "border-white/10 text-white/40 hover:text-white"
            )}
          >
            {sevenTypeAlarm.alertTimeframe === '1h' ? "目前基準 (Active Anchor)" : "設為 1H 基準"}
          </button>
        </div>

        {/* 4H Moat (Right) */}
        <div className={cn(
          "transition-all duration-500",
          sevenTypeAlarm.alertTimeframe === '4h' ? "ring-2 ring-purple-500 ring-offset-4 ring-offset-[#0A0A0A]" : "opacity-60"
        )}>
          {renderMoatPanel('4h')}
          <button 
            onClick={() => setSevenTypeAlarm((prev: any) => ({ ...prev, alertTimeframe: '4h', active: false }))}
            className={cn(
              "w-full mt-2 py-1.5 text-[9px] font-mono uppercase tracking-widest border transition-all rounded-sm",
              sevenTypeAlarm.alertTimeframe === '4h' 
                ? "bg-purple-500 border-purple-400 text-white font-bold" 
                : "border-white/10 text-white/40 hover:text-white"
            )}
          >
            {sevenTypeAlarm.alertTimeframe === '4h' ? "目前基準 (Active Anchor)" : "設為 4H 基準"}
          </button>
        </div>
      </div>

      {/* Reactive Logic Banner */}
      {sevenTypeAlarm.active && (
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-red-500/20 border-2 border-red-500 p-4 rounded-sm flex items-start gap-4 animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.2)]"
        >
          <ShieldAlert className="w-8 h-8 text-red-500 shrink-0" />
          <div className="space-y-1">
            <h3 className="text-sm font-mono font-bold text-red-500 uppercase tracking-widest">結構性坍塌預警 (Structural Breach)</h3>
            <p className="text-base font-mono font-bold text-white leading-tight">
              基準時段 <span className="underline">{sevenTypeAlarm.alertTimeframe.toUpperCase()}</span> 防城河已被放量擊穿！
            </p>
            <div className="text-[10px] font-mono text-red-400 mt-1 uppercase">
              戰略行動：[{sevenTypeAlarm.alertTimeframe === '4h' ? "強制止損 / 全面撤退" : "多單離場 / 觀察 4H 支撐"}]
            </div>

            {/* Reconstruction Status Indicators */}
            <div className="flex items-center gap-3 mt-4 pt-3 border-t border-red-500/30">
              <div className="flex items-center gap-1.5">
                <div className={cn(
                  "w-2 h-2 rounded-full shadow-[0_0_8px]",
                  livePrice >= (sevenTypeAlarm.lastAnchor || 0) ? "bg-green-500 shadow-green-500/50" : "bg-white/10"
                )} />
                <span className="text-[9px] font-mono text-white/40 uppercase">結構收復</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className={cn(
                  "w-2 h-2 rounded-full shadow-[0_0_8px]",
                  sevenTypeAlarm.neutralTouched ? "bg-green-500 shadow-green-500/50" : "bg-white/10"
                )} />
                <span className="text-[9px] font-mono text-white/40 uppercase">情緒重組</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className={cn(
                  "w-2 h-2 rounded-full shadow-[0_0_8px]",
                  (Math.abs(livePrice - (sevenTypeAlarm.lastAnchor || 0)) / (sevenTypeAlarm.lastAnchor || 1)) < 0.025 ? "bg-green-500 shadow-green-500/50" : "bg-white/10"
                )} />
                <span className="text-[9px] font-mono text-white/40 uppercase">引力對齊</span>
              </div>
            </div>

            <div className="flex items-center gap-4 mt-4">
               <button 
                  onClick={() => setSevenTypeAlarm((prev: any) => ({ ...prev, active: false, triggeredAt: null, isConfirmed: false }))}
                  className="px-3 py-1 bg-red-500 text-white text-[10px] font-mono font-bold uppercase hover:bg-red-600 transition-colors rounded-sm"
               >
                  手動解除警告 (僅限環境風險評分降低後)
               </button>
               <span className="text-[8px] font-mono text-red-500/70 italic uppercase">※ 目前環境風險評分: {env.score} 分</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Strategic Manual / Usage Notes */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-white/5 pt-6">
        <div className={cn(
          "p-3 rounded-sm space-y-2 relative overflow-hidden group border transition-all duration-300",
          env.activeRules.some(r => r.id === 'A') 
            ? "bg-purple-500/10 border-purple-500/40 shadow-[inset_0_0_20px_rgba(168,85,247,0.1)]" 
            : "bg-white/2 border-transparent hover:border-purple-500/30"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-purple-400">
              <Info className="w-3 h-3" />
              <span className="text-[10px] font-mono font-bold uppercase">A. 自適應動能 (ATR)</span>
            </div>
            <span className="text-[10px] font-mono text-purple-400/60">+1</span>
          </div>
          <p className="text-[9px] font-mono text-white/50 leading-relaxed">
            系統追蹤過去 3 天動能。若極端波幅事件（V/A 突破）頻率過高（&gt;=3次），代表環境進入不穩定期，增加風險評分。
          </p>
          {env.activeRules.some(r => r.id === 'A') && (
            <div className="text-[8px] font-mono text-purple-400/80 uppercase mt-1 animate-pulse">
              [TRIGGERED: {env.activeRules.find(r => r.id === 'A')?.reason}]
            </div>
          )}
        </div>

        <div className={cn(
          "p-3 rounded-sm space-y-2 relative overflow-hidden group border transition-all duration-300",
          env.activeRules.some(r => r.id === 'B') 
            ? "bg-blue-500/10 border-blue-500/40 shadow-[inset_0_0_20px_rgba(59,130,246,0.1)]" 
            : "bg-white/2 border-transparent hover:border-blue-500/30"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-400">
              <Clock className="w-3 h-3" />
              <span className="text-[10px] font-mono font-bold uppercase">B. 時間衰減 (Decay)</span>
            </div>
            <span className="text-[10px] font-mono text-blue-400/60">+1/+2</span>
          </div>
          <p className="text-[9px] font-mono text-white/50 leading-relaxed">
            觀測結構僵局。警報持續 &gt; 24h 為基本衰減 (+1)；若警報跨越 3 天仍未解除 (&gt; 72h)，則視為結構性惡化 (+2)。
          </p>
          {env.activeRules.some(r => r.id === 'B') && (
            <div className="text-[8px] font-mono text-blue-400/80 uppercase mt-1 animate-pulse">
              [TRIGGERED: {env.activeRules.find(r => r.id === 'B')?.reason}]
            </div>
          )}
        </div>

        <div className={cn(
          "p-3 rounded-sm space-y-2 relative overflow-hidden group border transition-all duration-300",
          env.activeRules.some(r => r.id === 'C') 
            ? "bg-red-500/10 border-red-500/40 shadow-[inset_0_0_20px_rgba(239,68,68,0.1)]" 
            : "bg-white/2 border-transparent hover:border-red-500/30"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-red-400">
              <Target className="w-3 h-3" />
              <span className="text-[10px] font-mono font-bold uppercase">C. 成交量鎖定 (Volume)</span>
            </div>
            <span className="text-[10px] font-mono text-red-400/60">+1</span>
          </div>
          <p className="text-[9px] font-mono text-white/50 leading-relaxed">
            分析 3 天成交規律。若近期跌勢中超過 50% 是無量空跌（縮量砸盤），代表市場承接力枯竭，鎖定潛在風險。
          </p>
          {env.activeRules.some(r => r.id === 'C') && (
            <div className="text-[8px] font-mono text-red-400/80 uppercase mt-1 animate-pulse">
              [TRIGGERED: {env.activeRules.find(r => r.id === 'C')?.reason}]
            </div>
          )}
        </div>

        <div className={cn(
          "p-3 rounded-sm space-y-2 relative overflow-hidden group border transition-all duration-300",
          env.activeRules.some(r => r.id === 'D') 
            ? "bg-green-500/10 border-green-500/40 shadow-[inset_0_0_20px_rgba(34,197,94,0.1)]" 
            : "bg-white/2 border-transparent hover:border-green-500/30"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-400">
              <Activity className="w-3 h-3" />
              <span className="text-[10px] font-mono font-bold uppercase">D. 3天觀察位 (Trend)</span>
            </div>
            <span className="text-[10px] font-mono text-green-400/60">+1/+2</span>
          </div>
          <p className="text-[9px] font-mono text-white/50 leading-relaxed">
            強制對齊幣安每日 0:00 UTC 結算位。對比日線收盤價與「情緒支點」的關係，若價格跌穿支點或出現受壓反彈，則鎖定結構性趨勢分數。
          </p>
          {env.activeRules.some(r => r.id === 'D') && (
            <div className="text-[8px] font-mono text-green-400/80 uppercase mt-1 animate-pulse">
              [TRIGGERED: {env.activeRules.find(r => r.id === 'D')?.reason}]
            </div>
          )}
        </div>
      </div>

      {/* Synthesis Summary */}
      <div className="p-4 bg-purple-500/5 border border-purple-500/20 rounded-sm">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-purple-400 shrink-0 mt-1" />
          <div className="space-y-1">
            <div className="text-[10px] font-mono font-bold text-purple-400 uppercase tracking-widest">對齊判斷 (Alignment Intelligence)</div>
            <p className="text-xs font-mono text-white/80 leading-relaxed italic">
              {(() => {
                const s1 = stats['1h']?.cc || 0;
                const s4 = stats['4h']?.cc || 0;
                if (s1 > 50 && s4 > 50) return "【全週期看漲】短線與中波結構同步穩健。目前黃金位具備強力支撐。";
                if (s4 > 50 && s1 < 50) return "【結構性回測】大級別支撐未破，但短線正在測試物理支點。這是理想的佈局區。";
                if (s4 < 50 && s1 > 50) return "【死貓反彈】大級別結構已塌，短線拉升僅為假象。建議：[減倉]";
                if (s1 < 50 && s4 < 50) return "【結構崩潰】所有週期防線均已失守。市場進入大跌週期。";
                return "【結構重組中】方向暫不明確。";
              })()}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
