import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Zap, ShieldAlert, Clock, Shield, Key, Swords, Timer, ZapOff, Info, CheckCircle2, History } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface ArtifactCardProps {
  stats: Record<string, any>;
  diagnosis: any;
}

const ArtifactCard = ({ 
  title, 
  id,
  stats, 
  diagnosis,
  conditions,
  summonConditionMet,
  summonLamps,
  sealCondMet,
  unsealLogic,
  instructions,
  summonStats,
  sealStats,
  cooldownHours = 4,
  maxBattleHours = 30
}: {
  title: string;
  id: string;
  stats: Record<string, any>;
  diagnosis: any;
  conditions: string;
  summonConditionMet: boolean;
  summonLamps: { label: string; active: boolean }[];
  sealCondMet: boolean;
  unsealLogic: { name: string; active: boolean; type: 'green' | 'red'; note?: string }[];
  instructions: React.ReactNode;
  summonStats?: { velo: number; force: number };
  sealStats?: { velo: number; force: number };
  cooldownHours?: number;
  maxBattleHours?: number;
}) => {
  const [isSummoned, setIsSummoned] = useState(() => {
    const saved = localStorage.getItem(`chosen_one_${id}_summoned`);
    return saved === 'true';
  });
  
  const [battleStartTime, setBattleStartTime] = useState<number | null>(() => {
    const saved = localStorage.getItem(`chosen_one_${id}_start_time`);
    return saved ? parseInt(saved) : null;
  });

  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isSummoned && battleStartTime) {
      interval = setInterval(() => {
        setElapsed(Date.now() - battleStartTime);
      }, 1000);
    } else {
      setElapsed(0);
    }
    return () => clearInterval(interval);
  }, [isSummoned, battleStartTime]);

  const handleSummonToggle = () => {
    if (!isSummoned) {
      const startTime = Date.now();
      setIsSummoned(true);
      setBattleStartTime(startTime);
      localStorage.setItem(`chosen_one_${id}_summoned`, 'true');
      localStorage.setItem(`chosen_one_${id}_start_time`, startTime.toString());
    } else {
      setIsSummoned(false);
      setBattleStartTime(null);
      localStorage.removeItem(`chosen_one_${id}_summoned`);
      localStorage.removeItem(`chosen_one_${id}_start_time`);
    }
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getLogicKey = () => {
    const l1h = stats['1h'] || { cc: 50, velocity: 0, volumeRatio: 1 };
    const isGlobalYellow = diagnosis?.isYellowKey || false;
    const isDivergent = diagnosis?.greedIntention?.isDivergent || false;
    
    const isHighNoise = l1h.cc >= 40 && l1h.cc <= 60 && l1h.volumeRatio > 1.35;
    const isSealingImminent = l1h.cc >= 48 && l1h.cc < 50;

    if (isDivergent || isHighNoise) {
      return {
        color: "bg-red-600 text-white shadow-[0_0_20px_rgba(220,38,38,0.7)]",
        msg: isDivergent ? "CRITICAL: 情緒背離 - 邏輯鎖死" : "WARNING: 噪聲過載 - 停止運算",
        status: "LOCKED"
      };
    }

    if (sealCondMet) {
      return {
        color: "bg-red-950 text-red-500 border border-red-500/30",
        msg: "SHUTDOWN: 封印力場已飽和",
        status: "SEALED"
      };
    }

    if (isSealingImminent) {
      return {
        color: "bg-amber-600 text-white animate-pulse border-y border-amber-300/30",
        msg: "DANGER: 封印臨界即將觸發",
        status: "WARNING"
      };
    }

    if (isGlobalYellow) {
      return {
        color: "bg-amber-400 text-black shadow-[0_0_25px_rgba(251,191,36,0.9)] font-black",
        msg: "ULTRA: 物理突穿 - 全域鎖定",
        status: "OVERDRIVE"
      };
    }

    const lampsActiveCount = summonLamps.filter(l => l.active).length;
    const hasMomentum = Math.abs(l1h.velocity) > 0.05;
    
    if (lampsActiveCount === summonLamps.length) {
      return {
        color: "bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-pulse",
        msg: "IGNITION: 召喚條件已對齊",
        status: "READY"
      };
    }

    if (lampsActiveCount > 0 || hasMomentum) {
      return {
        color: "bg-amber-600/30 text-amber-500 border border-amber-500/20",
        msg: hasMomentum ? "FLOW: 察覺慣性流動" : "WARMUP: 位面震盪中",
        status: "PREPARING"
      };
    }

    return {
      color: "bg-zinc-800 text-white/40 border-y border-white/5",
      msg: "STANDBY: 邏輯自洽校準中",
      status: "IDLE"
    };
  };

  const logicKey = getLogicKey();
  const isSummonAreaFlashing = summonLamps.every(l => l.active) && unsealLogic.filter(u => u.type === 'green').every(u => u.active);
  const isSealAreaFlashing = sealCondMet;
  const [hoveredLogic, setHoveredLogic] = useState<string | null>(null);

  const velo1h = stats['1h']?.velocity || 0;
  const force1h = stats['1h']?.signedAccel || 0;

  return (
    <div className="bg-[#0D0D0D] border border-white/10 rounded-sm overflow-hidden flex flex-col h-full font-mono shadow-2xl relative">
      <AnimatePresence>
        {isSummonAreaFlashing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="absolute inset-0 bg-amber-500 pointer-events-none z-0"
          />
        )}
      </AnimatePresence>

      {/* Layer 1: Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02] relative z-10">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <h3 className="text-lg font-black text-white tracking-widest uppercase flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              {title}
            </h3>
            <span className="text-[10px] text-white/40 font-mono uppercase tracking-tighter">
              {conditions}
            </span>
          </div>
          <button 
            onClick={handleSummonToggle}
            className={cn(
              "px-6 py-2 rounded-sm text-[10px] font-black uppercase tracking-widest transition-all",
              isSummoned 
                ? "bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.5)]" 
                : "bg-white/10 text-white/60 hover:bg-white/20"
            )}
          >
            {isSummoned ? '出戰中 (In Battle)' : '召喚 (Summon)'}
          </button>
        </div>
        
        <div className="flex flex-col items-end">
          <span className="text-[8px] text-white/30 uppercase tracking-widest mb-1">戰鬥計時 (Battle Timer)</span>
          <div className="flex items-center gap-2 text-xl font-black tabular-nums text-white/90">
            <Timer className="w-4 h-4 text-amber-500" />
            {formatTime(elapsed)}
          </div>
        </div>
      </div>

      {/* Layer 2: Logic Key */}
      <div className={cn(
        "px-4 py-2 flex items-center justify-between transition-all duration-500 relative z-10",
        logicKey.color
      )}>
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-5 h-5 bg-black/20 rounded-full">
            <Key className={cn(
               "w-3 h-3 animate-pulse",
               logicKey.status === 'CALIBRATING' ? "text-white/20" : "text-white"
            )} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-[0.1em]">{logicKey.msg}</span>
            <div className="flex items-center gap-1">
              <div className={cn("w-1 h-1 rounded-full bg-current animate-ping")} />
              <span className="text-[7px] font-mono opacity-60 uppercase">System Status: {logicKey.status}</span>
            </div>
          </div>
        </div>
        <div className="text-[9px] font-mono font-bold opacity-40 px-2 py-0.5 border border-current rounded-sm text-white">
           {id.toUpperCase()}_SYNC
        </div>
      </div>

      {/* Layer 3: Summon & Seal Areas */}
      <div className="grid grid-cols-2 gap-[1px] bg-white/5 border-b border-white/5 relative z-10">
        {/* Left Area */}
        <div className={cn(
          "p-4 flex flex-col gap-3 bg-[#0D0D0D] transition-colors duration-500",
          isSummonAreaFlashing && "bg-amber-500/5"
        )}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">神器召喚區</span>
            <div className="flex gap-1.5">
              {summonLamps.map((lamp, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={cn(
                    "w-3 h-3 rounded-full border transition-all shadow-lg",
                    lamp.active 
                      ? "bg-amber-500 border-amber-200 shadow-amber-500/50 animate-pulse" 
                      : "bg-white/5 border-white/10"
                  )} />
                  <span className="text-[7px] text-white/20 font-bold uppercase">{lamp.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-end justify-between mt-auto pt-2 border-t border-white/5">
             <div className="text-[10px] font-mono text-white/30 flex flex-col">
                <span>Velo: <span className="text-white font-bold">{(summonStats?.velo ?? (id === 'needle' ? velo1h : stats['1d']?.velocity || 0)).toFixed(4)}</span></span>
                <span>Force: <span className="text-white font-bold">{(summonStats?.force ?? (id === 'needle' ? force1h : stats['1d']?.signedAccel || 0)).toFixed(2)}</span></span>
             </div>
             {isSummonAreaFlashing && <Zap className="w-4 h-4 text-amber-400 animate-bounce" />}
          </div>
        </div>

        {/* Right Area */}
        <div className={cn(
          "p-4 flex flex-col gap-3 bg-[#0D0D0D] border-l border-white/5 transition-colors duration-500",
          isSealAreaFlashing && "bg-red-500/5"
        )}>
           <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">神器封印區</span>
            <div className="flex gap-1.5 items-center">
              <div className="text-[10px] font-mono text-white/30 flex flex-col items-end mr-2">
                 <span>Velo: <span className="text-white/60">{(sealStats?.velo ?? 0).toFixed(4)}</span></span>
                 <span>Force: <span className="text-white/60">{(sealStats?.force ?? 0).toFixed(2)}</span></span>
              </div>
              <div className={cn(
                 "w-3 h-3 rounded-full border transition-all shadow-lg",
                 sealCondMet 
                   ? "bg-red-500 border-red-200 shadow-red-500/50 animate-pulse" 
                   : "bg-white/5 border-white/10"
              )} />
            </div>
           </div>
           <div className="flex flex-col gap-1 mt-auto pt-2 border-t border-white/5">
            <div className="flex justify-between items-center text-[10px] font-mono">
               <span className="text-white/40 uppercase">封印臨界: <span className="text-red-400 font-bold">CC ≥ 50</span></span>
               {isSealAreaFlashing && <ZapOff className="w-4 h-4 text-red-500 animate-pulse" />}
            </div>
          </div>
        </div>
      </div>

      {/* Layer 4: Unsealing Lights */}
      <div className="p-4 grid grid-cols-4 gap-3 bg-white/[0.01] relative z-10">
        {unsealLogic.map((logic, idx) => (
          <div 
            key={idx} 
            className="flex flex-col items-center gap-2 relative group cursor-help"
            onMouseEnter={() => setHoveredLogic(logic.name)}
            onMouseLeave={() => setHoveredLogic(null)}
          >
            <div className={cn(
              "w-full h-1.5 rounded-full transition-all duration-700",
              logic.active 
                ? logic.type === 'green' 
                  ? "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.6)]" 
                  : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)]"
                : "bg-white/5"
            )} />
            <div className="flex items-center gap-1 opacity-60">
              <span className="text-[9px] font-black text-white uppercase tracking-tighter truncate max-w-full">{logic.name}</span>
            </div>

            <AnimatePresence>
              {hoveredLogic === logic.name && logic.note && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-48 p-2 bg-zinc-900 border border-white/20 rounded shadow-2xl z-[100] pointer-events-none"
                >
                  <div className="flex items-start gap-2">
                    <Info className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-[9px] font-mono text-white/90 leading-tight">
                      {logic.note}
                    </p>
                  </div>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-x-4 border-x-transparent border-t-4 border-t-zinc-900" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <div className="flex-1 p-4 bg-black/40 text-[10px] font-mono leading-relaxed relative z-10 scrollbar-hide overflow-y-auto max-h-[150px]">
        {instructions}
      </div>

      <div className="px-4 py-2 border-t border-white/5 bg-black flex justify-between items-center relative z-10">
        <div className="flex items-center gap-2 text-[8px] font-mono text-white/20 uppercase tracking-widest">
          <History className="w-3 h-3" />
          冷卻期: {cooldownHours}小時重新開始
        </div>
        <div className="text-[8px] font-black text-white/10 italic">
          THE CHOSEN ONE PROTOCOL L0
        </div>
      </div>
    </div>
  );
};

export const TheChosenOne = ({ stats, diagnosis }: ArtifactCardProps) => {
  const cc1h = stats['1h']?.cc || 50;
  const cc4h = stats['4h']?.cc || 50;
  const cc30m = stats['30m']?.cc || 50;
  const cc15m = stats['15m']?.cc || 50;
  const cc1d = stats['1d']?.cc || 50;

  const [needleState, setNeedleState] = useState({
    lamp1OnTime: null as number | null,
    lamp2OnTime: null as number | null,
    summonTime: null as number | null
  });

  useEffect(() => {
    const isLamp1Active = cc1h >= 20 && cc1h <= 49;
    const isLamp2Active = cc30m >= 15 && cc30m <= 25;
    
    setNeedleState(prev => {
      let newState = { ...prev };
      if (isLamp1Active && !prev.lamp1OnTime) newState.lamp1OnTime = Date.now();
      if (!isLamp1Active) newState.lamp1OnTime = null;
      
      if (isLamp2Active && !prev.lamp2OnTime) newState.lamp2OnTime = Date.now();
      if (!isLamp2Active) newState.lamp2OnTime = null;
      
      return newState;
    });
  }, [cc1h, cc30m]);

  const needleUnseals = useMemo(() => {
    const firstNeedleActive = needleState.lamp1OnTime !== null && 
                             (Date.now() - needleState.lamp1OnTime >= 15 * 60 * 1000) &&
                             (cc30m >= 15 && cc30m <= 25);
                             
    const secondNeedleActive = needleState.lamp2OnTime !== null && 
                              (Date.now() - needleState.lamp2OnTime >= 15 * 60 * 1000) &&
                              (cc30m < 20);

    const summonStartTime = localStorage.getItem('chosen_one_needle_start_time');
    const isSummoned = localStorage.getItem('chosen_one_needle_summoned') === 'true';
    const halfMomentEnd = isSummoned && summonStartTime && 
                          (Date.now() - parseInt(summonStartTime) >= 30 * 60 * 60 * 1000);

    return [
      { name: '魔神制約', active: cc1d <= 80, type: 'green' as const, note: '全局情緒抑制位：1D CC 必須低於 80 才能解除神器封印。' },
      { name: '第一針', active: firstNeedleActive, type: 'green' as const, note: '初次解封：1H CC 20-49 需維持15分鐘，且當前 30M CC 處於 15-25 區間。' },
      { name: '第二針', active: secondNeedleActive, type: 'green' as const, note: '終極解封：第一針激活15分鐘後，若 30M CC 進一步降至 20 以下，進入重倉爆發位。' },
      { name: '半刻終結', active: !!halfMomentEnd, type: 'red' as const, note: '召喚風險：戰鬥時長已超過 30 分鐘，神器能量不穩，建議降倉。' }
    ];
  }, [cc1h, cc30m, cc1d, needleState]);

  const [ringState, setRingState] = useState({
    bothLampsMetTime: null as number | null,
    summonTime: null as number | null
  });

  useEffect(() => {
    const lamp1Active = cc1d < 60;
    const lamp2Active = cc1h >= 25 && cc1h <= 35;
    const bothActive = lamp1Active && lamp2Active;

    setRingState(prev => {
      if (bothActive && !prev.bothLampsMetTime) return { ...prev, bothLampsMetTime: Date.now() };
      if (!bothActive) return { ...prev, bothLampsMetTime: null };
      return prev;
    });
  }, [cc1d, cc1h]);

  const ringUnseals = useMemo(() => {
    const firstRingActive = ringState.bothLampsMetTime !== null && 
                           (Date.now() - ringState.bothLampsMetTime >= 30 * 60 * 1000) &&
                           (cc15m < 10);

    const summonStartTime = localStorage.getItem('chosen_one_ring_start_time');
    const isSummoned = localStorage.getItem('chosen_one_ring_summoned') === 'true';
    const end3045 = isSummoned && summonStartTime && 
                    (Date.now() - parseInt(summonStartTime) >= 45 * 60 * 1000);

    return [
      { name: '天魔斬擊', active: cc1d <= 60, type: 'green' as const, note: '全局情緒抑制位：1D CC 低於 60 時方可解除 45 之環封印。' },
      { name: '第一戒', active: firstRingActive, type: 'green' as const, note: '戒律解封：雙召喚燈點亮 30 分鐘後，若 15M CC 跌破 10，則解鎖最終購入邏輯。' },
      { name: '3045', active: !!end3045, type: 'red' as const, note: '強制封印：戰鬥時長已達 45 分鐘，邏輯即將強制失效並自動平倉。' }
    ];
  }, [cc15m, cc1d, ringState]);

  // Chaos Excalibur
  const chaosLamps = useMemo(() => [
    { label: '4H 20-49', active: cc4h >= 20 && cc4h <= 49 },
    { label: '15M < 20', active: cc15m < 20 }
  ], [cc4h, cc15m]);

  const chaosSealMet = cc1h >= 50 || cc4h >= 50;

  const chaosUnseals = useMemo(() => [
    { 
      name: '魔神制約', 
      active: cc1d <= 80, 
      type: 'green' as const, 
      note: '混沌神劍的核心天基：1D CC 必須低於 80，代表大趨勢未燃盡。' 
    }
  ], [cc1d]);

  return (
    <div className="space-y-6 mb-12">
      <div className="flex items-center justify-between mb-4 border-b-2 border-amber-500/50 pb-2">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/20 rounded-sm">
             <Swords className="w-6 h-6 text-amber-500" />
          </div>
          <div className="flex flex-col">
            <h2 className="text-xl font-black uppercase tracking-widest text-white">天選之人 (The Chosen One)</h2>
            <div className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-[0.2em]">
               Ultimate Physical Artifact Deployment Protocol
            </div>
          </div>
        </div>
        <div className="text-right hidden md:block">
           <div className="text-[9px] font-mono text-white/30 uppercase">Protocol Activation Stage: L0</div>
           <div className="text-[9px] font-mono text-white/30 uppercase">Neural Link Status: SECURE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ArtifactCard 
          id="chaos"
          title="混沌神劍 (Chaos Excalibur)"
          stats={stats}
          diagnosis={diagnosis}
          conditions="4H 49-20 + 15M < 20"
          summonConditionMet={chaosLamps.every(l => l.active) && chaosUnseals[0].active}
          summonLamps={chaosLamps}
          sealCondMet={chaosSealMet}
          unsealLogic={chaosUnseals}
          summonStats={{ 
            velo: stats['4h']?.velocity || 0, 
            force: stats['4h']?.signedAccel || 0 
          }}
          sealStats={{ 
            velo: stats['1h']?.velocity || 0, 
            force: stats['1h']?.signedAccel || 0 
          }}
          instructions={
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-500 font-bold border-b border-white/5 pb-1">
                 <CheckCircle2 className="w-3 h-3" />
                 <span>操作說明 (Operation Logic):</span>
              </div>
              <div className="space-y-2 text-[10px] leading-relaxed font-mono">
                <div className="p-2 bg-amber-500/5 border border-amber-500/20 rounded-sm">
                  <p className="font-black text-amber-400 underline decoration-amber-500/50 underline-offset-2 mb-1">
                    1D ≤ 80 前提下：
                  </p>
                  <p className="text-white">4H 49-20 + 15M {'<'} 20 = <span className="bg-amber-500 text-black px-1 font-bold">重倉買入</span></p>
                  <p className="opacity-60 text-[8px] mt-1 italic">歷史數據：132次觸發，勝率 90%</p>
                </div>
                <ul className="space-y-1 list-disc list-inside text-white/70 text-[9px]">
                  <li>1D CC 20-80: <span className="text-emerald-400 font-bold">順勢區間</span> → 4H 49-20 做多</li>
                  <li>1D CC 99-80: <span className="text-orange-400 font-bold">過熱</span> → 4H 49-20 放空</li>
                  <li>1D CC {'<'} 20: <span className="text-blue-400 font-bold">超賣</span> → 輕倉做多</li>
                </ul>
              </div>
              <div className="pt-2 border-t border-white/5 text-amber-400 space-y-1 font-mono text-[9px]">
                <p className="font-bold underline">沽出條件 (Exit Strategy):</p>
                <div className="flex flex-col gap-1 pl-2 border-l border-amber-500/30">
                  <p>✅ 立即沽出：1H CC ≥ 50 或 4H CC ≥ 50</p>
                  <p>⚡ 止盈：獲利高於 4.2% 提前離場</p>
                  <p>⏳ 強制：3天內必須平倉不論盈虧</p>
                </div>
                <p className="text-[8px] opacity-70 mt-1 italic">※ 冷卻期：4 小時才重新開始</p>
              </div>
            </div>
          }
        />

        <ArtifactCard 
          id="needle"
          title="制約金針"
          stats={stats}
          diagnosis={diagnosis}
          conditions="1H 49-20 + 30M 15-25"
          summonConditionMet={false}
          summonLamps={[
            { label: '1H 49-20', active: cc1h >= 20 && cc1h <= 49 },
            { label: '30M 15-25', active: cc30m >= 15 && cc30m <= 25 }
          ]}
          sealCondMet={cc1h >= 50}
          unsealLogic={needleUnseals}
          instructions={
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-500 font-bold border-b border-white/5 pb-1">
                 <CheckCircle2 className="w-3 h-3" />
                 <span>操作說明 (Operation Logic):</span>
              </div>
              <div className="space-y-1.5">
                <p>✅ 1D {'<'} 80 & 1H CC=48 (49-20 ✓)</p>
                <p>✅ 第1針 30M CC=18 (15-25 ✓) → 觀察15min</p>
                <p>✅ 30M CC=19 (15-25 ✓) → 開始第2針觀察</p>
                <p>✅ 第2針 30M 收盤CC ≤ 20 → <span className="text-white font-black px-1 bg-red-600">重倉購入</span></p>
                <p className="text-white/40 italic">※ 第1針不在15-25 或 第2針 {'>'} 20 則放棄</p>
              </div>
              <div className="pt-2 border-t border-white/5 text-amber-400 space-y-1">
                <p>沽出: 1H CC ≥ 50 或 38min後未觸發則降倉50%</p>
                <p className="text-[8px] opacity-70">(1.5手 → 0.75手) | 1小時內必沽不論盈虧</p>
              </div>
            </div>
          }
        />

        <ArtifactCard 
          id="ring"
          title="45之環"
          stats={stats}
          diagnosis={diagnosis}
          conditions="1D < 60 + 1H 35-25"
          summonConditionMet={false}
          summonLamps={[
            { label: '1D < 60', active: cc1d < 60 },
            { label: '1H 35-25', active: cc1h >= 25 && cc1h <= 35 }
          ]}
          sealCondMet={cc1h >= 50}
          unsealLogic={ringUnseals}
          instructions={
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-500 font-bold border-b border-white/5 pb-1">
                 <CheckCircle2 className="w-3 h-3" />
                 <span>操作說明 (Operation Logic):</span>
              </div>
              <div className="space-y-1.5 font-mono text-[9px]">
                <p>✅ 1D {'<'} 60 + 1H 35-25 → 30分後 15M {'<'} 10 <span className="text-white font-black px-1 bg-red-600 font-bold">重倉購入</span></p>
              </div>
              <div className="pt-2 border-t border-white/5 text-amber-400 space-y-1 font-mono text-[9px]">
                <p>沽出: 首15min 1H ≥ 50 即放 (首選)</p>
                <p>20min: +4.5% (次選) / 45min內強平 (保險)</p>
                <p className="text-[8px] opacity-70">45min後變危險 | 11:00起計38min未達50%則降倉</p>
              </div>
            </div>
          }
        />
      </div>
    </div>
  );
};
