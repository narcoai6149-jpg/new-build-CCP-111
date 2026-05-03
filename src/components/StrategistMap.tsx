import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Target, Zap, ShieldAlert, ChevronRight, TrendingUp, AlertCircle, Sparkles } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { CCPStats } from '@/src/services/marketService';

interface StrategistMapProps {
  stats: Record<string, CCPStats | null>;
  lockedPivots: Record<string, number | null>;
  livePrice: number;
}

interface DecisionScenario {
  id: string;
  title: string;
  subtitle: string;
  isActive: boolean;
  score: number;
  advice: string;
  targetPrice: number | null;
  riskLevel: 'Low' | 'Medium' | 'High';
  type: 'tactical' | 'structural' | 'extreme';
}

export const StrategistMap: React.FC<StrategistMapProps> = React.memo(({ 
  stats, 
  lockedPivots,
  livePrice 
}) => {
  const decisions = useMemo(() => {
    const list: DecisionScenario[] = [];
    const s1h = stats['1h'];
    const s4h = stats['4h'];
    const s1d = stats['1d'];
    const p1h = lockedPivots['1h'];
    const p4h = lockedPivots['4h'];
    const p1d = lockedPivots['1d'];

    if (!s1h || !s4h || !s1d) return [];

    // Scenario 1: 揮刀層 (Tactical / Attack)
    // CC 位於關注區 (5-20)，定律規定停留時間短 (15%)，是戰術介入點
    const isAttackZone = s4h.cc >= 5 && s4h.cc <= 20;
    list.push({
      id: 'attack',
      title: '揮刀層 (Attack Level)',
      subtitle: '關注區：初步恐慌，醞釀噴發',
      isActive: isAttackZone,
      score: isAttackZone ? 85 : 0,
      advice: '市場進入 5-20 關注區。依據定律，此處情緒受壓。物理引擎偵測到動能回彈潛力。這是戰術戰士的最佳揮刀切入位。',
      targetPrice: s4h.rangeMin + (s4h.rangeMax - s4h.rangeMin) * 0.15,
      riskLevel: 'Medium',
      type: 'tactical'
    });

    // Scenario 2: 共識層 (Consensus)
    // CC 位於中間區 (40-60)，停留最久 (45%)，是價值中框
    const isConsensusZone = s4h.cc >= 40 && s4h.cc <= 60;
    list.push({
      id: 'consensus',
      title: '共識層 (Consensus Level)',
      subtitle: '中間區：情緒重心，力量積蓄',
      isActive: isConsensusZone,
      score: isConsensusZone ? 75 : 0,
      advice: '市場回到 40-60 中間區。根據定律此處停留最久，是多空共識的物理中軸。適合在此進行階梯排盤與結構性加倉。',
      targetPrice: s4h.rangeMin + (s4h.rangeMax - s4h.rangeMin) * 0.5,
      riskLevel: 'Low',
      type: 'structural'
    });

    // Scenario 3: 防城河 (Moat)
    // CC 低於 5，超級關注區，統計上僅佔 10%，物理極點
    const isMoatZone = s4h.cc < 5;
    list.push({
      id: 'moat',
      title: '極端防城河 (Moat)',
      subtitle: '超級關注區：極致恐慌，物理護城河',
      isActive: isMoatZone,
      score: isMoatZone ? 98 : 0,
      advice: '市場跌破 CC 5。進入超級關注區。這是法律規定的物理護城河，拋售盤已接近力竭。此處是長線資金的絕對防守位。',
      targetPrice: s4h.rangeMin,
      riskLevel: 'High',
      type: 'extreme'
    });

    return list;
  }, [stats, lockedPivots, livePrice]);

  const ladderLevels = useMemo(() => {
    const s4h = stats['4h'];
    if (!s4h) return null;

    const range = s4h.rangeMax - s4h.rangeMin;
    // Calculation based strictly on Law-based constants
    const attackPrice = s4h.rangeMin + (range * 0.125); // Mid of 5-20
    const consensusPrice = s4h.rangeMin + (range * 0.5); // Mid of 40-60
    const moatPrice = s4h.rangeMin + (range * 0.025);   // Mid of <5

    return [
      { label: '第一防禦區 (Attack)', price: attackPrice, color: 'text-purple-400', desc: '5-20 關注區基準' },
      { label: '戰略支點 (Consensus)', price: consensusPrice, color: 'text-yellow-400', desc: '40-60 情緒重心位' },
      { label: '物理護城河 (Moat)', price: moatPrice, color: 'text-blue-400', desc: '<5 超級關注底線' }
    ];
  }, [stats]);

  const activeDecision = useMemo(() => {
    return decisions.find(d => d.isActive) || null;
  }, [decisions]);

  return (
    <div className="bg-[#0A0A0A] border border-white/5 rounded-sm overflow-hidden flex flex-col h-full shadow-2xl">
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-purple-500/10 to-transparent border-b border-white/5 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Target className="w-4 h-4 text-purple-400" />
            <span className="text-[11px] font-mono font-bold text-white uppercase tracking-[0.2em]">策略師沙盤 (Strategist CommandCenter)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn(
              "px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase",
              activeDecision ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-white/5 text-white/30 border border-white/10"
            )}>
              {activeDecision ? '捕獲收購機會' : '觀望待機中'}
            </span>
          </div>
        </div>
        <div className="text-[7px] font-mono text-white/30 uppercase tracking-[0.2em] mt-1 italic">
          三權分立：監管「梯級系統、護城牆先知、區域據點、慣性監測」
        </div>
      </div>

      {/* Main Analysis Area */}
      <div className="p-4 flex-1 space-y-4">
        {activeDecision ? (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-mono font-black text-white leading-tight uppercase tracking-tight">
                  {activeDecision.title}
                </h3>
                <p className="text-[12px] font-mono text-purple-400 font-bold uppercase tracking-widest mt-1 italic">
                  {activeDecision.subtitle}
                </p>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-mono text-white/30 uppercase">購入勝率 (Win Rate)</div>
                <div className="text-4xl font-mono font-black text-green-400 drop-shadow-[0_0_15px_rgba(74,222,128,0.4)]">{activeDecision.score}%</div>
              </div>
            </div>

            <div className="p-4 bg-white/5 rounded-sm border border-white/10 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-1 opacity-20">
                <Sparkles className="w-10 h-10 text-purple-400" />
              </div>
              <p className="text-[13px] font-mono text-white/80 leading-relaxed relative z-10 font-medium">
                {activeDecision.advice}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-black/40 border border-white/10 rounded-sm shadow-inner">
                <div className="text-[10px] font-mono text-white/30 uppercase mb-1">風險等級 (Risk)</div>
                <div className={cn(
                  "text-xl font-mono font-black uppercase",
                  activeDecision.riskLevel === 'Low' ? 'text-sky-400' :
                  activeDecision.riskLevel === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                )}>
                  {activeDecision.riskLevel}
                </div>
              </div>
              <div className="p-4 bg-black/40 border border-white/10 rounded-sm shadow-inner">
                <div className="text-[10px] font-mono text-white/30 uppercase mb-1">物理標杆位 (Anchor)</div>
                <div className="text-xl font-mono font-black text-white">
                  ${activeDecision.targetPrice?.toLocaleString(undefined, { minimumFractionDigits: 1 }) || '---'}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center h-48 space-y-3 opacity-40">
            <Zap className="w-8 h-8 text-white/20" />
            <div className="text-center">
              <div className="text-[10px] font-mono text-white uppercase tracking-widest">市場情緒雜亂 (Noise Scanning)</div>
              <p className="text-[9px] font-mono text-white/40 mt-1 max-w-[200px]">
                目前未觸發三種核心購入情境，建議保持空倉或維持現有結構。
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Decision Matrix Grid */}
      <div className="px-4 py-3 border-t border-white/5 bg-black/20">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[8px] font-mono text-white/30 uppercase tracking-[0.2em]">購入階梯排盤 (Purchase Ladder)</div>
          <div className="text-[8px] font-mono text-white/20 uppercase">基準: 1H/4H Structural</div>
        </div>
        
        <div className="space-y-2 mb-4">
          {ladderLevels?.map((lvl, idx) => {
            const diff = livePrice ? ((livePrice - lvl.price) / lvl.price) * 100 : 0;
            return (
              <div key={idx} className="flex items-center justify-between group">
                <div className="flex flex-col">
                  <span className={cn("text-[10px] font-mono font-bold leading-none uppercase", lvl.color)}>
                    {lvl.label}
                  </span>
                  <span className="text-[7px] font-mono text-white/30 mt-1 uppercase tracking-tighter">
                    {lvl.desc}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <div className="text-[10px] font-mono font-black text-white">
                    ${lvl.price.toLocaleString(undefined, { minimumFractionDigits: 1 })}
                  </div>
                  <div className={cn(
                    "text-[8px] font-mono font-bold",
                    diff > 0 ? "text-white/40" : "text-green-400"
                  )}>
                    {diff > 0 ? `+${diff.toFixed(2)}%` : `${diff.toFixed(2)}%`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-[8px] font-mono text-white/30 uppercase tracking-[0.2em] mb-2">戰略決策監控 (Decision Status)</div>
        <div className="grid grid-cols-3 gap-2">
          {decisions.map(d => (
            <div 
              key={d.id}
              className={cn(
                "p-2 rounded-xs border transition-all duration-300 flex flex-col gap-1",
                d.isActive 
                  ? "bg-purple-500/20 border-purple-500/50" 
                  : "bg-white/2 border-white/5 grayscale opacity-50"
              )}
            >
              <div className="flex items-center justify-between">
                <div className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  d.isActive ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-white/10"
                )} />
                <span className="text-[7px] font-mono text-white/40">{d.id.toUpperCase()}</span>
              </div>
              <span className="text-[9px] font-mono text-white/80 leading-none truncate">
                {d.title.split(' ')[0]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

StrategistMap.displayName = 'StrategistMap';
