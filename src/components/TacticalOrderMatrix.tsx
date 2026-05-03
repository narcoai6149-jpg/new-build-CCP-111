import React from 'react';
import { cn } from '@/src/lib/utils';
import { Shield, ShieldAlert, Castle, Gauge, Anchor, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import type { CCPStats, LadderResult } from '@/src/services/marketService';

interface TacticalOrderMatrixProps {
  stats: Record<string, CCPStats | null>;
  lockedPivots: Record<string, number | null>;
  ladderData?: Record<string, LadderResult>;
}

export const TacticalOrderMatrix: React.FC<TacticalOrderMatrixProps> = React.memo(({ 
  stats, 
  lockedPivots,
  ladderData
}) => {
  const h1Stat = stats['1h'];
  const h1Ladder = ladderData?.['1h'];
  
  if (!h1Stat || !h1Ladder) return null;

  const current = h1Ladder.current;
  const pivotValue = lockedPivots['1h'] || current.price;
  
  // Calculate Premium vs Historical Base
  const historicalBase = current.oldPrice || current.price;
  const premiumPct = ((h1Stat.price - historicalBase) / historicalBase) * 100;
  
  // Moat Strength (Heuristic based on price proximity to pivot)
  const distToMoat = Math.abs(h1Stat.price - pivotValue) / pivotValue;
  const moatStrength = Math.max(0, 100 - distToMoat * 1000);

  // Definitive mapping of labels to strategic zones
  const getZoneInfo = (label: string) => {
    if (label === 'N0') return { name: '核心據點 (Stronghold Core)', desc: '', color: 'text-white' };
    if (label === 'N1') return { name: '第一防禦區 (Tactical Expansion)', desc: '初步噴發擴展位', color: 'text-blue-400' };
    if (label === 'N2') return { name: '第二防禦區 (Structural Ceiling)', desc: '結構壓力關隘', color: 'text-indigo-400' };
    if (label === 'N3') return { name: '第三防禦區 (Armor Deck)', desc: '重力拋售緩衝區', color: 'text-purple-400' };
    if (label === 'N4') return { name: '終極防禦區 (Apex Citadel)', desc: '非理性超載巔峰', color: 'text-pink-400' };
    if (label === 'N5') return { name: '神之領域 (Divine Domain)', desc: '極限物理穿透位', color: 'text-orange-400' };
    if (label.startsWith('B')) return { name: `穿透防區 (Breach ${label})`, desc: '防禦崩潰，物理失重', color: 'text-red-500' };
    return { name: '未知防區', desc: '超出策略觀測範圍', color: 'text-gray-400' };
  };

  const zoneInfo = getZoneInfo(current.label);

  // Realm Status Calculation
  const getRealmStatus = () => {
    if (premiumPct > 8 && h1Stat.cc > 80) return { label: '虛靈領域 (Void/Fake)', color: 'text-red-400', bg: 'bg-red-400/10', icon: ShieldAlert };
    if (h1Stat.price < pivotValue * 0.985) return { label: '據點告急 (Breach Risk)', color: 'text-orange-400', bg: 'bg-orange-400/10', icon: ShieldAlert };
    if (h1Stat.cc >= 40 && h1Stat.cc <= 60 && Math.abs(premiumPct) < 2) return { label: '固若金湯 (Solid/Fair)', color: 'text-green-400', bg: 'bg-green-400/10', icon: Shield };
    return { label: '中性據點 (Neutral)', color: 'text-blue-400', bg: 'bg-blue-400/10', icon: Anchor };
  };

  const realm = getRealmStatus();

  // New: Extraction Zone Strategy (Strategist Protection)
  const isBreached = current.label.startsWith('B');
  const isExhausted = h1Stat.isExhaustedBounce;
  const extractionPrice = isBreached 
    ? h1Ladder.steps.find(s => s.level === -5)?.price || h1Stat.price * 0.95 
    : isExhausted 
      ? h1Stat.price * 0.985 // Tight exit if exhausted
      : pivotValue * 0.95;

  return (
    <div className="bg-[#0D0D0D] border border-white/5 rounded-sm overflow-hidden flex flex-col h-full font-sans shadow-2xl">
      {/* Header: Strategist Fortress */}
      <div className="bg-gradient-to-r from-purple-900/20 to-transparent px-3 py-2 border-b border-white/5 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Castle className="w-4 h-4 text-purple-400" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90 font-mono">策略師：鋼鐵堡壘 (Strategist Fortress)</span>
          </div>
          <div className="flex items-center gap-2">
             {(isBreached || isExhausted) && (
               <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-600 rounded-xs animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.5)]">
                  <ShieldAlert className="w-2.5 h-2.5 text-white" />
                  <span className="text-[7px] font-black text-white uppercase tracking-tighter">強制撤退標定 (Extraction Active)</span>
               </div>
             )}
             <div className={cn("px-2 py-0.5 rounded-full text-[8px] font-black uppercase flex items-center gap-1.5 border border-white/10", realm.bg, realm.color)}>
               <realm.icon className="w-3 h-3" />
               {realm.label}
             </div>
          </div>
        </div>
        <div className="text-[7px] font-mono text-white/30 uppercase tracking-[0.2em] mt-1 italic">
          三權分立：監管「梯級系統、護城牆、據點過濾、慣性分析」
        </div>
      </div>

      <div className="p-3 flex-1 space-y-4">
        {/* Extraction Zone UI (Strategist Emergency) */}
        {(isBreached || isExhausted) && (
          <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-sm flex items-center justify-between relative overflow-hidden">
             <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-600 animate-pulse" />
             <div className="space-y-1">
                <div className="text-[8px] font-black text-red-500 uppercase tracking-[0.2em]">撤退倒計時 (Extraction Zone)</div>
                <div className="text-xl font-mono font-black text-white tabular-nums">
                   ${extractionPrice.toLocaleString(undefined, { minimumFractionDigits: 1 })}
                </div>
                <div className="text-[8px] font-mono text-white/40 uppercase">強制止損及清場標定位</div>
             </div>
             <div className="text-right space-y-1">
                <div className="text-[8px] font-black text-red-400 uppercase">狀態</div>
                <div className="px-2 py-1 bg-red-600 text-white text-[9px] font-black rounded-sm uppercase tracking-tighter">
                   {isExhausted ? '動能枯竭退出' : '防區擊穿撤退'}
                </div>
             </div>
          </div>
        )}

        {/* New Segment: Stronghold Chain (據點鏈) */}
        {h1Ladder.strongholds && h1Ladder.strongholds.length > 0 && (
          <div className="bg-white/5 p-2 rounded-sm border border-white/5">
            <div className="text-[9px] font-mono text-white/30 uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
              <Anchor className="w-3 h-3" /> 據點路徑 (Stronghold Chain Path)
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
              {[...h1Ladder.strongholds].reverse().map((sh, idx) => {
                const total = h1Ladder.strongholds!.length;
                const isLatest = idx === 0;
                
                return (
                  <React.Fragment key={idx}>
                    <div className={cn(
                      "flex flex-col min-w-[110px] p-2 rounded-sm border transition-all shrink-0",
                      isLatest 
                        ? "bg-purple-500/20 border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.25)]" 
                        : sh.label.includes('Genesis') || sh.label.includes('創世')
                          ? "bg-amber-500/10 border-amber-500/30 opacity-80"
                          : "bg-white/5 border-white/5 opacity-50"
                    )}>
                      <div className="text-[8px] font-mono text-white/40 mb-1">
                        {isLatest ? '最新據點' : sh.label.includes('Genesis') ? '始源锚點' : '歷史位點'}
                      </div>
                      <div className={cn(
                        "text-[11px] font-black truncate",
                        isLatest ? "text-purple-300" : sh.label.includes('Genesis') ? "text-amber-400" : "text-white"
                      )}>
                        {sh.label}
                      </div>
                      <div className="text-[10px] font-mono font-bold text-white/80">${sh.price.toLocaleString(undefined, { minimumFractionDigits: 1 })}</div>
                    </div>
                    {idx < total - 1 && (
                      <div className="text-white/20 px-1 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-mono">後接</span>
                        <div className="text-xs">→</div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Row 1: Fortress Hierarchy Visualization */}
        <div className="flex flex-col gap-4">
          <div className="flex items-end justify-between border-b border-white/5 pb-3">
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-purple-400" /> 當前戰略守位 (Tactical Guard)
              </span>
              <div className="text-4xl font-mono font-black text-white tabular-nums flex items-baseline gap-2">
                {current.label} <span className="text-[12px] font-black text-white/40 tracking-tight uppercase">古防線等級</span>
              </div>
            </div>
            
            <div className="text-right flex flex-col items-end">
              <div className={cn("text-[11px] font-black uppercase tracking-tight py-1 px-3 bg-white/5 border border-white/10 rounded-sm shadow-lg", zoneInfo.color)}>
                {zoneInfo.name}
              </div>
              {zoneInfo.desc && (
                <div className="text-[8px] text-white/20 font-mono mt-1 font-medium">{zoneInfo.desc}</div>
              )}
            </div>
          </div>

          {/* Fortress Stack UI - Horizontal Layout */}
          <div className="bg-black/40 border border-white/5 p-3 rounded-sm">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-3 h-3 text-purple-400" />
              <span className="text-[9px] text-white/30 font-black font-mono tracking-[0.3em] uppercase">Fortress Stack Hierarchy</span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {[5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5].map((level) => {
                const label = level === 0 ? 'N0' : level > 0 ? `N${level}` : `B${Math.abs(level)}`;
                const isActive = current.level === level;
                const isBreach = level < 0;
                
                return (
                  <div 
                    key={label}
                    className={cn(
                      "relative min-w-[70px] h-12 flex flex-col items-center justify-center text-[11px] font-mono border-t-2 transition-all duration-300",
                      isActive 
                        ? "bg-purple-500/30 border-purple-500 text-white font-black z-10 scale-110 shadow-[0_0_20px_rgba(168,85,247,0.3)]" 
                        : isBreach 
                          ? "border-red-900/40 text-red-900/50" 
                          : "border-white/10 text-white/30"
                    )}
                  >
                    {label}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-purple-500 animate-pulse" />
                    )}
                    {isActive && (
                      <div className="absolute -top-5 text-[7px] text-purple-400 font-black whitespace-nowrap bg-purple-500/20 px-1 py-0.5 rounded-sm border border-purple-500/30">
                        守位
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-2 bg-purple-500/5 border border-purple-500/10 rounded-sm">
            <p className="text-[11px] text-white/50 leading-relaxed italic">
              {current.label === 'N0' 
                ? "目前處於『動力平衡點』。這是自當前據點標定以來，市場情緒回歸中性後的定力位置。" 
                : current.label.startsWith('N')
                  ? "目前處於『版圖擴展區』。當價格在 N5 建立穩固平衡且情緒回歸時，據點將會向上移防。"
                  : "目前處於『穿透區』。代表當前據點防守壓力劇增，若持續穿透，策略將被迫回退至上一個據點。"}
            </p>
          </div>
        </div>

        {/* Row 2: Price vs Base Audit - Smarter Display */}
        <div className={cn(
          "p-4 rounded-sm border relative overflow-hidden transition-all duration-500",
          premiumPct > 5 ? "bg-orange-500/10 border-orange-500/30 shadow-[0_0_30px_rgba(249,115,22,0.15)]" : "bg-green-500/10 border-green-500/30 shadow-[0_0_30px_rgba(34,197,94,0.1)]"
        )}>
           <div className="flex justify-between items-center mb-4">
             <div className="flex flex-col">
               <span className="text-[11px] font-mono font-bold text-white/60 uppercase tracking-widest flex items-center gap-2 mb-1.5">
                 <Shield className="w-4 h-4 text-purple-400" /> 真價值審計 (Fair-Value Audit)
               </span>
               <div className="space-y-0.5">
                 <div className="text-[9px] font-mono text-white/30 uppercase">據點標定價 (Benchmark)</div>
                 <div className="text-3xl font-mono font-black text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                   $<span className="text-indigo-400">{historicalBase.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
                 </div>
               </div>
             </div>
             <div className="text-right">
               <div className={cn("text-4xl font-mono font-black mb-1", premiumPct > 0 ? "text-orange-400" : "text-green-400")}>
                 {premiumPct > 0 ? '+' : ''}{premiumPct.toFixed(1)}%
               </div>
               <span className={cn("text-[10px] font-black px-3 py-0.5 rounded-sm uppercase tracking-widest inline-block", premiumPct > 5 ? "bg-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.6)]" : "bg-green-600 text-white")}>
                 {premiumPct > 5 ? '溢價風險偏差' : premiumPct < -2 ? '價值深度修復' : '完美價值擬合'}
               </span>
             </div>
           </div>
           
           {/* Armor Integrity Bar */}
           <div className="space-y-2">
             <div className="flex justify-between text-[10px] font-mono text-white/40 uppercase font-bold">
               <span>Armor Integrity (Structure Security)</span>
               <span className={cn(moatStrength > 80 ? "text-green-400" : "text-orange-400")}>{moatStrength.toFixed(1)}% SECURE</span>
             </div>
             <div className="relative h-3 bg-white/5 rounded-full overflow-hidden border border-white/10 shadow-inner">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(2, Math.min(100, moatStrength))}%` }}
                  className={cn("absolute h-full transition-all duration-1000", premiumPct > 5 ? "bg-gradient-to-r from-orange-600 to-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.8)]" : "bg-gradient-to-r from-green-600 to-green-400 shadow-[0_0_20px_rgba(34,197,94,0.8)]")}
                  style={{ left: '0' }}
                />
             </div>
           </div>

           <div className="flex justify-between mt-4 text-[10px] font-mono text-white/60 uppercase bg-black/40 p-3 rounded-sm border border-white/5">
             <div className="flex flex-col">
               <span className="text-[8px] text-white/30 mb-0.5">據點偏離值 (Deviation)</span>
               <span className="font-black text-white tracking-widest">${Math.abs(h1Stat.price - historicalBase).toLocaleString(undefined, { minimumFractionDigits: 1 })} USD</span>
             </div>
             <div className="flex flex-col items-end text-right">
               <span className="text-[8px] text-white/30 mb-0.5">市場當前共識價 (Current Price)</span>
               <span className="text-white font-black tracking-widest">${h1Stat.price.toLocaleString(undefined, { minimumFractionDigits: 1 })}</span>
             </div>
           </div>
        </div>

        {/* Rows below previously contained Pivot & Low CC, now removed per user request */}
      </div>
      
      {/* Bottom Footer: Realm Prediction */}
      <div className="bg-black/90 px-4 py-2 border-t border-white/10 text-[10px] font-mono text-white/60 flex items-center gap-4">
        <div className="animate-pulse bg-purple-500/20 p-1 rounded-full">
           <Gauge className="w-4 h-4 text-purple-500" />
        </div>
        <div className="flex-1 font-medium tracking-tight">
          {premiumPct > 5 
            ? "【戰略警報】：當前價格已嚴重溢出物理中軸。這代表市場正處於非理性過熱期，物理回歸的力量正在積累。請務必嚴防『虛靈回調』。" 
            : "【物理信號】：價格與據點中軸擬合良好。結構表現出極高穩定性與真實支撐。戰士可依據排盤節奏進行部署。"}
        </div>
        <div className="text-[9px] font-black text-white/30 uppercase border border-white/10 px-2 py-1 rounded-sm bg-white/5">
          Secured by AI Audit Engine
        </div>
      </div>
    </div>
  );
});

TacticalOrderMatrix.displayName = 'TacticalOrderMatrix';
