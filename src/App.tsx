import { useEffect, useState, useMemo, useRef } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  AlertTriangle, 
  ShieldAlert, 
  Zap, 
  Clock,
  ChevronRight,
  BarChart3,
  Gauge,
  Info,
  History,
  Layers,
  Search,
  X,
  Percent,
  Target,
  Navigation,
  Sparkles,
  Sun,
  Eye,
  ArrowRight,
  Waves,
  Key,
  Swords,
  Shield,
  ShieldCheck,
  Crosshair,
  ArrowUpRight,
  ArrowDownRight,
  ArrowUp,
  ArrowDown,
  FastForward,
  Wind
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import { cn } from '@/src/lib/utils';
import { 
  fetchKlines, 
  fetch24hTicker,
  calculateCCP, 
  calculateCCPSequence,
  identifyHistoricalPivot,
  analyzeHistoricalCycles, 
  calculateMultiPeriodStats, 
  calculateReversalAnalytics, 
  runBacktest, 
  runPressBacktest, 
  runUserCustomBacktest,
  validateHypothesis,
  findLastActivePressure, 
  calculateHourlyHistory,
  analyzeRhythm,
  calculateMomentumConflict,
  analyzeMiddleZone,
  analyzeExtremeZones,
  fetchLongHistory,
  filterMoatStyle,
  getCC,
  identifyTraditionalBuyZone,
  calculateRSI,
  calculateMACD,
  getArchmageAdvice,
  type CCPStats, 
  type MomentumConflict,  type MarketData, 
  type HistoricalCycleStats, 
  type MultiPeriodStats, 
  type ReversalAnalytics, 
  type BacktestResult, 
  type PressBacktestResult, 
  type HourlyStat,
  type RhythmStats,
  type MiddleZoneStats,
  type ExtremeZoneStats,
  type MarketDiagnosis,
  type CCCycleStats,
  runMarketDiagnosis,
  analyzeCCCycleStats,
  calculateTargetPrediction,
  analyzeTargetCycles,
  subscribeToMarketStatus,
  type TargetPrediction,
  type TargetCycleStats,
  type ArchmageBlessing,
  type AntennaStatus
} from '@/src/services/marketService';
import { auth } from '@/src/lib/firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { saveBacktestResult, logMarketSignal, saveHourlyLog, saveUserSettings, getUserSettings, isCloudEnabled } from '@/src/services/firebaseService';

export interface StressSignal {
  count: number;
  confirmed: boolean;
  active: boolean;
  type: 'up' | 'down' | 'none';
  lastTriggered: number;
}

export interface StressState {
  superPower: StressSignal;
  divergence: StressSignal;
  vacuum: StressSignal;
  reversal: StressSignal;
  momentumSupply: number;
  isExhaustedBounce: boolean;
}

const DEFAULT_STRESS_SIGNAL: StressSignal = { count: 0, confirmed: false, active: false, type: 'none', lastTriggered: 0 };
const DEFAULT_STRESS_STATE: StressState = {
  superPower: { ...DEFAULT_STRESS_SIGNAL },
  divergence: { ...DEFAULT_STRESS_SIGNAL },
  vacuum: { ...DEFAULT_STRESS_SIGNAL },
  reversal: { ...DEFAULT_STRESS_SIGNAL },
  momentumSupply: 100,
  isExhaustedBounce: false
};

const DESTINY_TIMEFRAMES = [
  { label: '1MO', value: '1M' },
  { label: '1W', value: '1w' },
];

const BATTLEFIELD_TIMEFRAMES = [
  { label: '1D', value: '1d' },
  { label: '4H', value: '4h' },
  { label: '1H', value: '1h' },
];

const TACTICAL_TIMEFRAMES = [
  { label: '30M', value: '30m' },
  { label: '15M', value: '15m' },
  { label: '5M', value: '5m' },
];

const TIMEFRAMES = [...DESTINY_TIMEFRAMES, ...BATTLEFIELD_TIMEFRAMES, ...TACTICAL_TIMEFRAMES];

import { SignalLogPanel } from './components/SignalLogPanel';
import { HourlyMonitoringSystem } from './components/HourlyMonitoringSystem';
import { TacticalOrderMatrix } from './components/TacticalOrderMatrix';
import { BacktestSummaryPanel } from './components/BacktestSummaryPanel';
import { CycleMonitor } from './components/CycleMonitor';
import { LadderWall } from './components/LadderWall';
import { StrategistMap } from './components/StrategistMap';
import { StressTerminal } from './components/StressTerminal';
import { TheChosenOne } from './components/TheChosenOne';

const ChronosDomain = ({ 
  stats, 
  marketDiagnosis, 
  liveCC, 
  livePrice, 
  selectedTimeframe 
}: { 
  stats: Record<string, any>;
  marketDiagnosis: any;
  liveCC: number;
  livePrice: number;
  selectedTimeframe: string;
}) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const getHKTime = (date: Date) => {
    const hkt = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Hong_Kong' }));
    return hkt.getHours() + hkt.getMinutes() / 60;
  };

  const currentHour = getHKTime(now);

  const markets = [
    { id: 'US', label: '美國 (US)', start: 21, end: 5, rippleWeight: 0.5, strategy: '物理爆擊，鎖定終極護城河買入。', pit: [0.965, 0.975] },
    { id: 'HK', label: '香港 (HK)', start: 9, end: 17, rippleWeight: 0.3, strategy: '情緒定調，尋找大地之星支點回調。', pit: [0.985, 0.992] },
    { id: 'EU', label: '歐洲 (EU)', start: 15, end: 22.5, rippleWeight: 0.2, strategy: '趨勢中繼，警惕亞洲盤溢價收回。', pit: [0.978, 0.986] }
  ];

  const getStatus = (market: any) => {
    const start = market.start;
    const end = market.end === 0 ? 24 : market.end;
    if (start < end) {
      if (currentHour >= start && currentHour < end) return 'active';
      const preStart = (start - 3 + 24) % 24;
      if (start > 3) {
        if (currentHour >= preStart && currentHour < start) return 'pre';
      } else {
        if (currentHour >= preStart || currentHour < start) return 'pre';
      }
      return 'closed';
    } else {
      if (currentHour >= start || currentHour < end) return 'active';
      if (currentHour >= start - 3 && currentHour < start) return 'pre';
      return 'closed';
    }
  };

  let priorityIdx = 0;
  if (currentHour >= 21 || currentHour < 5) priorityIdx = 0; // US
  else if (currentHour >= 15 && currentHour < 21) priorityIdx = 2; // EU
  else if (currentHour >= 9 && currentHour < 15) priorityIdx = 1; // HK
  else priorityIdx = 0; // US

  const sortedMarkets = [
    markets[priorityIdx],
    markets[(priorityIdx + 1) % 3],
    markets[(priorityIdx + 2) % 3]
  ];

  const starLadder = marketDiagnosis?.ladderData?.destiny?.['1w']?.current;
  const bfLadder = marketDiagnosis?.ladderData?.battlefield?.[selectedTimeframe]?.current;
  const pivot = starLadder?.price || bfLadder?.price || livePrice;

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-sm mb-4 flex flex-col overflow-hidden shadow-2xl">
      <div className="bg-white/[0.03] border-b border-white/10 p-2 flex justify-between items-center px-4">
        <div className="flex items-center gap-4">
           <div className="flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-purple-400" />
              <h2 className="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-white/80">時空領域 (Chronos Domain)</h2>
           </div>
           <div className="h-3 w-px bg-white/20" />
           <div className="text-[8px] font-mono text-white/30 uppercase tracking-widest">Temporal Matrix Synchronization Active</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[8px] font-mono text-emerald-500/60 uppercase">Dafa Mode</span>
          </div>
          <div className="text-[9px] font-mono text-white/40 bg-white/5 px-2 py-0.5 rounded-sm">
            HKT {now.toLocaleTimeString('zh-TW', { hour12: false, hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-white/5">
        {/* Header Labels */}
        <div className="lg:col-span-5 bg-black/40 p-1 border-b border-white/5 text-center">
          <span className="text-[8px] font-mono text-white/30 uppercase tracking-[0.3em]">左 ：時空預視 (Chronos Vision)</span>
        </div>
        <div className="lg:col-span-5 bg-black/40 p-1 border-b border-white/5 text-center">
          <span className="text-[8px] font-mono text-white/30 uppercase tracking-[0.3em]">中 ：回向之地 (Land of Return)</span>
        </div>
        <div className="lg:col-span-2 bg-black/60 p-1 border-b border-white/5 text-center">
          <span className="text-[8px] font-mono text-white/30 uppercase">右 ： 漣漪動力 (Dynamics)</span>
        </div>

        {sortedMarkets.map((market, index) => {
          const rowLabels = ["[CURRENT]", "[NEXT]", "[FOLLOWING]"];
          const rowLabel = rowLabels[index];
          const status = getStatus(market);
          const active = status === 'active';
          const pre = status === 'pre';
          
          const currentCC = stats['1h']?.cc || 50;
          const usCC = stats['4h']?.cc || 50;
          const hkCC = stats['1h']?.cc || 50;
          const euCC = stats['1h']?.cc || 50;

          let rippleImpact = 0;
          let gapImpact = 0;

          if (market.id === 'HK') {
            rippleImpact = (usCC - 50) * 0.4 + (euCC - 50) * 0.1;
            gapImpact = currentCC - usCC;
          } else if (market.id === 'EU') {
            rippleImpact = (hkCC - 50) * 0.5;
            gapImpact = currentCC - hkCC;
          } else if (market.id === 'US') {
            rippleImpact = (euCC - 50) * 0.6 + (usCC - 50) * 0.3;
            gapImpact = currentCC - euCC;
          }

          if (status === 'pre') { rippleImpact *= 1.5; gapImpact *= 1.2; }
          else if (status === 'closed') { rippleImpact *= 0.8; gapImpact *= 0.4; }

          const volBase = Math.abs(currentCC - 50) / 50 * 0.02 + 0.01;
          const rangeWidth = volBase * (1 + Math.abs(rippleImpact) / 100);
          const centerOffset = rippleImpact / 1000;
          const low = livePrice * (1 - rangeWidth + centerOffset);
          const high = livePrice * (1 + rangeWidth + centerOffset);

          const pitLow = pivot * market.pit[0];
          const pitHigh = pivot * market.pit[1];

          return (
            <div key={market.id} className="contents">
              {/* Left: Chronos Vision - Archmage */}
              <div className={cn(
                "lg:col-span-5 p-3 pt-6 flex flex-col justify-center space-y-2 transition-colors min-h-[110px] relative overflow-hidden",
                active ? "bg-emerald-500/[0.04]" : pre ? "bg-blue-500/[0.02]" : "bg-black",
                index === 2 && "hidden lg:flex"
              )}>
                {/* Row Label Badge */}
                <div className={cn(
                  "absolute top-0 left-0 px-2 py-0.5 text-[7px] font-mono font-bold uppercase z-10",
                  active ? "bg-emerald-500 text-black" : pre ? "bg-blue-500 text-white" : "bg-white/10 text-white/30"
                )}>
                  {rowLabel} {market.label}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className={cn("w-3 h-3", active ? "text-emerald-400" : "text-white/20")} />
                    <span className={cn("text-[10px] font-black uppercase tracking-widest", 
                      active ? "text-emerald-400" : pre ? "text-blue-400" : "text-white/40"
                    )}>時空預視 (Chronos Vision)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[7px] font-mono text-white/20 uppercase tracking-tighter">Archmage {market.id}</span>
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-[7px] text-white/30 font-mono uppercase mb-0.5 tracking-tighter">Prophecy Range ({market.id})</span>
                  <div className="flex items-center gap-2">
                     <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-sm">
                        <span className={cn("text-xs font-mono font-black tracking-tight", active ? "text-white font-bold" : "text-white/60")}>
                          ${low.toLocaleString(undefined, {maximumFractionDigits:0})} <span className="mx-1 text-white/20">/</span> ${high.toLocaleString(undefined, {maximumFractionDigits:0})}
                        </span>
                     </div>
                     {active && (
                       <div className="flex items-center gap-1">
                         <Sparkles className="w-2.5 h-2.5 text-emerald-400 animate-pulse" />
                         <span className="text-[7px] font-mono text-emerald-400 uppercase font-black">Sync Locked</span>
                       </div>
                     )}
                  </div>
                </div>

                <div className="flex items-start gap-2 bg-white/[0.02] p-2 rounded-sm border border-white/5">
                   <p className={cn("text-[8px] font-mono leading-relaxed", active ? "text-white/70" : "text-white/30")}>
                     {market.label}：時空脈動同步中。引力中心指向當前預視範圍。
                   </p>
                </div>
              </div>

              {/* Middle: Land of Return - Strategist */}
              <div className={cn(
                "lg:col-span-5 p-3 pt-6 flex flex-col justify-center space-y-2 transition-colors min-h-[110px] relative overflow-hidden",
                active ? "bg-orange-500/[0.04]" : pre ? "bg-blue-500/[0.02]" : "bg-black",
                index === 2 && "hidden lg:flex"
              )}>
                 <div className={cn(
                  "absolute top-0 left-0 px-2 py-0.5 text-[7px] font-mono font-bold uppercase z-10",
                  active ? "bg-orange-500 text-black" : pre ? "bg-blue-500 text-white" : "bg-white/10 text-white/30"
                )}>
                  {rowLabel} {market.label}
                </div>
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <Shield className={cn("w-3 h-3", active ? "text-orange-400" : "text-white/20")} />
                       <span className={cn("text-[10px] font-black uppercase tracking-widest", active ? "text-orange-400" : "text-white/40")}>回向之地 (Land of Return)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[7px] font-mono text-white/20 uppercase tracking-tighter">Strategist {market.id}</span>
                    </div>
                 </div>
                 <div className="flex flex-col">
                    <span className="text-[7px] text-white/30 font-mono uppercase mb-0.5 tracking-tighter">Golden Pit Window</span>
                    <div className="flex items-center gap-2">
                       <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-sm">
                          <span className={cn("text-xs font-mono font-black tracking-tight", active ? "text-white" : "text-white/60")}>
                            ${pitLow.toLocaleString(undefined, {maximumFractionDigits:0})} <span className="mx-1 text-white/20">/</span> ${pitHigh.toLocaleString(undefined, {maximumFractionDigits:0})}
                          </span>
                       </div>
                       {active && (
                         <div className="flex items-center gap-1">
                           <Zap className="w-2.5 h-2.5 text-orange-400 animate-pulse" />
                           <span className="text-[7px] font-mono text-orange-400 uppercase font-black">Entry Active</span>
                         </div>
                       )}
                    </div>
                 </div>
                 <div className="flex items-start gap-2 bg-white/[0.02] p-2 rounded-sm border border-white/5">
                    <p className={cn("text-[8px] font-mono leading-relaxed", active ? "text-white/70" : "text-white/30")}>
                      {market.strategy}
                    </p>
                 </div>
              </div>

              {/* Right: Dynamics (Merged Indicators) */}
              <div className={cn(
                "lg:col-span-2 p-3 pt-6 flex flex-col justify-center gap-3 border-x border-white/5",
                active ? "bg-white/[0.02]" : "bg-black/80",
                index === 2 && "hidden lg:flex"
              )}>
                <div className="space-y-1.5 group">
                   <div className="flex justify-between items-center text-[7px] font-mono text-white/30 uppercase tracking-tighter">
                      <span>Ripple Bias</span>
                      <span className={cn("font-bold text-[8px]", rippleImpact >= 0 ? "text-emerald-400" : "text-red-400")}>{rippleImpact >= 0 ? '+' : ''}{rippleImpact.toFixed(1)}%</span>
                   </div>
                   <div className="h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={cn("h-full transition-all duration-1000", rippleImpact >= 0 ? "bg-emerald-500" : "bg-red-500")}
                        style={{ width: `${Math.min(100, Math.abs(rippleImpact) * 4)}%`, marginLeft: rippleImpact >= 0 ? '50%' : 'auto', marginRight: rippleImpact < 0 ? '50%' : 'auto' }}
                      />
                   </div>
                </div>
                <div className="space-y-1.5 group">
                   <div className="flex justify-between items-center text-[7px] font-mono text-white/30 uppercase tracking-tighter">
                      <span>Gap Impact</span>
                      <span className={cn("font-bold text-[8px]", gapImpact >= 0 ? "text-emerald-400" : "text-red-400")}>{gapImpact >= 0 ? '+' : ''}{gapImpact.toFixed(1)}%</span>
                   </div>
                   <div className="h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={cn("h-full transition-all duration-1000", gapImpact >= 0 ? "bg-indigo-500" : "bg-orange-500")}
                        style={{ width: `${Math.min(100, Math.abs(gapImpact) * 4)}%`, marginLeft: gapImpact >= 0 ? '50%' : 'auto', marginRight: gapImpact < 0 ? '50%' : 'auto' }}
                      />
                   </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="bg-black p-1.5 px-4 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-2">
        <div className="flex items-center gap-4">
           <div className="flex items-center gap-1.5 text-[7px] font-mono text-white/20 uppercase">
             <div className="w-1 h-1 rounded-full bg-emerald-500/50" /> 時空同步已鎖定
           </div>
           <div className="flex items-center gap-1.5 text-[7px] font-mono text-white/20 uppercase">
             <div className="w-1 h-1 rounded-full bg-orange-500/50" /> 策略師回向啟動
           </div>
        </div>
        <div className="text-[7px] font-mono text-white/10 italic text-center md:text-right">
          * 此領域由大法師掌控預視，策略師主管回向支點。兩者能量在漣漪中心交匯。
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (e) {
      console.error("Login failed:", e);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Logout failed:", e);
    }
  };

  const [stats, setStats] = useState<Record<string, CCPStats | null>>({
    '1M': null,
    '1w': null,
    '1d': null,
    '4h': null,
    '1h': null,
    '30m': null,
    '15m': null,
    '5m': null,
  });
  const [history, setHistory] = useState<Record<string, MarketData[]>>({});
  const [ccHistory, setCcHistory] = useState<Record<string, CCPStats[]>>({});
  const [selectedTimeframe, setSelectedTimeframe] = useState('4h');
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [manualRealmId, setManualRealmId] = useState<string | null>(null);
  const [activeTier, setActiveTier] = useState<'DESTINY' | 'BATTLEFIELD' | 'TACTICAL'>('BATTLEFIELD');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reversalTimestamps, setReversalTimestamps] = useState<Record<string, number | null>>({});
  const [stressState, setStressState] = useState<Record<string, StressState>>(() => {
    try {
      const saved = localStorage.getItem('ccp_stress_state');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Combined Cloud Data Sync Effect
  useEffect(() => {
    if (user) {
      getUserSettings().then(cloudData => {
        if (cloudData) {
          console.log("Cloud Data Detected, syncing local state...");
          if (cloudData.lockedPivots) setLockedPivots(prev => ({ ...prev, ...cloudData.lockedPivots }));
          if (cloudData.sevenTypeAlarm) setSevenTypeAlarm(cloudData.sevenTypeAlarm);
          if (cloudData.stressState) setStressState(cloudData.stressState);
        }
      }).catch(console.error);
    }
  }, [user]);

  // Handle Daily Reset at 0:00 UTC
  useEffect(() => {
    const checkReset = () => {
      const now = new Date();
      const lastResetStr = localStorage.getItem('ccp_last_stress_reset');
      const lastReset = lastResetStr ? new Date(parseInt(lastResetStr)) : new Date(0);
      
      // Check if day has changed in UTC
      if (now.getUTCDate() !== lastReset.getUTCDate() || now.getUTCMonth() !== lastReset.getUTCMonth() || now.getUTCFullYear() !== lastReset.getUTCFullYear()) {
        console.log("0:00 UTC RESET: Resetting stress counters...");
        setStressState({}); // Wipe all counts
        localStorage.setItem('ccp_last_stress_reset', now.getTime().toString());
      }
    };

    checkReset();
    const interval = setInterval(checkReset, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  const [livePrice, setLivePrice] = useState<number>(68400); // More realistic starting point
  const [priceChange24h, setPriceChange24h] = useState<number>(0);
  const [liveCC, setLiveCC] = useState<number>(50);
  const [historicalStats, setHistoricalStats] = useState<Record<string, HistoricalCycleStats | null>>({});
  const [multiPeriodStats, setMultiPeriodStats] = useState<Record<string, MultiPeriodStats | null>>({});
  const [targetCycleStats, setTargetCycleStats] = useState<Record<string, TargetCycleStats | null>>({});
  const [reversalAnalytics, setReversalAnalytics] = useState<Record<string, ReversalAnalytics | null>>({});
  const [backtestResults, setBacktestResults] = useState<Record<string, BacktestResult | null>>({});

  const [hypothesisResults, setHypothesisResults] = useState<Record<string, { successRate: number, totalEvents: number, avgDropToBottom: number, avgDaysToRecovery: number } | null>>({});
  const [hourlyHistory, setHourlyHistory] = useState<HourlyStat[]>([]);
  const [rhythmStats, setRhythmStats] = useState<Record<string, RhythmStats | null>>({});
  const [middleZoneStats, setMiddleZoneStats] = useState<MiddleZoneStats | null>(null);
  const [pivotExtremeMemory, setPivotExtremeMemory] = useState<Record<string, { low: boolean, high: boolean, lastUpdate: number }>>({});
  const [logicMode, setLogicMode] = useState<'A' | 'B'>(() => {
    return (localStorage.getItem('ccp_logic_mode') as 'A' | 'B') || 'B';
  });

  useEffect(() => {
    localStorage.setItem('ccp_logic_mode', logicMode);
  }, [logicMode]);

  useEffect(() => {
    const newMemory = { ...pivotExtremeMemory };
    let changed = false;
    ['15m', '30m', '1h', '4h', '1d'].forEach(tf => {
      const cc = stats[tf]?.cc;
      if (cc === undefined || cc === null) return;
      const mem = newMemory[tf] || { low: false, high: false, lastUpdate: 0 };
      let updated = false;

      if (cc < 5) { // 觸發極低位
        if (!mem.low) { mem.low = true; updated = true; }
        mem.lastUpdate = Date.now();
      } else if (cc > 60 && mem.low) { // 回歸強勢區，重置記憶
        mem.low = false; updated = true;
      }
      
      if (cc > 95) { // 觸發極高位
        if (!mem.high) { mem.high = true; updated = true; }
        mem.lastUpdate = Date.now();
      } else if (cc < 40 && mem.high) { // 回歸弱勢區，重置記憶
        mem.high = false; updated = true;
      }

      if (updated) { newMemory[tf] = mem; changed = true; }
    });
    if (changed) setPivotExtremeMemory(newMemory);
  }, [stats]);

  const [extremeZoneStats, setExtremeZoneStats] = useState<ExtremeZoneStats | null>(null);
  const [marketDiagnosis, setMarketDiagnosis] = useState<MarketDiagnosis | null>(null);
  const [inertiaLookback, setInertiaLookback] = useState<number>(30);
  const [inertiaLookbackType, setInertiaLookbackType] = useState<'1M' | '3M' | '6M' | 'Custom'>('1M');
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [isTurboActive, setIsTurboActive] = useState(false);
  const [overdriveType, setOverdriveType] = useState<'TURBO' | 'PA'>('TURBO');
  const [investigationHistory, setInvestigationHistory] = useState<MarketData[]>([]);
  const [selectedMonitorTimeframe, setSelectedMonitorTimeframe] = useState('1h');
  const [selectedGravityTimeframe, setSelectedGravityTimeframe] = useState('4h');
  const [isCloudMode, setIsCloudMode] = useState<boolean>(() => {
    return localStorage.getItem('ccp_cloud_mode') === 'true';
  });
  const [lastBackupTime, setLastBackupTime] = useState<number | null>(null);

  // --- AUTO BACKUP LOGIC (Hourly Snapshot) ---
  useEffect(() => {
    if (Object.keys(stats).length === 0) return;

    const backupInterval = setInterval(() => {
      try {
        const backupData = {
          stats,
          history,
          timestamp: Date.now()
        };
        localStorage.setItem('ccp_vault_backup', JSON.stringify(backupData));
        setLastBackupTime(Date.now());
        console.log("[Archmage] Tactical Backup to Local Vault complete.");
      } catch (e) {
        console.warn("[Archmage] Backup overflow (Quota limit):", e);
      }
    }, 60 * 60 * 1000); // 1 Hour

    return () => clearInterval(backupInterval);
  }, [stats, history]);

  const loadFromBackup = () => {
    const saved = localStorage.getItem('ccp_vault_backup');
    if (saved) {
      try {
        const { stats: s, history: h, timestamp } = JSON.parse(saved);
        setStats(s);
        setHistory(h);
        setLastBackupTime(timestamp);
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  };

  const [signalState, setSignalState] = useState<Record<string, {
    mode: 'buy' | 'sell' | 'idle',
    phase: 1 | 2 | 3 | 0,
    lastOpenTime: number | null,
    lastCloseTime: number | null,
    triggerPrice: number | null,
    extremeVisited: 'low' | 'high' | null
  }>>({});

  // --- REALTIME THRUST (WARRIOR) LOGIC ENGINE ---
  useEffect(() => {
    if (!stats || Object.keys(stats).length === 0) return;

    const COOLING_PERIOD = 30 * 60 * 1000; // 30 Minutes
    const now = Date.now();
    const newSignalState = { ...signalState };
    let changed = false;

    Object.entries(stats).forEach(([tf, data]) => {
      if (!data) return;
      const pa = data.paCC;
      const current = newSignalState[tf] || { 
        mode: 'idle', 
        phase: 0,
        lastOpenTime: null, 
        lastCloseTime: null, 
        triggerPrice: null, 
        extremeVisited: null 
      };
      
      const inCooling = current.lastCloseTime && (now - current.lastCloseTime < COOLING_PERIOD);

      // 1. 偵測並記錄極端情緒
      if (pa <= 5 && current.extremeVisited !== 'low') {
        newSignalState[tf] = { ...current, extremeVisited: 'low' };
        changed = true;
      } else if (pa >= 95 && current.extremeVisited !== 'high') {
        newSignalState[tf] = { ...current, extremeVisited: 'high' };
        changed = true;
      }

      // 2. 觸發與階段轉化邏輯
      if (current.mode === 'idle' && !inCooling) {
        const extremeCheckBuy = logicMode === 'A' ? current.extremeVisited === 'low' : true;
        const extremeCheckSell = logicMode === 'A' ? current.extremeVisited === 'high' : true;

        // [Lamp 1] 戰略買入觸發 (優化位: PA < 20)
        if (extremeCheckBuy && pa <= 20) {
          newSignalState[tf] = { 
            ...current, 
            mode: 'buy', 
            phase: 1,
            lastOpenTime: now, 
            triggerPrice: data.price, 
            extremeVisited: null 
          };
          changed = true;
        }
        // [Lamp 3] 戰略沽出觸發 (優化位: PA > 85)
        else if (extremeCheckSell && pa >= 85) {
          newSignalState[tf] = { 
            ...current, 
            mode: 'sell', 
            phase: 3, 
            lastOpenTime: now, 
            triggerPrice: data.price, 
            extremeVisited: null 
          };
          changed = true;
        }
      } 
      else if (current.mode === 'buy') {
        // [Lamp 1 Persistence] 大於 70 才關閉
        if (pa >= 70) {
          newSignalState[tf] = { ...current, mode: 'idle', phase: 0, lastCloseTime: now };
          changed = true;
        }
      } 
      else if (current.mode === 'sell') {
        // [Lamp 3 Persistence] 沽空回補落點
        if (pa <= 30) {
          newSignalState[tf] = { ...current, mode: 'idle', phase: 0, lastCloseTime: now };
          changed = true;
        }
      }
    });

    if (changed) setSignalState(newSignalState);
  }, [stats]);
  useEffect(() => {
    if (!isCloudMode) return;
    
    console.log("Option A: Cloud Strategy syncing...");
    
    const unsub = subscribeToMarketStatus((statusUpdate: Record<string, CCPStats>) => {
      setStats(prev => ({ ...prev, ...statusUpdate }));
      setLoading(false);
      
      const current = statusUpdate[selectedTimeframe];
      if (current) {
        setLivePrice(current.price);
        setLiveCC(current.cc);
      }
    });

    return () => unsub();
  }, [isCloudMode, selectedTimeframe]);

  useEffect(() => {
    localStorage.setItem('ccp_cloud_mode', isCloudMode.toString());
  }, [isCloudMode]);

  
  // 7-Type Structural Alarm State
  const [sevenTypeAlarm, setSevenTypeAlarm] = useState<{ 
    active: boolean, 
    breachPrice: number | null, 
    lastAnchor: number | null, 
    alertTimeframe: string,
    triggeredAt: number | null,
    isConfirmed: boolean,
    neutralTouched: boolean
  }>(() => {
    const defaultState = { 
      active: false, 
      breachPrice: null, 
      lastAnchor: null, 
      alertTimeframe: '4h',
      triggeredAt: null,
      isConfirmed: false,
      neutralTouched: false
    };
    try {
      const saved = localStorage.getItem('ccp_seven_type_alarm');
      if (!saved) return defaultState;
      const parsed = JSON.parse(saved);
      return { ...defaultState, ...parsed }; // Merge to ensure new properties exist
    } catch (e) {
      return defaultState;
    }
  });

  const [greenLightFailures, setGreenLightFailures] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('ccp_green_light_failures');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [hourlyStructuralReports, setHourlyStructuralReports] = useState<{
    time: string;
    msg: string;
    type: 'report' | 'signal';
    status?: 'bull' | 'bear' | 'neutral';
    cc?: number;
  }[]>(() => {
    try {
      const saved = localStorage.getItem('ccp_hourly_structural_log');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('ccp_hourly_structural_log', JSON.stringify(hourlyStructuralReports));
  }, [hourlyStructuralReports]);

  const [logPage, setLogPage] = useState(0);
  const LOGS_PER_PAGE = 24; // One day of 1h logs

  // New state for Deployed Warriors
  const [deployedWarriors, setDeployedWarriors] = useState<Record<string, { 
    startTime: number, 
    startCC: number,
    startPrice: number,
    maxCCReached: number,
    status: 'ACTIVE' | 'IDLE' 
  }>>({});

  const toggleWarriorDeployment = (name: string) => {
    setDeployedWarriors(prev => {
      if (prev[name]) {
        const next = { ...prev };
        delete next[name];
        return next;
      }
      return {
        ...prev,
        [name]: {
          startTime: Date.now(),
          startCC: stats['1h']?.cc || 50,
          startPrice: stats['1h']?.price || 0,
          maxCCReached: stats['1h']?.cc || 50,
          status: 'ACTIVE'
        }
      };
    });
  };

const WARRIORS = [
  {
    name: '狩獵者-未來 (Hunter-Future)',
    desc: '',
    avgHolding: '約 2-3 天',
    weeklyStrikes: '1.2 - 1.8 次 / 週',
    buyConditions: { 
      large: { tf: '1h', val: 40 }, 
      small: { tf: '15m', val: 5 } 
    },
    sellConditions: { 
      large: { tf: '1h', val: 60 }, 
      small: { tf: '15m', val: 85 }  
    },
    color: 'cyan',
    keyThreshold: 24
  },
  {
    name: '狩獵者-極限 (Hunter-Extreme)',
    desc: '',
    avgHolding: '約 1-2 天',
    weeklyStrikes: '0.6 - 0.9 次 / 週',
    buyConditions: { 
      large: { tf: '1h', val: 30 }, 
      small: { tf: '15m', val: 5 } 
    },
    sellConditions: { 
      large: { tf: '1h', val: 60 }, // Stop Loss / Recovery
      small: { tf: '15m', val: 85 }  // Take Profit
    },
    color: 'indigo',
    keyThreshold: 18
  },
  {
    name: '狩獵者-獵光 (Hunter-Chaser)',
    desc: '',
    avgHolding: '約 6-12 小時',
    weeklyStrikes: '0.2 - 0.3 次 / 週',
    buyConditions: { 
      large: { tf: '1h', val: 10 }, 
      small: { tf: '15m', val: 5 } 
    },
    sellConditions: { 
      large: { tf: '1h', val: 60 }, // Stop Loss / Recovery
      small: { tf: '15m', val: 85 }  // Take Profit
    },
    color: 'emerald',
    keyThreshold: 12
  },
  { 
    name: '黃金盾 (Golden Shield)', 
    desc: '',
    avgHolding: '約 19 天',
    weeklyStrikes: '稀少 (極高權重)',
    buyConditions: { large: { tf: '1d', val: 30 }, small: { tf: '1h', val: 30 } },
    sellConditions: { large: { tf: '1d', val: 90 }, small: { tf: '1h', val: 90 } },
    color: 'yellow',
    keyThreshold: 72
  }
];

const ArchmageCouncil = ({ blessing, livePrice, stats, selectedTimeframe }: { blessing: ArchmageBlessing, livePrice: number, stats: any, selectedTimeframe: string }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  const getGlobalStrategy = () => {
    if (blessing.warning) return { label: "Void Defense (虛空防禦)", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" };
    if (blessing.gravityBeacon) return { label: "Gravity Capture (引力捕獲)", color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20" };
    if (blessing.isHolyResonance) return { label: "Holy Resonance (神聖共振)", color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" };
    return { label: "Starlight Scanning (星光掃描)", color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" };
  };

  const strategy = getGlobalStrategy();
  const gravityDist = blessing.gravityBeacon ? ((livePrice - blessing.gravityBeacon) / blessing.gravityBeacon) * 100 : 0;
  
  return (
    <div className="bg-[#050505] border border-white/10 rounded-sm relative overflow-hidden group shadow-2xl">
      {/* Background Scanning Animation */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#8b5cf6_0%,transparent_70%)] animate-pulse" />
      </div>

      {/* Top Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90">大法師觀星台 (The Archmage Council)</span>
          </div>
          <div className="h-3 w-px bg-white/20 mx-1" />
          <div className={cn("px-2 py-0.5 rounded-sm border flex items-center gap-2", strategy.bg, strategy.border)}>
            <div className={cn("w-1 h-1 rounded-full animate-ping", strategy.color.replace('text-', 'bg-'))} />
            <span className={cn("text-[9px] font-mono font-bold uppercase", strategy.color)}>{strategy.label}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[8px] font-mono text-white/30 uppercase">Oracle Confidence</span>
            <div className="w-24 h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${blessing.confidence}%` }}
                className="h-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]"
              />
            </div>
            <span className="text-[9px] font-mono text-purple-400 font-bold">{(blessing.confidence).toFixed(1)}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-white/5">
        {/* Left: Gravity Core */}
        <div className="lg:col-span-3 p-4 flex flex-col items-center justify-center bg-black/40 relative min-h-[160px]">
          <div className="relative w-28 h-28 flex items-center justify-center">
            {/* Outer rings */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-dashed border-white/10" 
            />
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              className="absolute inset-3 rounded-full border border-dotted border-purple-500/20" 
            />
            
            {/* Core Data */}
            <div className="flex flex-col items-center z-10">
              <span className="text-[8px] font-mono text-white/30 uppercase mb-1">Gravity Pull</span>
              <span className={cn("text-lg font-mono font-black tracking-tighter", gravityDist > 0 ? "text-emerald-400" : gravityDist < 0 ? "text-red-400" : "text-white/60")}>
                {gravityDist > 0 ? '+' : ''}{gravityDist.toFixed(2)}%
              </span>
              <div className="h-px w-8 bg-white/10 my-1" />
              <span className="text-[9px] font-mono text-white/50">${blessing.gravityBeacon?.toLocaleString() || '---'}</span>
            </div>

            {/* Pulsing Core */}
            <motion.div 
              animate={{ scale: [1, 1.15, 1], opacity: [0.05, 0.2, 0.05] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute inset-0 rounded-full bg-purple-500/5 blur-sm"
            />
          </div>
        </div>

        {/* Middle: Antenna Matrix */}
        <div className="lg:col-span-6 p-4 bg-black/20 grid grid-cols-2 gap-3 border-x border-white/5">
          {blessing.antennas.map((ant, i) => (
            <div key={i} className="bg-white/[0.02] border border-white/5 p-2 rounded-sm flex flex-col gap-1 relative overflow-hidden group/ant">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <Activity className={cn("w-3 h-3", ant.strength > 0.6 ? "text-purple-400" : "text-white/20")} />
                  <span className="text-[9px] font-mono text-white/60 uppercase font-bold">{ant.label}</span>
                </div>
                <span className={cn("text-[8px] font-mono", ant.strength > 0.7 ? "text-purple-400" : "text-white/30")}>
                  {ant.tf}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-white/40 truncate pr-2">{ant.status}</span>
                {ant.cc !== undefined && (
                  <span className={cn("text-[9px] font-mono font-bold", ant.cc > 80 ? "text-red-400" : ant.cc < 20 ? "text-emerald-400" : "text-blue-400")}>
                    CC {ant.cc.toFixed(1)}
                  </span>
                )}
              </div>
              <div className="h-[2px] bg-white/5 w-full rounded-full overflow-hidden mt-1">
                <div 
                  className={cn("h-full transition-all duration-1000", ant.strength > 0.8 ? "bg-purple-500 shadow-[0_0_4px_rgba(168,85,247,0.5)]" : "bg-white/20")} 
                  style={{ width: `${ant.strength * 100}%` }} 
                />
              </div>
            </div>
          ))}
        </div>

        {/* Right: Prophetic Insight */}
        <div className="lg:col-span-3 p-4 flex flex-col gap-3 bg-black/40">
           <div className="flex items-center gap-2 mb-1">
             <Waves className="w-3.5 h-3.5 text-blue-400" />
             <span className="text-[9px] font-black uppercase tracking-widest text-white/80 pr-1">時空矩陣 (Prophetic Insight)</span>
           </div>
           <div className="flex flex-col gap-2 flex-1">
             <div className="bg-white/[0.03] p-2 border border-white/5 rounded-sm">
               <div className="flex justify-between items-center mb-1">
                  <span className="text-[7px] font-mono text-white/30 uppercase">Price Center</span>
                  <div className={cn("w-1.5 h-1.5 rounded-full", blessing.confidence > 70 ? "bg-emerald-500" : "bg-yellow-500")} />
               </div>
               <div className="text-[11px] font-mono font-bold text-white/80">
                 {blessing.gravityBeacon ? `$${blessing.gravityBeacon.toLocaleString()}` : 'CALCULATING...'}
               </div>
             </div>
             <div className="bg-purple-500/[0.04] p-3 border border-purple-500/10 rounded-sm flex-1">
               <p className="text-[10px] font-mono text-purple-200/90 leading-relaxed italic">
                 "{blessing.msg}"
               </p>
             </div>
           </div>
        </div>
      </div>

      {/* Footer Meta */}
      <div className="bg-black border-t border-white/5 p-1 px-4 flex justify-between items-center bg-white/[0.01]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-[7px] font-mono text-white/20 uppercase">
             <Sparkles className="w-2.5 h-2.5" /> Synchronized Consensus
          </div>
          <div className="flex items-center gap-1.5 text-[7px] font-mono text-white/20 uppercase">
             <Target className="w-2.5 h-2.5" /> Beacon: {blessing.gravityBeacon ? `ARCHMAGE-SEC-${Math.floor(blessing.gravityBeacon % 1000)}` : 'NULL'}
          </div>
        </div>
        <div className="text-[7px] font-mono text-white/20 uppercase tracking-widest">
          Chronospace Oracle v1.5
        </div>
      </div>
    </div>
  );
};


  const [momentumConflict, setMomentumConflict] = useState<MomentumConflict | null>(null);
  const [cycleStats, setCycleStats] = useState<Record<string, CCCycleStats | null>>(() => {
    try {
      const saved = localStorage.getItem('ccp_cycle_stats');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('ccp_cycle_stats', JSON.stringify(cycleStats));
  }, [cycleStats]);

  const runDeepCycleScan = async (tf: string) => {
    setIsAnalyzing(true);
    setSignalLog(prev => [{
      time: new Date().toLocaleTimeString(),
      msg: `[${tf.toUpperCase()}] 啟動 3 年歷史週期深度回測... 正在抓取數據`,
      type: 'info' as const
    }, ...prev]);

    try {
      const limit = tf === '1h' ? 26000 : 7000;
      const remoteHistory = await fetchLongHistory('BTCUSDT', tf, limit);
      const results = analyzeCCCycleStats(remoteHistory);
      
      setCycleStats(prev => ({ ...prev, [tf]: results }));
      
      setSignalLog(prev => [{
        time: new Date().toLocaleTimeString(),
        msg: `[${tf.toUpperCase()}] 週期回測完成 - 共計 ${results.totalCycles} 次狀態切換`,
        type: 'success' as const
      }, ...prev]);
    } catch (e) {
      console.error(e);
      setSignalLog(prev => [{
        time: new Date().toLocaleTimeString(),
        msg: `[${tf.toUpperCase()}] 週期回測失敗: 網絡超時或 API 限制`,
        type: 'warn' as const
      }, ...prev]);
    } finally {
      setIsAnalyzing(false);
    }
  };
  const [lastFetchTimestamps, setLastFetchTimestamps] = useState<Record<string, number>>({});
  const [lockedPivots, setLockedPivots] = useState<Record<string, number | null>>(() => {
    try {
      const saved = localStorage.getItem('ccp_locked_pivots');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('ccp_locked_pivots', JSON.stringify(lockedPivots));
  }, [lockedPivots, user]);
  const [extremeMemory, setExtremeMemory] = useState<Record<string, boolean>>({});
  const [extremeCounters, setExtremeCounters] = useState<Record<string, number>>({});
  const [pivotLockCounts, setPivotLockCounts] = useState<Record<string, number>>({});
  const [rawStats, setRawStats] = useState<Record<string, CCPStats | null>>({});
  const [signalLog, setSignalLog] = useState<{time: string, msg: string, type: 'warn' | 'info' | 'success'}[]>(() => {
    try {
      const saved = localStorage.getItem('ccp_signal_log');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('ccp_signal_log', JSON.stringify(signalLog));
    
    // Auto-save significant signals to Firestore
    if (user && signalLog.length > 0 && isCloudEnabled()) {
      const topSignal = signalLog[0];
      if (topSignal.type === 'success' || topSignal.type === 'warn') {
        const lastSavedTime = localStorage.getItem('ccp_last_firestore_signal_time');
        // Only save if it's the newest signal AND we haven't saved in the last 10 minutes (redundancy guard)
        const lastSavedTimestamp = parseInt(localStorage.getItem('ccp_last_firestore_signal_timestamp') || '0');
        const now = Date.now();
        
        if (lastSavedTime !== topSignal.time && (now - lastSavedTimestamp > 600000)) {
          logMarketSignal({
            timestamp: new Date().toISOString(),
            type: 'reversal', 
            direction: topSignal.msg.includes('BULL') ? 'up' : topSignal.msg.includes('BEAR') ? 'down' : 'none',
            price: livePrice,
            cc: liveCC,
            timeframe: selectedTimeframe,
            message: topSignal.msg
          }).then(() => {
            localStorage.setItem('ccp_last_firestore_signal_time', topSignal.time);
            localStorage.setItem('ccp_last_firestore_signal_timestamp', now.toString());
          }).catch(console.error);
        }
      }
    }
  }, [signalLog, user, livePrice, liveCC, selectedTimeframe]);

  useEffect(() => {
    localStorage.setItem('ccp_seven_type_alarm', JSON.stringify(sevenTypeAlarm));
  }, [sevenTypeAlarm, user]);

  // --- CLOUD SYNC DEBOUNCE (Structural Changes Only) ---
  const lastSyncRef = useRef<string>('');
  
  useEffect(() => {
    if (!user || !isCloudEnabled()) return;
    
    // Define structural state for comparison
    const structuralPayload = {
      pivotsCount: Object.keys(lockedPivots).length,
      alarmActive: sevenTypeAlarm.active,
      alarmConfirmed: sevenTypeAlarm.isConfirmed,
      // Only sync if these high-level flags flip
      confirmedStresses: Object.values(stressState).flatMap(s => Object.values(s).map(v => v.confirmed))
    };

    const payloadString = JSON.stringify(structuralPayload);
    
    // Only proceed if structural data changed COMPARED to last successful sync
    if (payloadString === lastSyncRef.current) return;

    const handler = setTimeout(() => {
      saveUserSettings({ 
        stressState, 
        lockedPivots, 
        sevenTypeAlarm
      }).then(() => {
        lastSyncRef.current = payloadString;
      }).catch(err => {
        if (err.message.includes('Quota exceeded')) {
          console.warn("Firestore Quota Exceeded. Sync paused.");
        } else {
          console.error(err || 'Unknown sync error');
        }
      });
    }, 20000); // Increased to 20s for maximum quota efficiency

    return () => clearTimeout(handler);
  }, [stressState, lockedPivots, sevenTypeAlarm, user]);

  useEffect(() => {
    localStorage.setItem('ccp_green_light_failures', JSON.stringify(greenLightFailures));
  }, [greenLightFailures]);

  const [pressureContext, setPressureContext] = useState<Record<string, { 
    startTime: number, 
    type: 'top' | 'bottom',
    state: 'extreme' | 'countdown',
    anchorPrice?: number,
    anchorCC?: number,
    sensitivity?: number,
    initialVelocity?: number
  } | null>>(() => {
    try {
      const saved = localStorage.getItem('ccp_pressure_context');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('ccp_pressure_context', JSON.stringify(pressureContext));
  }, [pressureContext]);

  const [blowThroughContext, setBlowThroughContext] = useState<Record<string, { active: boolean, type: 'top' | 'bottom' } | null>>({});
  const [reversalFailureCount, setReversalFailureCount] = useState<Record<string, number>>({});

  // Monitor Stress Signals
  useEffect(() => {
    const current = stats[selectedTimeframe];
    if (!current) return;

    setStressState(prev => {
      const newState = { ...prev };
      const currentStress = newState[selectedTimeframe] ? { ...newState[selectedTimeframe] } : {
        superPower: { ...DEFAULT_STRESS_SIGNAL },
        divergence: { ...DEFAULT_STRESS_SIGNAL },
        vacuum: { ...DEFAULT_STRESS_SIGNAL },
        reversal: { ...DEFAULT_STRESS_SIGNAL },
        momentumSupply: 100,
        isExhaustedBounce: false
      };

      // Helper to update signal
      const updateSignal = (sigKey: 'superPower' | 'divergence' | 'vacuum' | 'reversal', isActive: boolean, type: 'up' | 'down' | 'none') => {
        const sig = { ...currentStress[sigKey] };
        if (isActive) {
          if (!sig.active) {
            sig.count += 1;
            sig.lastTriggered = Date.now();
          }
          sig.active = true;
          sig.type = type;
        } else {
          sig.active = false;
        }
        currentStress[sigKey] = sig;
      };

      // 1. Super Power
      const isSuperUp = current.cc > 99 && current.velocity > 0.8;
      const isSuperDown = current.cc < 1 && current.velocity < -0.8;
      updateSignal('superPower', isSuperUp || isSuperDown, isSuperUp ? 'up' : isSuperDown ? 'down' : 'none');

      // 2. Divergence
      const isBearDiv = current.isDivergent && current.cc > 70;
      const isBullDiv = current.isDivergent && current.cc < 30;
      updateSignal('divergence', isBearDiv || isBullDiv, isBearDiv ? 'up' : isBullDiv ? 'down' : 'none');

      // 3. Vacuum
      const isVac = marketDiagnosis?.inertiaMap?.isVacuum;
      const vacType = marketDiagnosis?.inertiaMap?.mode === 'up' ? 'up' : 'down';
      updateSignal('vacuum', !!isVac, isVac ? vacType : 'none');

      // 4. Reversal
      const isRev = current.isPressing || !!pressureContext[selectedTimeframe];
      const revType = (pressureContext[selectedTimeframe]?.type === 'top' || current.cc > 50) ? 'up' : 'down';
      updateSignal('reversal', isRev, isRev ? revType : 'none');

      // 5. Sync Metrics from Stats
      currentStress.momentumSupply = current.momentumSupply;
      currentStress.isExhaustedBounce = current.isExhaustedBounce;

      // Auto Confirm if count >= 12 (Sync with StressTerminal UI)
      (['superPower', 'divergence', 'vacuum', 'reversal'] as const).forEach(key => {
        const sig = currentStress[key];
        if (sig && sig.count >= 12) sig.confirmed = true;
      });

      newState[selectedTimeframe] = currentStress;
      return newState;
    });
  }, [stats, selectedTimeframe, marketDiagnosis, pressureContext]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const extremeMilestones = useMemo(() => {
    if (hourlyHistory.length === 0) return null;
    
    let lastHighIdx = -1;
    let lastLowIdx = -1;
    
    for (let i = hourlyHistory.length - 1; i >= 0; i--) {
      if (lastHighIdx === -1 && hourlyHistory[i].cc >= 90) {
        lastHighIdx = i;
      }
      if (lastLowIdx === -1 && hourlyHistory[i].cc <= 10) {
        lastLowIdx = i;
      }
      if (lastHighIdx !== -1 && lastLowIdx !== -1) break;
    }
    
    return {
      high: lastHighIdx !== -1 ? { 
        ...hourlyHistory[lastHighIdx], 
        page: Math.floor((hourlyHistory.length - 1 - lastHighIdx) / LOGS_PER_PAGE) 
      } : null,
      low: lastLowIdx !== -1 ? { 
        ...hourlyHistory[lastLowIdx], 
        page: Math.floor((hourlyHistory.length - 1 - lastLowIdx) / LOGS_PER_PAGE) 
      } : null
    };
  }, [hourlyHistory]);

  const cycleProgress = useMemo(() => {
    const h = history['1h'] || [];
    if (h.length === 0) return null;
    
    let elapsedSince90: number | null = null;
    let elapsedSince50: number | null = null;

    const stats1h = cycleStats['1h'];
    const currentMarketTime = new Date(h[h.length - 1].time).getTime();

    // 1. Calculate from Deep Scan Timestamps (Global context)
    if (stats1h) {
      if (stats1h.lastExtremeTime) {
        const lastTime = typeof stats1h.lastExtremeTime === 'string' 
          ? new Date(stats1h.lastExtremeTime).getTime() 
          : stats1h.lastExtremeTime;
        elapsedSince90 = Math.floor((currentMarketTime - lastTime) / (1000 * 60 * 60));
      }
      if (stats1h.lastNeutralTime) {
        const lastTime = typeof stats1h.lastNeutralTime === 'string' 
          ? new Date(stats1h.lastNeutralTime).getTime() 
          : stats1h.lastNeutralTime;
        elapsedSince50 = Math.floor((currentMarketTime - lastTime) / (1000 * 60 * 60));
      }
    }

    // 2. Scan Local Buffer for the most recent transitions
    let lastLocal90 = -1;
    let lastLocal50 = -1;
    
    for (let i = h.length - 1; i >= Math.max(0, h.length - 300); i--) {
      const sub = h.slice(Math.max(0, i - 49), i + 1).map(k => k.close);
      if (sub.length < 50) continue;
      const cc = getCC(sub);
      if (cc >= 90 && lastLocal90 === -1) lastLocal90 = i;
      if (cc <= 50.5 && cc >= 49.5 && lastLocal50 === -1) lastLocal50 = i;
      if (lastLocal90 !== -1 && lastLocal50 !== -1) break;
    }
    
    // Override with buffer if the event is more recent
    if (lastLocal90 !== -1) {
      const dist = h.length - 1 - lastLocal90;
      if (elapsedSince90 === null || dist < elapsedSince90) elapsedSince90 = dist;
    }
    if (lastLocal50 !== -1) {
      const dist = h.length - 1 - lastLocal50;
      if (elapsedSince50 === null || dist < elapsedSince50) elapsedSince50 = dist;
    }

    return { elapsedSince90, elapsedSince50 };
  }, [history, cycleStats]);

  const isFractalDivergent = useMemo(() => {
    const current = stats[selectedTimeframe];
    if (!current || selectedTimeframe === '30m') return false;
    
    // Check if any lower timeframe has hit CC < 50 while current is still > 80
    const lowerTfs = TIMEFRAMES.slice(0, TIMEFRAMES.findIndex(t => t.value === selectedTimeframe));
    return current.cc > 80 && lowerTfs.some(tf => stats[tf.value] && stats[tf.value]!.cc < 50);
  }, [stats, selectedTimeframe]);

  const [traditionalPivot, setTraditionalPivot] = useState<number | null>(null);
  const [dailyHistory, setDailyHistory] = useState<MarketData[]>([]);

  useEffect(() => {
    const fetchDaily = async () => {
      try {
        const d = await fetchLongHistory('BTCUSDT', '1d', 250);
        setDailyHistory(d);
        const zone = identifyTraditionalBuyZone(d);
        if (zone) setTraditionalPivot(zone);
      } catch (err) {
        console.error("Daily history fetch error:", err);
      }
    };
    fetchDaily();
  }, []);
  const momentumInsight = useMemo(() => {
    return null; // Logic Monitor (Heartbeat) info signal hidden as requested
  }, []);


  const runInvestigation = async () => {
    setIsInvestigating(true);
    try {
      // 3 years of daily data is ~1095 klines
      const klines = await fetchLongHistory('BTCUSDT', '1d', 1095);
      if (klines.length > 0) {
        const mzStats = analyzeMiddleZone(klines);
        const ezStats = analyzeExtremeZones(klines);
        setMiddleZoneStats(mzStats);
        setExtremeZoneStats(ezStats);
        setInvestigationHistory(klines);
      }
    } catch (e) {
      console.error("Investigation failed", e);
    } finally {
      setIsInvestigating(false);
    }
  };

  const fetchData = async () => {
    if (isAnalyzing) return; 
    
    setIsAnalyzing(true);
    try {
      const newStats: Record<string, CCPStats | null> = {};
      const newHistory: Record<string, MarketData[]> = {};
      const newCcHistory: Record<string, CCPStats[]> = {};
      const newHistoricalStats: Record<string, HistoricalCycleStats | null> = {};
      const newMultiPeriodStats: Record<string, MultiPeriodStats | null> = {};
      const newReversalAnalytics: Record<string, ReversalAnalytics | null> = {};
      const newBacktestResults: Record<string, BacktestResult | null> = {};
      const newFetchTimestamps: Record<string, number> = { ...lastFetchTimestamps };
      const newRawStats: Record<string, CCPStats | null> = {};
      const newLockedPivots: Record<string, number | null> = { ...lockedPivots };
      const newExtremeMemory: Record<string, boolean> = { ...extremeMemory };
      const newExtremeCounters: Record<string, number> = { ...extremeCounters };
      const newPivotLockCounts: Record<string, number> = { ...pivotLockCounts };
      const newTargetCycleStats: Record<string, TargetCycleStats> = {};
      const newHypothesisResults: Record<string, { successRate: number, totalEvents: number, avgDropToBottom: number, avgDaysToRecovery: number } | null> = {};
      const newPressureContext: Record<string, { 
        startTime: number, 
        type: 'top' | 'bottom',
        state: 'extreme' | 'countdown',
        anchorPrice?: number,
        anchorCC?: number,
        sensitivity?: number,
        initialVelocity?: number
      } | null> = { ...pressureContext };
      const newReversalTimestamps: Record<string, number | null> = { ...reversalTimestamps };
      const logsToAdd: {time: string, msg: string, type: 'warn' | 'info' | 'success'}[] = [];
      const structuralLogsToAdd: {
        time: string;
        msg: string;
        type: 'signal' | 'report';
        cc: number;
        status?: 'bull' | 'bear' | 'neutral';
      }[] = [];
      let successCount = 0;

      // 1. Fetch common data
      const monthlyKlines = await fetchKlines('BTCUSDT', '1M', 24);
      
      // Parallelize fetching
      const fetchPromises = TIMEFRAMES.map(async (tf) => {
        // Optimization: In cloud mode, only fetch 50 candles to update the chart's edge
        let limit = (tf.value === selectedTimeframe) ? 1000 : 200;
        if (isCloudMode && history[tf.value]?.length > 0) {
           limit = 50; 
        }
        if (['1h', '4h'].includes(tf.value) && limit < 500 && !isCloudMode) limit = 500;
        
        try {
          const klines = await fetchLongHistory('BTCUSDT', tf.value, limit);
          return { tf: tf.value, klines };
        } catch (err) {
          console.warn(`[Local] ${tf.label} fetch failed:`, err.message);
          return { tf: tf.value, klines: [] };
        }
      });

      const fetchResults = await Promise.all(fetchPromises);
      
      fetchResults.forEach(res => {
        if (res.klines.length > 0) {
          if (isCloudMode && history[res.tf]?.length > 0) {
            // MERGE: Keep existing history, only add new candles
            const existing = history[res.tf];
            const lastTime = existing[existing.length - 1].time;
            const newCandles = res.klines.filter(k => k.time > lastTime);
            if (newCandles.length > 0) {
              const merged = [...existing, ...newCandles].slice(-1200);
              newHistory[res.tf] = merged;
            } else {
              // Just update the last candle if price changed
              const lastCandle = res.klines[res.klines.length - 1];
              const updated = [...existing];
              updated[updated.length - 1] = lastCandle;
              newHistory[res.tf] = updated;
            }
          } else {
            newHistory[res.tf] = res.klines;
          }
        }
      });

      for (const tf of TIMEFRAMES) {
        const klines = newHistory[tf.value];
        if (klines && klines.length > 0) {
          const stat = { ...calculateCCP(klines, tf.value), lastUpdated: Date.now() };
          const rawStat = stat;
          newStats[tf.value] = stat;
          newRawStats[tf.value] = stat;
          
          if (tf.value === '1h') {
            const now = Date.now();
            const lookbackDays = 30;
            const lookbackMs = lookbackDays * 24 * 60 * 60 * 1000;
            const filteredHistory = klines.filter(k => k.time >= (now - lookbackMs));
            setHourlyHistory(calculateHourlyHistory(filteredHistory));
          }
          
          // Check for Green Light Failure
          const prevStat = stats[tf.value];
          if (prevStat) {
            const wasLowGreen = prevStat.cc < 25 && prevStat.isBrake && prevStat.velocity < 0;
            const wasHighGreen = prevStat.cc > 80 && prevStat.isBrake && prevStat.velocity > 0;
            
            const failedLow = wasLowGreen && stat.cc < prevStat.cc && stat.cc < 5;
            const failedHigh = wasHighGreen && stat.cc > prevStat.cc && stat.cc > 95;
            
            if (failedLow || failedHigh) {
              setGreenLightFailures(prev => ({
                ...prev,
                [tf.value]: (prev[tf.value] || 0) + 1
              }));
              setSignalLog(prev => [{
                time: new Date().toLocaleTimeString(),
                msg: `[${tf.label}] GREEN LIGHT FAILURE DETECTED - Momentum Breakthrough`,
                type: 'warn' as const
              }, ...prev].slice(0, 50));
            }
          }

          newStats[tf.value] = stat;
          newHistory[tf.value] = klines;
          
          // OPTIMIZATION: Only run heavy sequence calculation for ACTIVE timeframe (for chart)
          if (tf.value === selectedTimeframe) {
            newCcHistory[tf.value] = calculateCCPSequence(klines);
          } else {
            // Placeholder or mini-sequence for background
            newCcHistory[tf.value] = [stat];
          }
          newFetchTimestamps[tf.value] = Date.now();

          // PIVOT INITIALIZATION (Historcial Scan if not already locked)
          if (!newLockedPivots[tf.value]) {
            const historicalPivot = identifyHistoricalPivot(klines);
            if (historicalPivot) {
              newLockedPivots[tf.value] = historicalPivot;
              const msg = `[${tf.label}] 歷史數據標定成功 - 找到有效黃金支點: $${historicalPivot.toFixed(1)}`;
              logsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg,
                type: 'info'
              });
              structuralLogsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg,
                type: 'signal',
                cc: stat.cc
              });
            }
          }

          // PIVOT LOCKING LOGIC (Constitutional Core: Stabilize the Master Anchor)
          const currentRawCC = stat.cc;
          const isExtreme = currentRawCC < 5 || currentRawCC > 95;

          if (isExtreme) {
            newExtremeMemory[tf.value] = true;
            newExtremeCounters[tf.value] = (newExtremeCounters[tf.value] || 0) + 1;
          } else {
            // Only reset counter if we leave the extreme zone
            newExtremeCounters[tf.value] = 0;
          }

          if (newExtremeMemory[tf.value] && currentRawCC >= 40 && currentRawCC <= 60) {
            newLockedPivots[tf.value] = stat.price; // Lock the "Emotional Pivot"
            newPivotLockCounts[tf.value] = 0; // Reset age on new lock
            newExtremeMemory[tf.value] = false; // Reset memory
            newExtremeCounters[tf.value] = 0;
            const logMsg = `[${tf.label}] 情緒支點鎖定 - STRUCTURAL ANCHOR LOCKED: $${stat.price.toFixed(1)}`;
            logsToAdd.push({
              time: new Date().toLocaleTimeString(),
              msg: logMsg,
              type: 'success'
            });
            structuralLogsToAdd.push({
              time: new Date().toLocaleTimeString(),
              msg: logMsg,
              type: 'signal',
              cc: stat.cc
            });
          }

          // Blow Through Check & Time Decay
          if (newLockedPivots[tf.value]) {
            newPivotLockCounts[tf.value] = (newPivotLockCounts[tf.value] || 0) + 1;
            
            const dev = Math.abs(stat.price - newLockedPivots[tf.value]) / newLockedPivots[tf.value];
            const isPersistentExtreme = newExtremeCounters[tf.value] > 24;
            const isTimeDecayed = newPivotLockCounts[tf.value] > 48;

            if (dev > 0.038 || isPersistentExtreme || isTimeDecayed) {
               const reason = isTimeDecayed ? '時間衰減 (48週期鎖定上限)' : (isPersistentExtreme ? '極端情緒過久' : '物理解耦/價格大幅偏離');
               newLockedPivots[tf.value] = null; // Force find new pivot
               newPivotLockCounts[tf.value] = 0;
               newExtremeMemory[tf.value] = false;
               newExtremeCounters[tf.value] = 0;
               const msg = `[${tf.label}] 支點解除 (${reason}) - 重新尋找重心`;
               logsToAdd.push({
                 time: new Date().toLocaleTimeString(),
                 msg,
                 type: 'warn'
               });
               structuralLogsToAdd.push({
                 time: new Date().toLocaleTimeString(),
                 msg,
                 type: 'signal',
                 cc: stat.cc
               });
            }
          }

          // --- HEAVY ANALYTICS: Only run for the SELECTED timeframe to save CPU ---
          if (tf.value === selectedTimeframe) {
            newHistoricalStats[tf.value] = analyzeHistoricalCycles(klines);
            newMultiPeriodStats[tf.value] = await calculateMultiPeriodStats(klines, tf.value, monthlyKlines);
            newReversalAnalytics[tf.value] = calculateReversalAnalytics(klines, tf.value);
            newBacktestResults[tf.value] = runBacktest(klines, tf.value);
            newHypothesisResults[tf.value] = validateHypothesis(klines);
          }
          
          
          // 7-Type Alarm Logic (Structural Breach & Reconstruction)
          if (tf.value === sevenTypeAlarm.alertTimeframe) {
            // Use lockedPivot as primary watershed if it exists, fallback to range middle
            const watershed = lockedPivots[tf.value] || (stat.rangeMax + stat.rangeMin) / 2;
            const now = Date.now();
            
            // 1. Detection: Breach Trigger (Price must drop below watershed with 0.5% buffer to avoid noise)
            const isBreached = stat.price < (watershed * 0.995);
            
            if (!sevenTypeAlarm.active && isBreached) {
              setSevenTypeAlarm(prev => ({
                ...prev,
                active: true,
                breachPrice: stat.price,
                lastAnchor: watershed,
                triggeredAt: now,
                isConfirmed: false,
                neutralTouched: false 
              }));
              logsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg: `[${tf.label}] 結構性坍塌！價格跌穿防城河支點 ($${watershed.toFixed(0)})`,
                type: 'warn'
              });
            }
            
            // 2. Monitoring: Track Reconstruction (CC returned to Neutral 40-60)
            if (sevenTypeAlarm.active && stat.cc >= 40 && stat.cc <= 60) {
              if (!sevenTypeAlarm.neutralTouched) {
                setSevenTypeAlarm(prev => ({ ...prev, neutralTouched: true }));
                logsToAdd.push({
                  time: new Date().toLocaleTimeString(),
                  msg: `[${tf.label}] 情緒重組中 - CC 已回歸中性區`,
                  type: 'success'
                });
              }
            }

            // 3. Resolution: Logic for "Reconstruction Complete"
            const deviation = Math.abs(stat.price - watershed) / watershed;
            const isStable = deviation < 0.03; // Slightly relaxed stability
            const isRecovered = stat.price >= watershed;
            
            // Auto-clear logic: 
            // - Must be recovered (price >= watershed)
            // - Must have touched neutral CC since breach
            // - Must be stable OR significantly recovered (safely above)
            const recoveryConfirmed = isRecovered && sevenTypeAlarm.neutralTouched && (isStable || stat.cc > 55);

            if (sevenTypeAlarm.active && recoveryConfirmed) {
              setSevenTypeAlarm(prev => ({ 
                ...prev, 
                active: false, 
                triggeredAt: null,
                isConfirmed: false,
                neutralTouched: false
              }));
              logsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg: `[${tf.label}] 結構重組完成 - 價格已收復防城河並對齊引力。`,
                type: 'success'
              });
            } else if (sevenTypeAlarm.active && sevenTypeAlarm.lastAnchor !== watershed) {
              setSevenTypeAlarm(prev => ({ ...prev, lastAnchor: watershed }));
            }
          }

          // RECONSTRUCTION LOGIC
          if (!newPressureContext[tf.value]) {
            const historicalPressure = findLastActivePressure(klines);
            if (historicalPressure) {
              newPressureContext[tf.value] = historicalPressure;
            }
          }

          successCount++;

          // --- New Logic: Unified Live Signal Status ---
          // 1. Updated Pressure Condition (Zonated Activation Thresholds)
          const isTactical = ['5m', '15m', '30m'].includes(tf.value);
          const isBattlefield = ['1h', '4h', '1d'].includes(tf.value);
          // const isDestiny = ['1w', '1M'].includes(tf.value);

          const highThresh = isTactical ? 92 : (isBattlefield ? 82 : 72);
          const lowThresh = isTactical ? 8 : (isBattlefield ? 18 : 28);

          const isHighPressure = stat.cc > highThresh;
          const isLowPressure = stat.cc < lowThresh;
          
          // Inject user-defined pressure into stat
          stat.isPressing = (isHighPressure || isLowPressure) && rawStat.isBrake;

          const currentCtx = newPressureContext[tf.value];
          
          // 1. Enter Extreme Zone
          if (isHighPressure && (!currentCtx || currentCtx.type !== 'top')) {
            newPressureContext[tf.value] = { startTime: Date.now(), type: 'top', state: 'extreme' };
          } else if (isLowPressure && (!currentCtx || currentCtx.type !== 'bottom')) {
            newPressureContext[tf.value] = { startTime: Date.now(), type: 'bottom', state: 'extreme' };
          }

          // 2. Trigger Countdown (Leaving Extreme Zone)
          if (currentCtx && currentCtx.state === 'extreme') {
            const leavingTop = currentCtx.type === 'top' && stat.cc <= highThresh && stat.cc > 50;
            const leavingBottom = currentCtx.type === 'bottom' && stat.cc >= lowThresh && stat.cc < 50;

            if (leavingTop || leavingBottom) {
              // Calculate sensitivity using last few klines to be stable
              let sens = 50; 
              if (klines.length > 5) {
                const k1 = klines[klines.length - 1];
                const k5 = klines[klines.length - 5];
                const pDiff = Math.abs(k1.close - k5.close);
                // Simple estimate of CC change over 5 periods
                const ccDiff = Math.max(1, Math.abs(stat.cc - (stats[tf.value]?.cc || stat.cc - 2))); 
                sens = pDiff / ccDiff;
                if (sens < 1 || sens > 5000) sens = 100;
              }

              newPressureContext[tf.value] = { 
                startTime: Date.now(),
                type: currentCtx.type,
                state: 'countdown',
                anchorPrice: livePrice,
                anchorCC: stat.cc,
                sensitivity: sens,
                initialVelocity: stat.velocity
              };
            }
          }

          // 3. Close Conditions
          if (currentCtx && currentCtx.state === 'countdown') {
            const reachedNeutral = (currentCtx.type === 'top' && stat.cc <= 50) || 
                                 (currentCtx.type === 'bottom' && stat.cc >= 50);
            
            // "大反彈/大回調" check
            const counterMovement = (currentCtx.type === 'top' && stat.velocity > 1.5) || 
                                   (currentCtx.type === 'bottom' && stat.velocity < -1.5);
            
            if (reachedNeutral || counterMovement) {
              newPressureContext[tf.value] = null;
            }
          }

          // 2. Blow Through & Reversal Lifecycle
          let isBlowThroughActive = stat.isBlowThrough;
          const currentBlowType = blowThroughContext[tf.value]?.type;

          if (isBlowThroughActive !== !!blowThroughContext[tf.value]?.active) {
            setBlowThroughContext(prev => ({
              ...prev,
              [tf.value]: isBlowThroughActive ? { active: true, type: stat.velocity > 0 ? 'top' : 'bottom' } : null
            }));
            
            if (isBlowThroughActive) {
              logsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg: `[${tf.label}] BLOW THROUGH DETECTED - 強力物理穿透 (V>5.0/A>15%)`,
                type: 'warn'
              });
            }
          }

          let currentReversalActive = stat.state === 'Reversal';

          // Restart Reversal after Blow Through weakens
          if (!isBlowThroughActive && currentBlowType) {
             const recovering = (currentBlowType === 'bottom' && stat.cc > 0 && stat.velocity > 0 && !stat.isBrake) ||
                                (currentBlowType === 'top' && stat.cc < 100 && stat.velocity < 0 && !stat.isBrake);
             if (recovering) {
               currentReversalActive = true; // Force restart
             }
          }

          if (currentReversalActive) {
            newReversalTimestamps[tf.value] = newReversalTimestamps[tf.value] || Date.now();
          } else {
            newReversalTimestamps[tf.value] = null;
          }

          if (tf.value === selectedTimeframe) {
            const lastLog = signalLog[0];
            
            // Raw Monitoring Log (Bypass 7-Style structural filter completely)
            // 1. CC 50 Pivot Light (The "Golden" Moment)
            if (Math.abs(stat.cc - 50) < 1.0 && (!lastLog || !lastLog.msg.includes('CC50'))) {
              // This is handled by the Locking logic above as well, but we keep it for general CC50 pulses
              if (!newLockedPivots[tf.value]) {
                const msg = `[${tf.label}] RAW CC50 LIGHT - Structural Pivot Detected (Unfiltered)`;
                logsToAdd.push({
                  time: new Date().toLocaleTimeString(),
                  msg,
                  type: 'success'
                });
                structuralLogsToAdd.push({
                  time: new Date().toLocaleTimeString(),
                  msg,
                  type: 'signal',
                  cc: stat.cc
                });
              }
            }

            if (rawStat.isPressing && (!lastLog || !lastLog.msg.includes('PRESSURE'))) {
              const msg = `[${tf.label}] PRESSURE SIGNAL (RAW) - Stalling at ${stat.cc.toFixed(1)}`;
              logsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg,
                type: 'warn'
              });
              structuralLogsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg,
                type: 'signal',
                cc: stat.cc
              });
            }
            if (currentReversalActive && (!lastLog || !lastLog.msg.includes('REVERSAL'))) {
              const msg = `[${tf.label}] REVERSAL DETECTED (RAW) - Momentum Shift`;
              logsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg,
                type: 'success'
              });
              structuralLogsToAdd.push({
                time: new Date().toLocaleTimeString(),
                msg,
                type: 'signal',
                cc: stat.cc
              });
            }
          }
        }
      }

      if (successCount === 0) {
        setError("Failed to fetch market data. Please check your connection.");
      } else {
        setError(null);
      }

      setStats(newStats);
      setRawStats(newRawStats);
      setLockedPivots(newLockedPivots);
      setExtremeMemory(newExtremeMemory);
      setExtremeCounters(newExtremeCounters);
      setPivotLockCounts(newPivotLockCounts);
      setTargetCycleStats(prev => ({ ...prev, ...newTargetCycleStats }));
      setHistory(prev => ({ ...prev, ...newHistory }));
      setStats(prev => ({ ...prev, ...newStats }));
      setCcHistory(prev => ({ ...prev, ...newCcHistory }));
      setLastFetchTimestamps(prev => ({ ...prev, ...newFetchTimestamps }));
      setHistoricalStats(prev => ({ ...prev, ...newHistoricalStats }));
      setMultiPeriodStats(prev => ({ ...prev, ...newMultiPeriodStats }));
      setReversalAnalytics(prev => ({ ...prev, ...newReversalAnalytics }));
      setReversalTimestamps(prev => ({ ...prev, ...newReversalTimestamps }));
      setBacktestResults(prev => ({ ...prev, ...newBacktestResults }));
      setHypothesisResults(prev => ({ ...prev, ...newHypothesisResults }));
      setMomentumConflict(calculateMomentumConflict(newStats));
      setPressureContext(newPressureContext);
      
      if (logsToAdd.length > 0) {
        setSignalLog(prev => [...logsToAdd, ...prev].slice(0, 100));
      }

      // 4H Hourly Structural Report Logic
      const now = new Date();
      const currentHour = now.getHours();
      const lastReportHourString = localStorage.getItem('ccp_last_structural_report_hour');
      const lastReportHour = lastReportHourString ? parseInt(lastReportHourString) : -1;

      let finalStructuralLogs = [...structuralLogsToAdd];

      if (currentHour !== lastReportHour && newStats['4h']) {
        const s4h = newStats['4h'];
        finalStructuralLogs.push({
          time: now.toLocaleTimeString(),
          msg: `[4H] Hourly Structural Snapshot: ${s4h.state.toUpperCase()} (CC: ${s4h.cc.toFixed(1)}) - ${s4h.cc > 50 ? 'Physical Pivot Maintained' : 'Gravity Pressure Increasing'}`,
          type: 'report',
          status: s4h.cc > 55 ? 'bull' as const : s4h.cc < 45 ? 'bear' as const : 'neutral' as const,
          cc: s4h.cc
        });
        localStorage.setItem('ccp_last_structural_report_hour', currentHour.toString());
      }

      if (finalStructuralLogs.length > 0) {
        setHourlyStructuralReports(prev => [...finalStructuralLogs.reverse(), ...prev].slice(0, 48));
        
        // Background Save to Firestore if authenticated
        // THRIFTY LOGGING: Only save the hourly report if it's the one triggered by the hour change
        if (auth.currentUser && currentHour !== lastReportHour && isCloudEnabled()) {
          const currentBtcPrice = newStats['1h']?.price || livePrice || 0;
          const s4h = newStats['4h'];
          if (s4h) {
            saveHourlyLog({
              timestamp: new Date().toISOString(),
              price: currentBtcPrice,
              cc: s4h.cc,
              state: `Hourly Snapshot: ${s4h.state.toUpperCase()}`,
              timeframe: '4h'
            }).catch(console.error);
          }
        }
      }
      
      const newRhythmStats: Record<string, RhythmStats | null> = {};
      for (const tf of TIMEFRAMES) {
        if (newStats[tf.value]) {
          newRhythmStats[tf.value] = analyzeRhythm(newStats, tf.value);
        }
      }
      setRhythmStats(newRhythmStats);
      
      const ticker = await fetch24hTicker('BTCUSDT');
      if (ticker) {
        setPriceChange24h(ticker.priceChangePercent);
      }

      if (newStats[selectedTimeframe]) {
        setLivePrice(newStats[selectedTimeframe]!.price);
        setLiveCC(newStats[selectedTimeframe]!.cc);
      }
    } catch (err: any) {
      const isNetwork = err.message === 'Network Error' || err.code === 'ECONNABORTED';
      setError(isNetwork ? "網絡連接異常，正在嘗試重新建立連線..." : "數據抓取發生非預期錯誤");
      
      setSignalLog(prev => [{
        time: new Date().toLocaleTimeString(),
        msg: `[SYSTEM] 數據抓取失敗: ${err.message}`,
        type: 'warn' as const
      }, ...prev].slice(0, 50));
      
      console.error(err);
    } finally {
      setIsAnalyzing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Full refresh every 30s
    return () => clearInterval(interval);
  }, []);

  // 3-Second Live Pulse (Faster for Real-time feel)
  useEffect(() => {
    const pulseTf = selectedTimeframe;
    // Don't pulse long timeframes too often
    const isTactical = ['1m', '5m', '15m'].includes(pulseTf);
    const pulseInterval = isTactical ? 2000 : 5000;

    const interval = setInterval(async () => {
      try {
        let limit = isTactical ? 500 : 1000;
        if (pulseTf === '30m') limit = 1500;
        if (pulseTf === '1h') limit = 1000;

        const klines = await fetchLongHistory('BTCUSDT', pulseTf, limit);
        if (klines.length > 0) {
          const stat = { ...calculateCCP(klines, pulseTf), lastUpdated: Date.now() };
          
          // CRITICAL: Always prioritize Local Pulse for instant feedback
          // This ensures the user sees 'LIVE' changes every 3 seconds
          setLivePrice(stat.price);
          setLiveCC(stat.cc);
          
          setStats(prev => {
            const existing = prev[pulseTf];
            // If we have valid new local data, we merge it. 
            // In Cloud Mode, we still allow local pulse to provide 'Visual Fluidity'
            return { 
              ...prev, 
              [pulseTf]: {
                ...(existing || {}),
                ...stat,
                // Ensure we don't accidentally overwrite cloud's authoritative server_sync flag if it exists
                server_sync: existing?.server_sync || false
              } 
            };
          });

          setHistory(prev => ({ ...prev, [pulseTf]: klines }));
          
          const analytics = calculateReversalAnalytics(klines, pulseTf);
          setReversalAnalytics(prev => ({ ...prev, [pulseTf]: analytics }));

          const ticker = await fetch24hTicker('BTCUSDT');
          if (ticker) {
            setPriceChange24h(ticker.priceChangePercent);
          }
        }
      } catch (e) {
        console.warn("Live pulse refresh skipped", e.message);
      }
    }, pulseInterval);
    return () => clearInterval(interval);
  }, [selectedTimeframe, isCloudMode]);

  const getInertiaDays = (monthsAgo: number) => {
    const now = new Date();
    // Use the 1st day of the month X months ago
    const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const diff = now.getTime() - target.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  useEffect(() => {
    const updateDiagnosis = async () => {
      // CRITICAL: Ensure all core timeframes have history for complete diagnosis
      if (history['1d'] && history['4h'] && history['1h'] && history['30m'] && stats['1d'] && stats['4h']) {
        // Only run deep diagnosis if something critical changed or every 3 seconds
        const now = Date.now();
        const lastDiagnosis = parseInt(localStorage.getItem('ccp_last_diagnosis_time') || '0');
        if (now - lastDiagnosis < 3000) return; // Reduce throttle to 3 seconds for better price sync

        let days = inertiaLookback;
        if (inertiaLookbackType === '1M') days = getInertiaDays(1);
        else if (inertiaLookbackType === '3M') days = getInertiaDays(3);
        else if (inertiaLookbackType === '6M') days = getInertiaDays(6);

        const diagnosis = await runMarketDiagnosis(
          history,
          stats,
          days
        );
        setMarketDiagnosis(diagnosis);
        localStorage.setItem('ccp_last_diagnosis_time', now.toString());
      }
    };
    
    updateDiagnosis();
  }, [inertiaLookback, inertiaLookbackType, history, stats]);

  const chartData = useMemo(() => {
    if (!history[selectedTimeframe]) return [];
    const klines = history[selectedTimeframe];
    return klines.map((k, i) => {
      // Calculate a rolling CC for history visualization
      const window = 20;
      const slice = klines.slice(Math.max(0, i - window), i + 1);
      const min = Math.min(...slice.map(s => s.close));
      const max = Math.max(...slice.map(s => s.close));
      const range = max - min || 1;
      const cc = ((k.close - min) / range) * 100;

      return {
        time: new Date(k.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        price: k.close,
        cc: cc,
      };
    }).slice(-50);
  }, [history, selectedTimeframe]);

  const radarData = useMemo(() => {
    const data = stats[selectedTimeframe];
    if (!data) return [];
    return [
      { name: 'CC', value: data.cc },
      { name: 'Velocity', value: Math.min(Math.max(data.velocity * 10 + 50, 0), 100) },
      { name: 'RSI', value: data.rsi },
      { name: 'Energy', value: Math.min(data.kineticEnergy * 2, 100) },
      { name: 'Brake', value: Math.min(data.brakeIntensity * 20, 100) },
    ];
  }, [stats, selectedTimeframe]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        console.warn("Loading timeout reached. Forcing load state...");
        setLoading(false);
      }
    }, 15000); // 15s timeout
    return () => clearTimeout(timer);
  }, [loading]);

  const archmageAdvice = useMemo(() => getArchmageAdvice(stats, lockedPivots, marketDiagnosis), [stats, lockedPivots, marketDiagnosis]);
  const btcPrice = stats['1h']?.price || 0;

  if (loading || !stats[selectedTimeframe]) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-6 max-w-sm w-full">
          <Activity className="w-12 h-12 text-orange-500 animate-pulse" />
          <div className="space-y-2 text-center">
            <p className="text-orange-500/60 font-mono text-sm tracking-widest uppercase animate-pulse">Initializing Command Center...</p>
            <p className="text-white/20 font-mono text-[10px] uppercase tracking-tighter">
              {isCloudMode ? "Connecting to 24/7 Cloud Engine..." : "Gathering Real-time Market Data..."}
            </p>
          </div>
          
          <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-orange-500"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 15, ease: "linear" }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            <button 
              onClick={() => {
                const loaded = loadFromBackup();
                if (loaded) {
                  setIsCloudMode(false);
                  setLoading(false);
                }
              }}
              className="px-4 py-2 border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-mono text-[10px] uppercase tracking-widest transition-all"
            >
              Load Backup
            </button>
            <button 
              onClick={() => setIsCloudMode(!isCloudMode)}
              className="px-4 py-2 border border-white/10 bg-white/5 hover:bg-white/10 text-white/40 font-mono text-[10px] uppercase tracking-widest transition-all"
            >
              {isCloudMode ? "Go Local" : "Go Cloud"}
            </button>
          </div>
          
          {lastBackupTime && (
            <p className="text-white/20 text-[9px] font-mono">
              Last Local Archive: {new Date(lastBackupTime).toLocaleString()}
            </p>
          )}

          <div className="w-full flex justify-center">
            <button 
              onClick={() => window.location.reload()}
              className="text-white/20 hover:text-white/40 font-mono text-[9px] uppercase tracking-[0.2em] underline decoration-white/10 underline-offset-4"
            >
              Emergency Reset
            </button>
          </div>
          
          {isCloudMode && (
             <p className="text-white/10 text-[9px] text-center font-mono leading-relaxed">
               Note: Cloud Mode relies on background monitor data. <br/>
               If this is the first run, it may take 1-2 minutes to prime.
             </p>
          )}
        </div>
      </div>
    );
  }

  if (error && !stats[selectedTimeframe]) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#0D0D0D] border border-red-500/30 p-8 rounded-sm text-center space-y-6">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <div className="space-y-2">
            <h2 className="font-mono text-lg uppercase tracking-tighter text-red-500">System Error</h2>
            <p className="text-white/60 text-sm font-mono">{error}</p>
          </div>
          <button 
            onClick={() => { setLoading(true); fetchData(); }}
            className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-mono text-xs uppercase tracking-widest transition-all"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E4E3E0] font-sans selection:bg-orange-500/30">
      {/* Top Navigation / Header */}
      <header className="border-b border-white/10 bg-[#0D0D0D]/80 backdrop-blur-md sticky top-0 z-50">
        {!isCloudEnabled() && (
          <div className="bg-red-500/90 text-white text-[10px] font-mono font-bold py-1 px-4 text-center animate-pulse">
            ⚠️ CLOUD STORAGE QUOTA EXCEEDED - OPERATING IN LOCAL-ONLY MODE (Data will not sync to cloud)
          </div>
        )}
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-500 rounded-sm flex items-center justify-center">
              <Zap className="w-5 h-5 text-black fill-current" />
            </div>
            <div className="flex flex-col">
              <h1 className="font-mono font-bold text-lg tracking-tighter uppercase leading-none">CCP Commander <span className="text-orange-500">V1.0X</span></h1>
              <div className="flex items-center gap-2 mt-1">
                <button 
                  onClick={() => setIsCloudMode(!isCloudMode)}
                  className={cn(
                    "text-[8px] font-mono px-2 py-0.5 rounded-sm transition-all uppercase font-bold border",
                    isCloudMode 
                      ? "bg-blue-500/20 text-blue-400 border-blue-500/50" 
                      : "bg-orange-500/20 text-orange-400 border-orange-500/50"
                  )}
                >
                  {isCloudMode ? "Mode: 24H Cloud" : "Mode: Live Local"}
                </button>
                {stats[selectedTimeframe]?.lastUpdated && (
                  <div className="flex flex-col ml-2 border-l border-white/10 pl-2">
                    <div className="flex items-center gap-1">
                      <div className={cn("w-1 h-1 rounded-full", isCloudMode ? "bg-blue-500 animate-pulse" : "bg-emerald-500")} />
                      <span className="text-[7px] font-mono text-white/40 uppercase leading-none">
                        {isCloudMode ? "Cloud Monitor" : "Local Pulse"}
                      </span>
                    </div>
                    <span className="text-[8px] font-mono text-white/40 tabular-nums">
                      {(() => {
                        const lu = stats[selectedTimeframe].lastUpdated;
                        const date = lu.seconds ? new Date(lu.seconds * 1000) : new Date(lu);
                        const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
                        if (diffSec < 0) return "SYNCING...";
                        if (diffSec < 60) return `${diffSec}s AGO`;
                        return `${Math.floor(diffSec / 60)}m AGO`;
                      })()}
                    </span>
                  </div>
                )}
                <button 
                  onClick={() => setLogicMode(prev => prev === 'A' ? 'B' : 'A')}
                  className={cn(
                    "text-[8px] font-mono px-2 py-0.5 rounded-sm transition-all uppercase font-bold border ml-2",
                    logicMode === 'A' 
                      ? "bg-purple-500/20 text-purple-400 border-purple-500/50" 
                      : "bg-emerald-500/20 text-emerald-400 border-emerald-500/50"
                  )}
                  title={logicMode === 'A' ? "Plan A: Requires Extreme CC (<5 or >95) first" : "Plan B: Direct PA trigger (35-45/75-85)"}
                >
                  {logicMode === 'A' ? "PRO Logic: Plan A" : "Warrior: Plan B (Default)"}
                </button>
                <div className="text-[8px] font-mono text-white/20 uppercase ml-2">System Active</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">BTC / USDT</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-mono font-medium tabular-nums">
                  ${(livePrice || btcPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className={cn(
                  "text-[10px] font-mono font-bold",
                  priceChange24h >= 0 ? "text-green-400" : "text-red-400"
                )}>
                  {priceChange24h >= 0 ? '+' : ''}{priceChange24h.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Market Status</span>
              <span className={cn(
                "text-xs font-mono px-2 py-0.5 rounded-full uppercase tracking-wider",
                stats['4h']?.state === 'Accelerating' ? "bg-green-500/20 text-green-400" :
                stats['4h']?.state === 'Braking' ? "bg-orange-500/20 text-orange-400" :
                stats['4h']?.state === 'Pressing' ? "bg-blue-500/20 text-blue-400" :
                stats['4h']?.state === 'Reversal' ? "bg-purple-500/20 text-purple-400" :
                "bg-white/5 text-white/60"
              )}>
                {stats['4h']?.state || 'Neutral'}
              </span>
            </div>
            <div className="flex items-center gap-4 border-l border-white/10 pl-8">
              {isAuthLoading ? (
                <div className="w-8 h-8 rounded-full bg-white/5 animate-pulse" />
              ) : user ? (
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-mono text-white/40 uppercase">{user.displayName || 'Commander'}</span>
                    <button 
                      onClick={handleLogout}
                      className="text-[9px] font-mono text-orange-500/60 hover:text-orange-500 uppercase tracking-widest transition-colors"
                    >
                      Logout
                    </button>
                  </div>
                  <img src={user.photoURL || ''} alt="avatar" className="w-8 h-8 rounded-sm border border-white/10" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <button 
                  onClick={handleLogin}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-sm font-mono text-[10px] uppercase tracking-wider border border-orange-500/50 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 transition-all font-bold"
                >
                  <Sparkles className="w-3 h-3" />
                  Sign In
                </button>
              )}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-sm font-mono text-[10px] uppercase tracking-wider border bg-white/5 border-white/10 text-white/40">
                <Activity className="w-3 h-3 text-orange-500" />
                System Live
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 space-y-4">
        {/* Macro Fate Bar (宿命層 - 1M/1W Summary) */}
        <div className="flex items-center gap-4 mb-2">
           <div className="flex items-center gap-2">
             <Layers className="w-4 h-4 text-purple-400" />
             <h2 className="text-xs font-black uppercase tracking-[0.2em] text-purple-400">天地之輪 (The Wheel of Realms)</h2>
           </div>
           <div className="text-[8px] font-mono text-purple-400/40 uppercase tracking-[0.3em]">
              萬物法則之本：大法師與策略師皆以此為運算基石
           </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DESTINY_TIMEFRAMES.map(tf => {
            const s = stats[tf.value];
            if (!s) return null;
            const isMoon = tf.value === '1M';
            return (
              <div key={tf.value} className="bg-[#1A1A1A]/80 border border-white/10 p-4 rounded-sm flex items-center justify-between overflow-hidden relative group">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-1.5 h-10 rounded-full shadow-[0_0_15px]",
                    s.cc > 55 ? "bg-orange-500 shadow-orange-500/50" : s.cc < 45 ? "bg-blue-500 shadow-blue-500/50" : "bg-white/20"
                  )} />
                  <div>
                    <div className="text-[9px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
                      {isMoon ? <Sun className="w-3 h-3 text-orange-400" /> : <Sparkles className="w-3 h-3 text-blue-400" />}
                      {isMoon ? "蒼穹之月" : "大地之星"} ({tf.label})
                    </div>
                    <div className="text-base font-mono font-black text-white tracking-tight">
                      {s.cc > 60 ? 'DOMINANT UPTREND' : s.cc < 40 ? 'DOMINANT DOWNTREND' : 'EQUILIBRIUM'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-mono text-white/80 font-bold">CC: {s.cc.toFixed(1)}</div>
                  <div className={cn(
                    "text-[9px] font-mono uppercase font-medium",
                    s.velocity >= 0 ? "text-orange-400" : "text-blue-400"
                  )}>
                    Inertia: {s.velocity >= 0 ? 'Rising' : 'Falling'}
                  </div>
                </div>
                <div className="absolute inset-0 bg-white/[0.02] -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              </div>
            );
          })}
        </div>

        {/* Strategic Realms (策略師監管：三種境地) */}
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <Navigation className="w-3 h-3 text-orange-400" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-orange-400/60">永恆邊界 (Eternal Boundaries)</h3>
          </div>
          {(() => {
            const moon = stats['1M'];
            const star = stats['1w'];
            if (!moon || !star) return null;
            const isOverlapMoon = (moon.cc >= 30 && moon.cc <= 40) || (moon.cc >= 60 && moon.cc <= 70);
            const isOverlapStar = (star.cc >= 30 && star.cc <= 40) || (star.cc >= 60 && star.cc <= 70);
            if (isOverlapMoon || isOverlapStar) {
              return (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-1.5 px-3 py-1 bg-red-600/20 border border-red-500/50 rounded-full animate-pulse shadow-[0_0_15px_rgba(220,38,38,0.3)]"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-[9px] font-black text-red-500 uppercase tracking-tighter">虛極界 (Void Realm) - 系統不穩定警告</span>
                </motion.div>
              );
            }
            return null;
          })()}
        </div>
        <div className="grid grid-cols-1 gap-4">
          {(() => {
            const moon = stats['1M'];
            const star = stats['1w'];
            const ma200 = marketDiagnosis?.trend24h?.ma200 || 0;
            
            // Core Physics Anchor: Use real-time price as pivot fallback if ladder not ready
            const currentPrice = star?.price || 63000; 
            const peakPrice = 120000;
            const mirrorProgress = (currentPrice / peakPrice) * 100;
            const mirrorDrop = 100 - mirrorProgress;
            const starLadder = marketDiagnosis?.ladderData?.destiny?.['1w']?.current;
            const starPivot = starLadder?.price || currentPrice;
            
            // Structural Constants
            const starBottom = starPivot * 0.90; 
            const starResistance = starPivot * 1.10;
            const GENESIS_ANCHOR_PRICE = 61393.5; // Fixed Structural Origin (2026-03-01/08)

            const destinyLadder = marketDiagnosis?.ladderData?.destiny?.['1w'];
            const genesisStep = destinyLadder?.steps?.find(s => s.label.includes('Genesis'));
            const genesisPrice = genesisStep?.price || GENESIS_ANCHOR_PRICE;

            const moonCC = moon?.cc || 50;
            const starCC = star?.cc || 50;
            const ccDistance = Math.abs(moonCC - starCC);

            const isGoldenAge = moonCC >= 60 && starCC >= 60;
            const isFrozenWorld = moonCC <= 40 && starCC <= 40;
            const isChaosRift = !isGoldenAge && !isFrozenWorld;

            const activeRealmId = isFrozenWorld ? 'FROZEN' : isGoldenAge ? 'AGE' : 'TREASURE';
            const displayId = manualRealmId || activeRealmId;
            const isFlashing = displayId === activeRealmId;

            const realms = [
              {
                id: 'FROZEN',
                name: '冰封世界 (Frozen World)',
                range: '40 - 0',
                condition: isFrozenWorld,
                color: 'text-blue-200',
                border: 'border-blue-400/30',
                bg: 'bg-slate-900/80',
                start: genesisPrice,
                end: starBottom, 
                desc: '情緒進入極度冷卻與壓縮。不論現在或未來均無強烈期待，這是戰略級的吸籌區。',
                strategy: 'Abyssal Buy: 尋找反轉動能進場，捕捉情緒報復性反彈。'
              },
              {
                id: 'TREASURE',
                name: '混沌斷層 (Chaos Fault)',
                range: '70 - 30',
                condition: isChaosRift,
                color: 'text-yellow-400',
                border: 'border-yellow-500/30',
                bg: 'bg-yellow-500/10',
                start: starBottom,
                end: starPivot, 
                desc: '情緒回歸均衡，多空力量在此交匯。這是趨勢的共識區，具備健康的擴張動能。',
                strategy: 'Neutral Expansion: 適合波段佈局，跟隨天選之人的動能方向。'
              },
              {
                id: 'AGE',
                name: '黃金時代 (Golden Age)',
                range: '100 - 60',
                condition: isGoldenAge,
                color: 'text-green-400',
                border: 'border-green-500/30',
                bg: 'bg-green-500/10',
                start: starPivot,
                end: starResistance, 
                desc: '情緒進入極度亢奮與巔峰。蒼穹期望高漲，市場呈現不真實的繁榮。',
                strategy: 'Celestial Exit: 高處不勝寒，應執行戰略撤退或獲利了結。'
              }
            ];

            const currentRealm = realms.find(r => r.id === displayId) || realms[1];

            return (
              <>
                <div 
                  key={currentRealm.id}
                className={cn(
                  "p-3 border rounded-sm transition-all duration-700 relative overflow-hidden flex flex-col min-h-[260px]",
                  currentRealm.bg,
                  currentRealm.border,
                  isFlashing ? "shadow-[0_0_40px_rgba(255,255,255,0.05)] border-white/20 animate-[pulse_3s_infinite]" : "shadow-[0_0_30px_rgba(0,0,0,0.6)]"
                )}
              >
                {isFlashing && (
                  <motion.div 
                    layoutId="realm-active"
                    className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"
                    animate={{ opacity: [0.1, 0.2, 0.1] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  />
                )}
                <div className="flex items-center justify-between mb-2 relative z-10 w-full">
                   <div className="flex flex-col">
                     <div className={cn("text-[10px] font-black uppercase tracking-widest", currentRealm.color)}>
                       {currentRealm.name}
                     </div>
                     <span className="text-[7px] font-mono text-white/30 uppercase tracking-[0.2em]">{currentRealm.range} CC</span>
                   </div>

                   {/* 中：轉換按鈕 */}
                   <div className="flex items-center gap-1 bg-black/40 p-0.5 rounded-sm border border-white/5">
                      {realms.map(r => {
                        const isActiveBtn = displayId === r.id;
                        const isRealActive = activeRealmId === r.id;
                        return (
                          <button
                            key={r.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setManualRealmId(r.id);
                            }}
                            className={cn(
                              "px-2 py-0.5 text-[8px] font-black uppercase tracking-tighter rounded-xs transition-all relative whitespace-nowrap",
                              isActiveBtn 
                                ? "bg-white text-black shadow-[0_0_10px_rgba(255,255,255,0.3)]" 
                                : "text-white/40 hover:text-white/60"
                            )}
                          >
                            {r.id === 'FROZEN' ? 'FZN' : r.id === 'TREASURE' ? 'RFT' : 'AGE'}
                            {isRealActive && (
                              <div className={cn(
                                "absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full",
                                isActiveBtn ? "bg-orange-500" : "bg-orange-500 animate-ping"
                              )} />
                            )}
                          </button>
                        );
                      })}
                      {manualRealmId && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setManualRealmId(null);
                          }}
                          className="px-1.5 text-[7px] text-white/20 hover:text-white/50 font-mono uppercase"
                        >
                          Auto
                        </button>
                      )}
                   </div>

                   <div className="flex items-center gap-2">
                     <div className="flex flex-col items-end mr-1">
                       <span className="text-[6px] text-white/40 uppercase font-black tracking-widest">距離 (Dist)</span>
                       <span className="text-[10px] font-mono font-bold text-white tabular-nums">{ccDistance.toFixed(1)}</span>
                     </div>
                     <div className={cn(
                       "w-2.5 h-2.5 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.2)]",
                       isFlashing ? "animate-pulse shadow-white/50" : "opacity-40",
                       currentRealm.id === 'AGE' ? 'bg-green-500' : currentRealm.id === 'TREASURE' ? 'bg-yellow-500' : 'bg-blue-500'
                     )} />
                   </div>
                </div>
                    
                    <div className="grid grid-cols-2 gap-1 mb-4 relative z-10 border-t border-white/5 pt-3">
                      <div className="space-y-1">
                        <div className="text-[7px] font-mono text-white/30 uppercase tracking-widest leading-tight">起點<br/>(Origin)</div>
                        <div className="text-[9px] font-mono font-bold text-white/80 tabular-nums">
                          ${currentRealm.start.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                        </div>
                      </div>
                      <div className="space-y-1 text-right">
                        <div className="text-[7px] font-mono text-white/30 uppercase tracking-widest leading-tight">邊界 (Edge)</div>
                        <div className={cn(
                            "text-[9px] font-mono font-bold tabular-nums",
                            isFlashing ? "text-orange-400" : "text-white/40"
                        )}>
                          ${currentRealm.end.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                        </div>
                      </div>
                    </div>

                    {/* Vector Tier Direction Indicators (>>> / <<<) */}
                    <div className="h-7 bg-black/40 rounded-sm relative mb-4 overflow-hidden border border-white/10 group/vector">
                       <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-white/20 z-10" />
                       
                        <motion.div 
                          className="absolute top-0 bottom-0 flex items-center justify-center z-20"
                          style={{ 
                            left: `${Math.min(95, Math.max(5, ((currentPrice - currentRealm.start) / (Math.max(1, currentRealm.end - currentRealm.start))) * 100))}%`,
                            transform: 'translateX(-50%)'
                          }}
                          initial={false}
                        >
                          <div className={cn(
                            "font-mono font-black text-[11px] flex items-center whitespace-nowrap px-1 py-0.5 rounded-sm bg-black/80",
                            (stats[selectedTimeframe]?.velocity || 0) >= 0 ? "text-orange-500" : "text-blue-500"
                          )}>
                            <span className="flex items-center gap-1">
                              {(stats[selectedTimeframe]?.velocity || 0) >= 0 ? (
                                <>
                                  {Math.abs(stats[selectedTimeframe]?.velocity || 0) > 0.4 ? '>>' : '>'} 🌙 {moonCC > starCC ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                                </>
                              ) : (
                                <>
                                  {moonCC > starCC ? <ArrowDownRight className="w-2.5 h-2.5" /> : <ArrowUpRight className="w-2.5 h-2.5" />} ⭐ {Math.abs(stats[selectedTimeframe]?.velocity || 0) > 0.4 ? '<<' : '<'}
                                </>
                              )}
                            </span>
                          </div>
                        </motion.div>
                       
                       <div className="absolute left-2 top-1/2 -translate-y-1/2 text-[6px] text-blue-500/30 font-bold uppercase tracking-widest pointer-events-none">大地 (Star)</div>
                       <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[6px] text-orange-500/30 font-bold uppercase tracking-widest pointer-events-none">蒼穹 (Moon)</div>
                    </div>

                    <div className="space-y-3 mt-auto relative z-10 border-t border-white/5 pt-3">
                      <div className="space-y-1">
                        <div className="text-[7px] text-white/30 uppercase font-black tracking-widest">情緒特徵 (Emotional Matrix)</div>
                        <p className="text-[9px] text-white/70 leading-relaxed font-mono">
                          {currentRealm.desc}
                        </p>
                      </div>

                      {/* NEW: Artifact Strategic Unlock Lamp (神器解鎖戰略燈) */}
                      <div className="flex items-center justify-between p-2 rounded-sm bg-black/60 border border-white/10 group cursor-help transition-all hover:bg-black/80">
                         <div className="flex items-center gap-2">
                            <div className={cn(
                              "w-3 h-3 rounded-full relative",
                              currentRealm.id === 'FROZEN' && stats[selectedTimeframe]?.paCC <= 20 ? "bg-emerald-500 shadow-[0_0_10px_#10b981]" :
                              currentRealm.id === 'TREASURE' && stats[selectedTimeframe]?.paCC >= 40 && stats[selectedTimeframe]?.paCC <= 60 ? "bg-cyan-500 shadow-[0_0_10px_#06b6d4]" :
                              currentRealm.id === 'AGE' && stats[selectedTimeframe]?.paCC >= 85 ? "bg-red-500 shadow-[0_0_10px_#ef4444]" : "bg-white/10"
                            )}>
                              {(currentRealm.id === 'FROZEN' && stats[selectedTimeframe]?.paCC <= 20) ||
                               (currentRealm.id === 'TREASURE' && stats[selectedTimeframe]?.paCC >= 40 && stats[selectedTimeframe]?.paCC <= 60) ||
                               (currentRealm.id === 'AGE' && stats[selectedTimeframe]?.paCC >= 85) ? (
                                 <div className="absolute inset-0 bg-inherit rounded-full animate-ping opacity-30" />
                               ) : null}
                            </div>
                            <div className="flex flex-col">
                               <span className={cn(
                                 "text-[8px] font-black uppercase tracking-widest",
                                 (currentRealm.id === 'FROZEN' && stats[selectedTimeframe]?.paCC <= 20) ||
                                 (currentRealm.id === 'TREASURE' && stats[selectedTimeframe]?.paCC >= 40 && stats[selectedTimeframe]?.paCC <= 60) ||
                                 (currentRealm.id === 'AGE' && stats[selectedTimeframe]?.paCC >= 85) ? "text-white" : "text-white/30"
                               )}>
                                 {currentRealm.id === 'FROZEN' ? 'Abyssal Buy Signal' : 
                                  currentRealm.id === 'TREASURE' ? 'Neutral Expansion' : 'Celestial Exit'}
                               </span>
                               <span className="text-[6px] font-mono text-white/20 uppercase tracking-tighter">神器解鎖戰略燈 (Artifact Lamp)</span>
                            </div>
                         </div>
                         <div className="text-right">
                            <div className="text-[6px] text-white/30 uppercase font-mono">觸發預示 (PRE)</div>
                            <div className={cn(
                              "text-[10px] font-mono font-bold",
                              currentRealm.id === 'FROZEN' ? "text-emerald-400/80" : 
                              currentRealm.id === 'TREASURE' ? "text-cyan-400/80" : "text-red-400/80"
                            )}>
                              ${(currentRealm.id === 'FROZEN' ? (marketDiagnosis?.greedIntention?.projections?.buyTrigger || currentRealm.start) :
                                 currentRealm.id === 'TREASURE' ? ((currentRealm.start + currentRealm.end) / 2) :
                                 (marketDiagnosis?.greedIntention?.projections?.sellTrigger || currentRealm.end)
                              ).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                            </div>
                         </div>
                      </div>

                      <div className="p-2 bg-white/[0.03] border border-white/5 rounded-sm">
                        <div className="flex items-center gap-1.5 mb-1">
                           <Zap className="w-2.5 h-2.5 text-orange-500" />
                           <span className="text-[7px] text-orange-400 font-black uppercase tracking-widest">戰略導向 (Strategic Orientation)</span>
                        </div>
                        <p className="text-[9px] text-white/90 font-mono leading-tight">
                          {currentRealm.strategy}
                        </p>
                      </div>
                    </div>
                  </div>

                {/* 外界之鏡 (Mirror of the Outside) - 純觀測組件 */}
                <div className="p-3 border border-purple-500/30 rounded-sm bg-purple-500/5 backdrop-blur-md flex flex-col min-h-[260px] relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/10 rounded-full blur-3xl" />
                  
                  <div className="mb-2 relative z-10">
                    <div className="flex items-center gap-2 mb-1">
                      <Eye className="w-3.5 h-3.5 text-purple-400" />
                      <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em]">外界之鏡</h4>
                    </div>
                    <p className="text-[7px] text-white/40 uppercase font-black tracking-widest">Mirror of the Outside</p>
                  </div>

                  <div className="space-y-3 relative z-10">
                    <div className="p-2 bg-black/40 border border-white/5 rounded-sm">
                      <div className="text-[7px] text-white/30 uppercase mb-1">巔峰座標 (Celestial Peak)</div>
                      <div className="text-sm font-mono font-bold text-white tracking-widest">$120,000.0</div>
                    </div>

                    <div className="space-y-2">
                       <div className="flex justify-between items-end">
                         <div className="text-[7px] text-white/30 uppercase">回歸進度 (Progress)</div>
                         <div className="text-[10px] font-mono text-purple-400">{mirrorProgress.toFixed(2)}%</div>
                       </div>
                       <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/10">
                         <motion.div 
                           className="h-full bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                           initial={{ width: 0 }}
                           animate={{ width: `${mirrorProgress}%` }}
                           transition={{ duration: 2, ease: "easeOut" }}
                         />
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                       <div className="p-2 bg-white/5 border border-white/5 rounded-sm">
                         <div className="text-[6px] text-white/30 uppercase mb-0.5">大週期位移</div>
                         <div className="text-[11px] font-mono text-white/80">-{mirrorDrop.toFixed(1)}%</div>
                       </div>
                       <div className="p-2 bg-white/5 border border-white/5 rounded-sm">
                         <div className="text-[6px] text-white/30 uppercase mb-0.5">時空氣壓</div>
                         <div className="text-[11px] font-mono text-white/80">{(1000 * (1 - mirrorProgress/100)).toFixed(0)} hPa</div>
                       </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-2 border-t border-purple-500/20 relative z-10">
                    <div className="flex items-start gap-2 mb-2">
                      <div className="w-1 h-1 bg-purple-400 rounded-full mt-1 animate-pulse" />
                      <div>
                        <div className="text-[8px] text-purple-300 font-black uppercase tracking-tighter italic">歷史鏡像預警</div>
                        <p className="text-[8px] text-white/50 font-mono leading-tight">
                          當前價格相對於 $120k 巔峰仍處於{mirrorProgress < 50 ? '「深淵觀察」' : '「回歸中軌」'}。此鏡像數據不參與策略計算。
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Aesthetic Background Glass reflection */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/5 via-transparent to-white/5 pointer-events-none" />
                </div>
              </>
            );
          })()}
        </div>

        <TacticalOrderMatrix 
          stats={stats}
          lockedPivots={lockedPivots}
          ladderData={marketDiagnosis?.ladderData?.battlefield}
        />

        {/* Live Pulse Section */}
        <div className="bg-orange-500/5 border border-orange-500/20 p-4 rounded-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-orange-500 rounded-full animate-ping" />
            <span className="text-[10px] font-mono text-orange-500 uppercase tracking-widest">Live Pulse (3s)</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[8px] text-white/20 font-mono uppercase">Live CC</div>
              <div className="text-lg font-mono font-bold text-orange-400">
                {liveCC.toFixed(2)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[8px] text-white/20 font-mono uppercase">Live Price</div>
              <div className="text-lg font-mono font-bold text-white">
                ${livePrice.toLocaleString(undefined, { minimumFractionDigits: 1 })}
              </div>
            </div>
          </div>
        </div>

        {/* Super Momentum / Overpowered Warning */}
        <AnimatePresence>
          {stats[selectedTimeframe]?.isOverpowered && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-orange-600 border-y border-orange-400 py-1 overflow-hidden mb-4"
            >
              <motion.div 
                animate={{ x: [0, -1000] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="flex whitespace-nowrap gap-8"
              >
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Zap className="w-3 h-3 text-white fill-white" />
                    <span className="text-[10px] font-mono font-black text-white uppercase tracking-tighter">
                      SUPER POWER DETECTED: EXTREME MOMENTUM BREAKING PRESSURE - DO NOT SHORT
                    </span>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Divergence Warning Banner */}
        <AnimatePresence>
          {stats[selectedTimeframe]?.isDivergent && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-orange-500/20 border border-orange-500/50 p-4 rounded-sm flex items-center gap-4 overflow-hidden"
            >
              <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center animate-pulse">
                <AlertTriangle className="w-6 h-6 text-black" />
              </div>
              <div>
                <h3 className="font-mono font-bold text-orange-400 uppercase tracking-widest">Bearish Divergence Detected</h3>
                <p className="text-xs font-mono text-orange-400/70">Price action is trending UP while CCP Momentum is trending DOWN. High probability of trend exhaustion.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {greenLightFailures[selectedTimeframe] > 0 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-500/20 border border-red-500/50 p-3 rounded-sm mb-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono font-bold text-red-400 uppercase tracking-widest">綠燈失靈警報 (Green Light Failure)</span>
                  <span className="text-[10px] font-mono text-red-400/70">偵測到動能突破，綠燈信號在極端區間未能阻止趨勢延續。</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[8px] font-mono text-white/40 uppercase">累積失效次數</div>
                <div className="text-xl font-mono font-bold text-red-500">{greenLightFailures[selectedTimeframe]}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Momentum Insight Banner */}
        <div className="grid grid-cols-1 gap-4 mb-4">
          <AnimatePresence>
            {momentumInsight && (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={cn("p-3 rounded-sm border flex items-center gap-3 h-full", momentumInsight.bg, "border-white/10")}
              >
                <div className="flex flex-col gap-1 w-full">
                  <div className="flex items-center gap-2">
                    <Activity className={cn("w-4 h-4", momentumInsight.color)} />
                    <span className={cn("text-[10px] font-mono font-bold uppercase tracking-widest", momentumInsight.color)}>
                      {momentumInsight.type?.startsWith('commander') ? 'Commander Signal (司令指令)' : 'Logic Monitor (Heartbeat)'}
                    </span>
                    {momentumInsight.type?.startsWith('commander') && (
                      <div className="flex items-center gap-1 ml-auto">
                        <ShieldAlert className={cn("w-4 h-4 animate-pulse", momentumInsight.color)} />
                      </div>
                    )}
                    {momentumInsight.type?.includes('green') && !momentumInsight.type?.startsWith('commander') && (
                      <div className="flex items-center gap-1 ml-auto">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[8px] font-mono text-green-500 uppercase">綠燈已亮</span>
                      </div>
                    )}
                  </div>
                  <span className={cn("text-[10px] font-mono leading-relaxed", momentumInsight.color)}>
                    {momentumInsight.msg}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Fractal Divergence Warning */}
        <AnimatePresence>
          {isFractalDivergent && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-sm flex items-center gap-4 overflow-hidden mb-4"
            >
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center animate-pulse">
                <Clock className="w-6 h-6 text-black" />
              </div>
              <div>
                <h3 className="font-mono font-bold text-blue-400 uppercase tracking-widest">Fractal Divergence Detected</h3>
                <p className="text-xs font-mono text-blue-400/70">Lower timeframes (1H/30M) have already corrected to neutral, but {selectedTimeframe.toUpperCase()} remains pinned at high levels. This indicates extreme trend strength or a delayed higher-timeframe correction.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ChronosDomain 
          stats={stats} 
          marketDiagnosis={marketDiagnosis} 
          liveCC={stats[selectedTimeframe]?.cc || 50} 
          livePrice={stats[selectedTimeframe]?.price || 0}
          selectedTimeframe={selectedTimeframe}
        />

        <div className="mb-0">
          <StressTerminal 
            stress={stressState[selectedTimeframe] || null}
            timeframe={selectedTimeframe}
          />
        </div>

        {/* The Archmage Council - Strategic Guidance */}
        <div className="mb-0">
          <ArchmageCouncil 
            blessing={archmageAdvice} 
            livePrice={livePrice} 
            stats={stats}
            selectedTimeframe={selectedTimeframe}
          />
        </div>

        {/* New: Greed Intention (貪婪之意) - Strategist Monitoring */}
        <AnimatePresence>
          {marketDiagnosis?.greedIntention && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cn(
                "mb-8 border-2 p-0 rounded-lg overflow-hidden relative",
                marketDiagnosis.greedIntention.state === 'Accumulation' 
                  ? "border-emerald-500/50 bg-emerald-950/20 shadow-[0_0_30px_rgba(16,185,129,0.15)]"
                  : marketDiagnosis.greedIntention.state === 'Distribution'
                    ? "border-red-500/50 bg-red-950/20 shadow-[0_0_30px_rgba(239,68,68,0.15)]"
                    : "border-white/10 bg-white/5"
              )}
            >
              {/* Header Bar */}
              <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    marketDiagnosis.greedIntention.state !== 'Stable' ? "bg-red-500 animate-ping" : "bg-white/20"
                  )} />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60">
                    策略師：『貪婪之意』量價背離框架 (Strategist: Greed Framework)
                  </span>
                </div>
                <div className="text-[9px] font-mono text-white/40">
                  SYSTEM VERSION 2.1
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">
                {/* 1. 波動率：布林擠壓/擴散 (BB Width Dynamics) */}
                <div className="p-4 flex flex-col items-center justify-center text-center bg-black/20">
                  <span className="text-[10px] font-bold text-white/40 uppercase mb-3 tracking-widest">波動率狀態 (WIDTH)</span>
                  <div className="flex flex-col items-center gap-2">
                    <div className={cn(
                      "text-xl font-black uppercase tracking-tighter transition-all duration-700",
                      marketDiagnosis.greedIntention.isSqueeze ? "text-emerald-400" : 
                      marketDiagnosis.greedIntention.isExpanding ? "text-orange-400" : "text-white/40"
                    )}>
                      {marketDiagnosis.greedIntention.isSqueeze ? "收窄 (SQUEEZE)" : 
                       marketDiagnosis.greedIntention.isExpanding ? "擴展 (EXPANSION)" : "穩定 (NORMAL)"}
                    </div>
                    {/* Visual indicator of width */}
                    <div className="flex items-center gap-1">
                      <motion.div 
                        animate={{ 
                          width: marketDiagnosis.greedIntention.isSqueeze ? [20, 10, 20] : 
                                 marketDiagnosis.greedIntention.isExpanding ? [30, 60, 30] : 40 
                        }}
                        className="h-1 bg-white/40 rounded-full"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. 成交量指標：真實 LIVE 數據 (Real-time Volume) */}
                <div className="p-4 flex flex-col items-center justify-center text-center bg-black/40">
                  <span className="text-[10px] font-bold text-white/40 uppercase mb-3 tracking-widest">成交量動能 (LIVE VOL)</span>
                  <div className="w-full max-w-[140px]">
                    <div className="flex justify-between items-end mb-1 px-1">
                      <span className="text-[8px] font-mono text-white/30">LOW</span>
                      <span className="text-[8px] font-mono text-white/30">AVG</span>
                      <span className="text-[8px] font-mono text-white/30">HIGH</span>
                    </div>
                    <div className="h-4 w-full bg-white/5 rounded-sm border border-white/10 p-0.5 relative overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${marketDiagnosis.greedIntention.volMomentum}%` }}
                        className={cn(
                          "h-full rounded-sm",
                          marketDiagnosis.greedIntention.volMomentum > 75 ? "bg-orange-500 shadow-[0_0_10px_#f97316]" : 
                          marketDiagnosis.greedIntention.volMomentum > 40 ? "bg-blue-500" : "bg-white/20"
                        )}
                      />
                      {/* Mid line for Avg */}
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/20" />
                    </div>
                    <div className="mt-1 text-[9px] font-bold text-white/60">
                      {marketDiagnosis.greedIntention.volMomentum > 75 ? "異常放量" : marketDiagnosis.greedIntention.volMomentum < 40 ? "縮量盤整" : "量能平穩"}
                    </div>
                  </div>
                </div>

                {/* 3. 背離狀態：蓄勢/派發 (Indicator Lights) */}
                <div className="p-4 flex flex-col items-center justify-center text-center bg-black/20">
                  <span className="text-[10px] font-bold text-white/40 uppercase mb-4 tracking-widest">背離狀態 (DIVERGENCE)</span>
                  
                  <div className="flex items-center gap-4">
                       {/* Accumulation Light */}
                       <div className="flex flex-col items-center gap-2">
                          <div className={cn(
                            "w-5 h-5 rounded-full border-2 transition-all duration-500 flex items-center justify-center",
                            marketDiagnosis.greedIntention?.state === 'Accumulation' 
                              ? "bg-emerald-500 border-emerald-300 shadow-[0_0_15px_#10b981]" 
                              : "bg-white/5 border-white/10"
                          )}>
                             {marketDiagnosis.greedIntention?.state === 'Accumulation' && <div className="w-2 h-2 bg-white rounded-full animate-ping" />}
                          </div>
                          <span className={cn("text-[9px] font-black tracking-widest", marketDiagnosis.greedIntention?.state === 'Accumulation' ? "text-emerald-400" : "text-white/20")}>蓄勢</span>
                       </div>

                       {/* Distribution Light */}
                       <div className="flex flex-col items-center gap-2">
                          <div className={cn(
                            "w-5 h-5 rounded-full border-2 transition-all duration-500 flex items-center justify-center",
                            marketDiagnosis.greedIntention?.state === 'Distribution' 
                              ? "bg-red-500 border-red-300 shadow-[0_0_15px_#ef4444]" 
                              : "bg-white/5 border-white/10"
                          )}>
                             {marketDiagnosis.greedIntention?.state === 'Distribution' && <div className="w-2 h-2 bg-white rounded-full animate-ping" />}
                          </div>
                          <span className={cn("text-[9px] font-black tracking-widest", marketDiagnosis.greedIntention?.state === 'Distribution' ? "text-red-500" : "text-white/20")}>派發</span>
                       </div>
                  </div>
                </div>

                {/* 4. PA 認證燈：即時出擊 (PA Validation Lifecycle 1-2-3) */}
                <div className="p-4 flex flex-col items-center justify-center text-center bg-black/40 relative overflow-hidden group">
                  <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="text-[10px] font-bold text-white/40 uppercase mb-3 tracking-widest font-mono">戰略執行燈 (PA AUTH 1-2-3)</span>
                  
                  {(() => {
                    const s = stats[selectedTimeframe];
                    const sig = signalState[selectedTimeframe];
                    if (!s) return null;
                    
                    const phase = sig?.phase || 0;
                    const mode = sig?.mode || 'idle';
                    
                    return (
                      <div className="flex flex-col items-center gap-4 w-full">
                        {/* 1-2-3 Indicator Chain */}
                        <div className="flex items-center justify-between w-full max-w-[180px] relative px-2">
                          {/* Connection Lines (Background) */}
                          <div className="absolute top-1/2 left-4 right-4 h-px bg-white/10 -translate-y-1/2 z-0" />
                          
                          {/* Indicator 1: 左 (戰略買入) */}
                          <div className="relative z-10 flex flex-col items-center gap-1 group">
                            {/* Projection Price Tag */}
                            {marketDiagnosis?.greedIntention?.projections && (
                              <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-60 group-hover:opacity-100 transition-opacity">
                                <span className="text-[7px] font-mono text-emerald-400 bg-emerald-500/10 px-1 rounded border border-emerald-500/20">
                                  PRE: ${marketDiagnosis.greedIntention.projections.buyTrigger.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                                </span>
                              </div>
                            )}
                            <motion.div 
                              animate={phase === 1 ? { 
                                scale: [1, 1.1, 1],
                                boxShadow: ["0 0 5px #10b981", "0 0 20px #10b981", "0 0 5px #10b981"]
                              } : {}}
                              transition={{ repeat: Infinity, duration: 1.5 }}
                              className={cn(
                                "w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-500",
                                phase === 1 ? "bg-emerald-500 border-emerald-300" : "bg-black border-white/20"
                              )}
                            >
                              <span className={cn("text-[10px] font-black", phase === 1 ? "text-white" : "text-white/20")}>1</span>
                            </motion.div>
                            <span className={cn("text-[7px] font-black uppercase", phase === 1 ? "text-emerald-400" : "text-white/20")}>
                              {mode === 'sell' && phase === 1 ? "回補" : "買入"}
                            </span>
                          </div>

                          {/* Indicator 2: 中 (Lamp 2: PA > 50 開啟慢閃) */}
                          <div className="relative z-10 flex flex-col items-center gap-1">
                            <motion.div 
                              animate={s.paCC > 50 ? { 
                                opacity: [0.4, 1, 0.4],
                                scale: [0.95, 1.05, 0.95]
                              } : {}}
                              transition={{ repeat: Infinity, duration: 3 }}
                              className={cn(
                                "w-7 h-7 flex items-center justify-center transition-all duration-500",
                                s.paCC > 50 ? "text-cyan-400" : "text-white/10"
                              )}
                            >
                              <ArrowRight className="w-5 h-5" />
                            </motion.div>
                            <span className={cn("text-[7px] font-black uppercase", s.paCC > 50 ? "text-cyan-400" : "text-white/20")}>2</span>
                          </div>

                          {/* Indicator 3: 右 (戰略沽出) */}
                          <div className="relative z-10 flex flex-col items-center gap-1 group">
                            {/* Projection Price Tag */}
                            {marketDiagnosis?.greedIntention?.projections && (
                              <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-60 group-hover:opacity-100 transition-opacity">
                                <span className="text-[7px] font-mono text-red-500 bg-red-500/10 px-1 rounded border border-red-500/20">
                                  PRE: ${marketDiagnosis.greedIntention.projections.sellTrigger.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                                </span>
                              </div>
                            )}
                            <motion.div 
                              animate={phase === 3 ? { 
                                scale: [1, 1.1, 1],
                                boxShadow: ["0 0 5px #ef4444", "0 0 20px #ef4444", "0 0 5px #ef4444"]
                              } : {}}
                              transition={{ repeat: Infinity, duration: 1.5 }}
                              className={cn(
                                "w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-500",
                                phase === 3 ? "bg-red-500 border-red-300" : "bg-black border-white/20"
                              )}
                            >
                              <span className={cn("text-[10px] font-black", phase === 3 ? "text-white" : "text-white/20")}>3</span>
                            </motion.div>
                            <span className={cn("text-[7px] font-black uppercase", phase === 3 ? "text-red-400" : "text-white/20")}>
                              {mode === 'buy' && phase === 3 ? "沽出" : "沽清"}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-center bg-white/5 py-1 px-3 rounded-full border border-white/10">
                          <span className={cn(
                            "text-[10px] font-black italic tracking-tighter uppercase",
                            phase === 1 ? "text-emerald-400" : s.paCC > 50 ? "text-cyan-400" : phase === 3 ? "text-red-400" : "text-white/20"
                          )}>
                            {phase === 1 ? "戰略買入 (ACTIVE)" : phase === 3 ? "戰略沽出 (ACTIVE)" : s.paCC > 50 ? "動能推進 (MOMENTUM)" : "等待認證 (STABLE)"}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Bottom Visualizer & Message */}
              <div className="p-4 bg-black/60 border-t border-white/10">
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "mt-1 p-1.5 rounded-full",
                      marketDiagnosis.greedIntention.state === 'Accumulation' ? "bg-emerald-500/20 text-emerald-400" : 
                      marketDiagnosis.greedIntention.state === 'Distribution' ? "bg-red-500/20 text-red-500" : "bg-white/10 text-white/30"
                    )}>
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-white/30 uppercase block mb-1">戰術簡訊 (STRATEGIC BRIEFING)</span>
                      <p className="text-xs font-bold text-white leading-relaxed">
                        {marketDiagnosis.greedIntention.msg}
                      </p>
                    </div>
                  </div>
              </div>

              {/* Bottom Decorative Visualizer */}
              <div className="h-1 flex w-full">
                <div className={cn("h-full transition-all duration-1000", marketDiagnosis.greedIntention.isSqueeze ? "bg-emerald-500 w-full" : "bg-white/10 w-0")} />
                <div className={cn("h-full transition-all duration-1000", marketDiagnosis.greedIntention.volAnomaly ? "bg-orange-500 w-full" : "bg-white/10 w-0")} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Chosen One: Ultimate Artifact Section */}
        <TheChosenOne stats={stats} diagnosis={marketDiagnosis} />

        {/* Master Diagnostic Dashboard */}
        
        {/* Strategic Tier Selector - Moved Down Above Battlefield */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between bg-[#0D0D0D] border border-white/5 p-4 rounded-sm mb-6">
          <div className="flex gap-2 p-1 bg-white/5 rounded-sm w-fit border border-white/5">
            {[
              { id: 'DESTINY', label: '宿命層 (Macro)', icon: Target, tfs: DESTINY_TIMEFRAMES },
              { id: 'BATTLEFIELD', label: '戰場層 (Strategic)', icon: ShieldAlert, tfs: BATTLEFIELD_TIMEFRAMES },
              { id: 'TACTICAL', label: '揮刀層 (Tactical)', icon: Zap, tfs: TACTICAL_TIMEFRAMES }
            ].map(tier => (
              <button
                key={tier.id}
                onClick={() => {
                  setActiveTier(tier.id as any);
                  setSelectedTimeframe(tier.tfs[1]?.value || tier.tfs[0].value);
                }}
                className={cn(
                  "px-6 py-2 text-[10px] font-mono uppercase tracking-widest transition-all rounded-sm flex items-center gap-2 relative",
                  activeTier === tier.id 
                    ? "bg-orange-500 text-black font-bold shadow-[0_0_15px_rgba(249,115,22,0.4)]" 
                    : "text-white/40 hover:text-white hover:bg-white/5"
                )}
              >
                <tier.icon className="w-3 h-3" />
                {tier.label}
                {activeTier === tier.id && (
                    <motion.div layoutId="activeTier" className="absolute -bottom-1 left-0 right-0 h-0.5 bg-orange-500" />
                )}
              </button>
            ))}
          </div>

          {/* Physics Dimension Reference Table (物理維度參考表) */}
          <AnimatePresence mode="wait">
            <motion.div 
              key={activeTier}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="bg-white/[0.02] border-l-2 border-orange-500/30 pl-4 py-2 w-full lg:w-auto"
            >
              <div className="flex flex-wrap gap-x-8 gap-y-2">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-tighter">物理厚度 (Data Depth)</span>
                  <span className="text-[11px] font-mono text-white/80">
                    {activeTier === 'DESTINY' ? '300 根 (Bars)' : activeTier === 'BATTLEFIELD' ? '1200 根 (Bars)' : '1000 根 (Bars)'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-tighter">觀察跨度 (Observation Span)</span>
                  <span className="text-[11px] font-mono text-white/80">
                    {activeTier === 'DESTINY' ? '5 ~ 25 年 (Years)' : activeTier === 'BATTLEFIELD' ? '50 ~ 200 天 (Days)' : '3 ~ 21 天 (Days)'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-l border-white/10 pl-4">
                  {(activeTier === 'DESTINY' ? DESTINY_TIMEFRAMES : activeTier === 'BATTLEFIELD' ? BATTLEFIELD_TIMEFRAMES : TACTICAL_TIMEFRAMES).map(tf => {
                    const travelTimes: Record<string, string> = {
                      '1M': '2 ~ 4 年',
                      '1w': '3 ~ 6 個月',
                      '1d': '20 ~ 40 天',
                      '4h': '5 ~ 10 天',
                      '1h': '24 ~ 72 小時',
                      '30m': '8 ~ 16 小時',
                      '15m': '4 ~ 8 小時',
                      '5m': '1 ~ 3 小時'
                    };
                    const swingPercents: Record<string, string> = {
                      '1M': '50 ~ 200%',
                      '1w': '15 ~ 40%',
                      '1d': '8 ~ 18%',
                      '4h': '4 ~ 10%',
                      '1h': '1.5 ~ 4.5%',
                      '30m': '0.8 ~ 2.5%',
                      '15m': '0.5 ~ 1.8%',
                      '5m': '0.3 ~ 1.2%'
                    };
                    const scopeDesc: Record<string, string> = {
                      '1M': 'Binance 歷史全紀錄',
                      '1w': '涵蓋上一次減半至今',
                      '1d': '約 2.2 年橫跨牛熊',
                      '4h': '比特幣完整波段循環',
                      '1h': '主流共識籌碼位',
                      '30m': '約 20.8 天情緒走勢',
                      '15m': '約 10.4 天波動週期',
                      '5m': '約 3.4 天即時情緒'
                    };
                    return (
                      <div key={tf.value} className="flex flex-col min-w-[140px]">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-mono font-bold text-orange-400">{tf.label}</span>
                          <span className="text-[8px] font-mono text-white/20 uppercase tracking-tighter">{scopeDesc[tf.value] || ''}</span>
                        </div>
                        <div className="text-[9px] font-mono text-white/60 leading-tight">
                          Avg Travel: <span className="text-white/90">{travelTimes[tf.value] || '--'}</span>
                        </div>
                        <div className="text-[9px] font-mono text-white/60 leading-tight">
                          常規波幅: <span className="text-orange-300/80">{swingPercents[tf.value] || '--'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-6 bg-[#1A1A1A] px-4 py-2 rounded-sm border border-white/5">
                {[
                    { id: 'DESTINY', label: 'DST', tfs: DESTINY_TIMEFRAMES },
                    { id: 'BATTLEFIELD', label: 'BTL', tfs: BATTLEFIELD_TIMEFRAMES },
                    { id: 'TACTICAL', label: 'TAC', tfs: TACTICAL_TIMEFRAMES }
                ].map(tier => {
                    const avgCC = tier.tfs.reduce((acc, tf) => acc + (stats[tf.value]?.cc || 50), 0) / tier.tfs.length;
                    return (
                        <div key={tier.id} className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-white/20">{tier.label}</span>
                            <div className="w-20 h-1 bg-white/5 rounded-full overflow-hidden">
                                <div 
                                    className={cn("h-full transition-all duration-500", avgCC > 55 ? "bg-orange-500" : avgCC < 45 ? "bg-blue-500" : "bg-white/30")}
                                    style={{ width: `${avgCC}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left: Timeframe Switcher & Core Stats */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#0D0D0D] border border-white/5 p-6 rounded-sm space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <h2 className="font-mono text-xs uppercase tracking-widest text-white/40">
                    {activeTier === 'DESTINY' ? '宿命鏡頭 (Macro View)' : activeTier === 'BATTLEFIELD' ? '戰場監控 (Battlefield)' : '戰術執行 (Tactical Strike)'}
                  </h2>
                  <div className="flex items-center gap-2 mt-2">
                    {/* <button
                      onClick={() => setStructuralMoatActive(!structuralMoatActive)}
                      className={cn(
                        "px-3 py-1 text-[10px] font-mono uppercase tracking-widest transition-all rounded-sm border flex items-center gap-2",
                        structuralMoatActive 
                          ? "bg-purple-500/20 border-purple-500 text-purple-400 font-bold shadow-[0_0_15px_rgba(168,85,247,0.3)]" 
                          : "bg-white/5 border-white/10 text-white/40 hover:text-white"
                      )}
                    >
                      <Zap className={cn("w-3 h-3", structuralMoatActive ? "fill-current" : "")} />
                      {structuralMoatActive ? "防城河 (ACTIVE)" : "防城河 OFF"}
                    </button> */}
                  </div>
                </div>
                <div className="flex bg-white/5 p-1 rounded-sm self-start">
                  {(activeTier === 'DESTINY' ? DESTINY_TIMEFRAMES : activeTier === 'BATTLEFIELD' ? BATTLEFIELD_TIMEFRAMES : TACTICAL_TIMEFRAMES).map((tf) => (
                    <button
                      key={tf.value}
                      onClick={() => setSelectedTimeframe(tf.value)}
                      className={cn(
                        "px-4 py-1.5 text-[10px] font-mono uppercase tracking-widest transition-all",
                        selectedTimeframe === tf.value 
                          ? "bg-orange-500 text-black font-bold" 
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Stats Display */}
              {stats[selectedTimeframe] && (
                <div className="space-y-8">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-xs uppercase tracking-widest text-white/40 font-mono font-bold">CCP Index</span>
                          
                          {/* STRATEGIC SIGNAL BADGE */}
                          {(() => {
                            const s = stats[selectedTimeframe]!;
                            // Use the actual Overdrive type for signal detection if active, otherwise base CC
                            // Enhanced Signal Logic: Use indicator-specific previous values
                            const activeCC = isTurboActive 
                              ? (overdriveType === 'TURBO' ? s.turboCC : s.paCC)
                              : s.cc;
                            
                            const prevActiveCC = isTurboActive
                              ? (overdriveType === 'TURBO' ? s.prevTurboCC : s.prevPACC)
                              : s.prevCC;
                            
                            const isGoldenBuy = prevActiveCC < 15 && activeCC >= 40 && activeCC <= 60;
                            const isGoldenSell = prevActiveCC > 85 && activeCC >= 40 && activeCC <= 60;
                            const isExtremePanic = activeCC < 15;
                            const isExtremeEuphoria = activeCC > 85;

                            if (isGoldenBuy) return (
                              <motion.div 
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="px-2 py-0.5 bg-green-500 text-black text-[9px] font-black rounded-sm shadow-[0_0_15px_rgba(34,197,94,0.5)] flex items-center gap-1"
                              >
                                <ShieldCheck className="w-2.5 h-2.5" />
                                GOLDEN BUY PIVOT
                              </motion.div>
                            );
                            if (isGoldenSell) return (
                              <motion.div 
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="px-2 py-0.5 bg-red-500 text-black text-[9px] font-black rounded-sm shadow-[0_0_15px_rgba(239,68,68,0.5)] flex items-center gap-1"
                              >
                                <AlertTriangle className="w-2.5 h-2.5" />
                                GOLDEN SELL PIVOT
                              </motion.div>
                            );
                            if (isExtremePanic) return (
                              <div className="px-2 py-0.5 border border-red-500/50 text-red-500 text-[9px] font-bold rounded-sm animate-pulse">
                                EXTREME PANIC
                              </div>
                            );
                            if (isExtremeEuphoria) return (
                              <div className="px-2 py-0.5 border border-green-500/50 text-green-500 text-[9px] font-bold rounded-sm animate-pulse">
                                OVERHEATED
                              </div>
                            );
                            return null;
                          })()}
                          
                          {/* TURBO BOOST TOGGLE */}
                          <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-sm border border-white/10">
                            <button
                              onClick={() => {
                                if (!isTurboActive) setIsTurboActive(true);
                                setOverdriveType('TURBO');
                              }}
                              className={cn(
                                "flex items-center gap-1.5 px-2 py-0.5 rounded-sm transition-all",
                                isTurboActive && overdriveType === 'TURBO'
                                  ? "bg-orange-500 text-black font-black" 
                                  : "text-white/20 hover:text-white/40"
                              )}
                            >
                              <Zap className="w-3 h-3" />
                              <span className="text-[9px] uppercase tracking-widest">TURBO</span>
                            </button>
                            <button
                              onClick={() => {
                                if (!isTurboActive) setIsTurboActive(true);
                                setOverdriveType('PA');
                              }}
                              className={cn(
                                "flex items-center gap-1.5 px-2 py-0.5 rounded-sm transition-all",
                                isTurboActive && overdriveType === 'PA'
                                  ? "bg-blue-500 text-black font-black" 
                                  : "text-white/20 hover:text-white/40"
                              )}
                            >
                              <TrendingUp className="w-3 h-3" />
                              <span className="text-[9px] uppercase tracking-widest">PA</span>
                            </button>
                            {isTurboActive && (
                              <button 
                                onClick={() => setIsTurboActive(false)}
                                className="px-1 text-white/40 hover:text-white transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2 px-2 py-0.5 bg-white/5 rounded-sm border border-white/5">
                            <span className="text-[10px] font-mono text-white/20 uppercase">Prev:</span>
                            <span className="text-[11px] font-mono text-white/40 font-bold">
                              {stats[selectedTimeframe]!.prevCC.toFixed(1)}
                            </span>
                            <span className="text-[11px] font-mono text-white/20">|</span>
                            <span className="text-[11px] font-mono text-white/40">
                              ${stats[selectedTimeframe]!.prevPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                          </div>


                        </div>
                        <div className="flex items-center gap-2">
                          {!stats[selectedTimeframe]?.isBrake &&
                            !stats[selectedTimeframe]?.isPressing &&
                            stats[selectedTimeframe]?.state !== 'Reversal' && (
                              <span className="text-[10px] font-mono text-blue-400 animate-pulse uppercase tracking-tighter">[ Neutral Zone ]</span>
                            )}
                          <span className={cn(
                            "text-[10px] font-mono flex items-center gap-1",
                            stats[selectedTimeframe]!.velocity >= 0 ? "text-orange-400" : "text-blue-400"
                          )}>
                            {stats[selectedTimeframe]!.velocity >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {stats[selectedTimeframe]!.velocity.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-10">
                        {/* 左: CCP Index */}
                        <div className="flex flex-col">
                          <div className="text-[54px] font-mono font-bold tracking-tighter text-white flex items-baseline gap-2 leading-none">
                            {(stats[selectedTimeframe]?.cc ?? liveCC ?? 50).toFixed(1)}
                            <span className="text-sm text-white/20 font-light">/ 100</span>
                            <div className="flex items-center gap-1.5 ml-2">
                              <div className={cn(
                                "w-1.5 h-1.5 rounded-full animate-pulse",
                                isCloudMode ? "bg-cyan-500" : "bg-green-500"
                              )} />
                              <span className="text-[8px] font-mono text-white/20 uppercase">
                                {isCloudMode ? "Cloud Sync" : "Local Live"}
                              </span>
                            </div>
                          </div>
                          
                          {/* TACTICAL MANUAL BUTTON */}
                          {/* TACTICAL MANUAL BUTTON */}
                          <button 
                            onClick={() => setIsManualOpen(true)}
                            className="w-fit mt-2 group flex items-center gap-1.5 px-2 py-0.5 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-full transition-all"
                          >
                            <ShieldCheck className="w-2.5 h-2.5 text-blue-400 group-hover:scale-110 transition-transform" />
                            <span className="text-[9px] font-bold text-blue-400 tracking-wider">TACTICAL MANUAL</span>
                          </button>
                        </div>

                        {/* 右: Stacked Price Action (PA) & Turbo CC */}
                        {isTurboActive && (
                          <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex flex-col gap-4 border-l border-white/10 pl-8 py-1"
                          >
                            {/* 右上: Price Action (PA) */}
                            <div className={cn(
                              "flex flex-col gap-0.5 transition-all",
                              overdriveType === 'PA' ? "opacity-100 scale-105" : "opacity-30 scale-95"
                            )}>
                              <div className="flex items-center gap-2">
                                <Activity className={cn("w-2.5 h-2.5", overdriveType === 'PA' ? "text-blue-400 animate-pulse" : "text-white/20")} />
                                <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">Price Action (PA)</span>
                                {overdriveType === 'PA' && <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />}
                              </div>
                              <div className="flex items-baseline gap-2">
                                <span className={cn(
                                  "text-[29px] font-mono font-black tracking-tighter italic flex items-center gap-1 leading-none",
                                  stats[selectedTimeframe]!.paCC > stats[selectedTimeframe]!.prevPACC ? "text-green-500" :
                                  stats[selectedTimeframe]!.paCC < stats[selectedTimeframe]!.prevPACC ? "text-red-500" : "text-blue-400"
                                )}>
                                  {stats[selectedTimeframe]!.paCC.toFixed(1)}
                                  {stats[selectedTimeframe]!.paCC > stats[selectedTimeframe]!.prevPACC ? 
                                    <ArrowUp className="w-3.5 h-3.5 ml-0.5" /> : 
                                    stats[selectedTimeframe]!.paCC < stats[selectedTimeframe]!.prevPACC ? 
                                    <ArrowDown className="w-3.5 h-3.5 ml-0.5" /> : null
                                  }
                                </span>
                              </div>
                            </div>

                            {/* 右下: Turbo CC */}
                            <div className={cn(
                              "flex flex-col gap-0.5 transition-all",
                              overdriveType === 'TURBO' ? "opacity-100 scale-105" : "opacity-30 scale-95"
                            )}>
                              <div className="flex items-center gap-2">
                                <Zap className={cn("w-2.5 h-2.5", overdriveType === 'TURBO' ? "text-orange-500 animate-pulse fill-current" : "text-white/20")} />
                                <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest">Turbo CC</span>
                                {overdriveType === 'TURBO' && <div className="w-1 h-1 rounded-full bg-orange-500 animate-pulse" />}
                              </div>
                              <div className="flex items-baseline gap-2">
                                <span className={cn(
                                  "text-[29px] font-mono font-black tracking-tighter italic flex items-center gap-1 leading-none",
                                  stats[selectedTimeframe]!.turboCC > stats[selectedTimeframe]!.prevTurboCC ? "text-green-500" :
                                  stats[selectedTimeframe]!.turboCC < stats[selectedTimeframe]!.prevTurboCC ? "text-red-500" : "text-orange-400"
                                )}>
                                  {stats[selectedTimeframe]!.turboCC.toFixed(1)}
                                  {stats[selectedTimeframe]!.turboCC > stats[selectedTimeframe]!.prevTurboCC ? 
                                    <ArrowUp className="w-3.5 h-3.5 ml-0.5" /> : 
                                    stats[selectedTimeframe]!.turboCC < stats[selectedTimeframe]!.prevTurboCC ? 
                                    <ArrowDown className="w-3.5 h-3.5 ml-0.5" /> : null
                                  }
                                </span>
                              </div>
                            </div>

                            {signalState[selectedTimeframe]?.mode && (
                              <div className="flex flex-col gap-2 ml-4">
                                <span className={cn(
                                  "text-[8px] px-2 py-1 border rounded-full font-bold transition-all uppercase tracking-widest text-center",
                                  signalState[selectedTimeframe]!.mode === 'buy' ? "bg-green-500/20 text-green-400 border-green-500/30" :
                                  "bg-red-500/20 text-red-400 border-red-500/30"
                                )}>
                                  {signalState[selectedTimeframe]!.mode === 'buy' ? 'IMMEDIATE BUY' : 'IMMEDIATE SELL'}
                                </span>
                                {signalState[selectedTimeframe]?.lastOpenTime && (
                                  <div className="text-[8px] font-mono text-white/30 tracking-tight flex items-center gap-1 whitespace-nowrap">
                                    <div className="w-1 h-1 rounded-full bg-green-500/40" />
                                    Last Active: {new Date(signalState[selectedTimeframe]!.lastOpenTime!).toLocaleTimeString()}
                                  </div>
                                )}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Extreme Inertia Tracking (極端慣性追蹤) - Persistent UI */}
                  {stats[selectedTimeframe]?.extremeInertia && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Activity className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-white/60">極端慣性追蹤 (Extreme Inertia Tracking)</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* LAST UP EXTREME (CC 100+) */}
                        {stats[selectedTimeframe]!.extremeInertia?.lastUp && (
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn(
                              "p-4 rounded-sm border flex flex-col gap-3 relative overflow-hidden",
                              stats[selectedTimeframe]!.extremeInertia?.lastUp?.isActive 
                                ? "bg-orange-500/10 border-orange-500/30 text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.1)]" 
                                : "bg-white/5 border-white/10 text-white/40"
                            )}
                          >
                            <div className="flex items-center justify-between z-10">
                              <div className="flex items-center gap-2">
                                <TrendingUp className={cn("w-4 h-4", stats[selectedTimeframe]!.extremeInertia?.lastUp?.isActive ? "text-orange-400 animate-bounce" : "text-white/20")} />
                                <span className={cn("text-[10px] font-black uppercase tracking-widest", stats[selectedTimeframe]!.extremeInertia?.lastUp?.isActive ? "text-orange-400" : "text-white/40")}>
                                  上一次極大慣性 (Last CC 100+)
                                </span>
                              </div>
                              {stats[selectedTimeframe]!.extremeInertia?.lastUp?.isActive && (
                                <span className="text-[8px] bg-orange-500 text-black font-black px-1.5 py-0.5 rounded-sm animate-pulse">OVERDRIVE ACTIVE</span>
                              )}
                            </div>
                            <div className="flex items-end justify-between z-10">
                              <div className="flex flex-col">
                                <span className="text-[8px] opacity-50 uppercase font-mono tracking-tighter">極端高點價格 (Peak Price)</span>
                                <span className="text-xl font-mono font-black tabular-nums tracking-tighter text-white/90">
                                  ${stats[selectedTimeframe]!.extremeInertia?.lastUp?.price.toLocaleString()}
                                </span>
                              </div>
                              <div className="flex flex-col text-right">
                                <span className="text-[8px] opacity-50 uppercase font-mono tracking-tighter">當前偏差 (Current Delta)</span>
                                <span className={cn(
                                  "text-lg font-mono font-black tabular-nums",
                                  stats[selectedTimeframe]!.extremeInertia?.lastUp?.currentDelta > 0 ? "text-orange-400" : "text-white/60"
                                )}>
                                  {stats[selectedTimeframe]!.extremeInertia?.lastUp?.currentDelta > 0 ? '+' : ''}
                                  {stats[selectedTimeframe]!.extremeInertia?.lastUp?.currentDelta.toFixed(3)}%
                                </span>
                              </div>
                            </div>
                            <div className="text-[8px] font-mono opacity-30 italic mt-1 z-10">
                              Detected at {new Date(stats[selectedTimeframe]!.extremeInertia?.lastUp?.time).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })} (Cluster Peak CC: {stats[selectedTimeframe]!.extremeInertia?.lastUp?.peakCC.toFixed(1)})
                            </div>
                            <div className={cn(
                              "absolute top-0 right-0 w-24 h-24 blur-3xl opacity-10 -mr-12 -mt-12 rounded-full",
                              stats[selectedTimeframe]!.extremeInertia?.lastUp?.isActive ? "bg-orange-500" : "bg-white"
                            )} />
                          </motion.div>
                        )}

                        {/* LAST DOWN EXTREME (CC 0-) */}
                        {stats[selectedTimeframe]!.extremeInertia?.lastDown && (
                          <motion.div 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn(
                              "p-4 rounded-sm border flex flex-col gap-3 relative overflow-hidden",
                              stats[selectedTimeframe]!.extremeInertia?.lastDown?.isActive 
                                ? "bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.1)]" 
                                : "bg-white/5 border-white/10 text-white/40"
                            )}
                          >
                            <div className="flex items-center justify-between z-10">
                              <div className="flex items-center gap-2">
                                <TrendingDown className={cn("w-4 h-4", stats[selectedTimeframe]!.extremeInertia?.lastDown?.isActive ? "text-blue-400 animate-bounce" : "text-white/20")} />
                                <span className={cn("text-[10px] font-black uppercase tracking-widest", stats[selectedTimeframe]!.extremeInertia?.lastDown?.isActive ? "text-blue-400" : "text-white/40")}>
                                  上一次極小慣性 (Last CC 0-)
                                </span>
                              </div>
                              {stats[selectedTimeframe]!.extremeInertia?.lastDown?.isActive && (
                                <span className="text-[8px] bg-blue-500 text-black font-black px-1.5 py-0.5 rounded-sm animate-pulse">FREEFALL ACTIVE</span>
                              )}
                            </div>
                            <div className="flex items-end justify-between z-10">
                              <div className="flex flex-col">
                                <span className="text-[8px] opacity-50 uppercase font-mono tracking-tighter">極端低點價格 (Trough Price)</span>
                                <span className="text-xl font-mono font-black tabular-nums tracking-tighter text-white/90">
                                  ${stats[selectedTimeframe]!.extremeInertia?.lastDown?.price.toLocaleString()}
                                </span>
                              </div>
                              <div className="flex flex-col text-right">
                                <span className="text-[8px] opacity-50 uppercase font-mono tracking-tighter">當前偏差 (Current Delta)</span>
                                <span className={cn(
                                  "text-lg font-mono font-black tabular-nums",
                                  stats[selectedTimeframe]!.extremeInertia?.lastDown?.currentDelta > 0 ? "text-orange-400" : "text-blue-400"
                                )}>
                                  {stats[selectedTimeframe]!.extremeInertia?.lastDown?.currentDelta > 0 ? '+' : ''}
                                  {stats[selectedTimeframe]!.extremeInertia?.lastDown?.currentDelta.toFixed(3)}%
                                </span>
                              </div>
                            </div>
                            <div className="text-[8px] font-mono opacity-30 italic mt-1 z-10">
                              Detected at {new Date(stats[selectedTimeframe]!.extremeInertia?.lastDown?.time).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })} (Cluster Trough CC: {stats[selectedTimeframe]!.extremeInertia?.lastDown?.peakCC.toFixed(1)})
                            </div>
                            <div className={cn(
                              "absolute top-0 right-0 w-24 h-24 blur-3xl opacity-10 -mr-12 -mt-12 rounded-full",
                              stats[selectedTimeframe]!.extremeInertia?.lastDown?.isActive ? "bg-blue-500" : "bg-white"
                            )} />
                          </motion.div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 border border-white/5 rounded-sm space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">RSI</span>
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          stats[selectedTimeframe]!.rsi > 65 ? "bg-orange-500 shadow-[0_0_8px_#f97316]" : 
                          stats[selectedTimeframe]!.rsi < 35 ? "bg-blue-500 shadow-[0_0_8px_#3b82f6]" : "bg-white/20"
                        )} />
                      </div>
                      <div className={cn(
                        "text-xl font-mono font-bold",
                        stats[selectedTimeframe]!.rsi > 65 ? "text-orange-400" : stats[selectedTimeframe]!.rsi < 35 ? "text-blue-400" : "text-white/80"
                      )}>
                        {stats[selectedTimeframe]!.rsi.toFixed(1)}
                      </div>
                    </div>
                    <div className="p-4 bg-white/5 border border-white/5 rounded-sm space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono">Kinetic Energy (動能)</span>
                        {stats[selectedTimeframe]!.kineticEnergy > 100 && (
                          <div className={cn(
                            "px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter shadow-sm",
                            stats[selectedTimeframe]!.kineticEnergy > 250 ? "bg-red-500 text-white animate-pulse" : "bg-orange-500 text-black font-bold"
                          )}>
                            {stats[selectedTimeframe]!.kineticEnergy > 250 ? 'Extreme High' : 'Strategic Momentum'}
                          </div>
                        )}
                      </div>
                      <div className={cn(
                        "text-xl font-mono font-bold",
                        stats[selectedTimeframe]!.kineticEnergy > 250 ? "text-red-400" : stats[selectedTimeframe]!.kineticEnergy > 100 ? "text-orange-400" : "text-white/80"
                      )}>
                        {stats[selectedTimeframe]!.kineticEnergy.toFixed(2)}
                      </div>
                      {stats[selectedTimeframe]!.kineticEnergy > 250 && (
                        <div className="text-[8px] font-mono text-red-500/60 uppercase leading-tight font-bold italic">
                           *物理警示：極高動能，嚴防情緒穿透 (Blow Through)
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* System Logic Monitor (Heartbeat) */}
            <div className="bg-[#0D0D0D] border border-white/5 p-4 rounded-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-3 h-3 text-blue-400" />
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Logic Monitor (Heartbeat)</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-1 h-1 bg-blue-400 rounded-full animate-pulse" />
                  <span className="text-[8px] font-mono text-blue-400 uppercase">System Active</span>
                </div>
              </div>

              {/* 市場淨力 (Net Force) - NEW PORT FROM PATCH */}
              <div className="space-y-2 p-3 bg-black/40 border border-white/5 rounded-sm">
                 <div className="flex justify-between items-center">
                   <span className="text-[9px] text-white/60 font-mono uppercase tracking-widest">市場淨力 (Net Force)</span>
                   <span className={cn("text-[10px] font-mono font-bold", (stats[selectedTimeframe]?.netForce || 0) > 0 ? "text-emerald-400" : "text-red-400")}>
                      {((stats[selectedTimeframe]?.netForce || 0) * 100).toFixed(2)}%
                   </span>
                 </div>
                 <div className="relative h-2 bg-white/5 rounded-full overflow-hidden flex items-center">
                    <div className="absolute left-1/2 w-px h-full bg-white/20 z-10" />
                    <div 
                      className={cn("h-full transition-all duration-500", (stats[selectedTimeframe]?.netForce || 0) > 0 ? "bg-emerald-500" : "bg-red-500")}
                      style={{ 
                        width: `${Math.min(50, Math.abs(stats[selectedTimeframe]?.netForce || 0) * 50)}%`,
                        marginLeft: (stats[selectedTimeframe]?.netForce || 0) > 0 ? '50%' : 'auto',
                        marginRight: (stats[selectedTimeframe]?.netForce || 0) < 0 ? '50%' : 'auto'
                      }}
                    />
                 </div>
                 {/* 蓄勢/派貨文字診斷 */}
                 {stats[selectedTimeframe]?.netForce && stats[selectedTimeframe]!.netForce > 0.05 && (
                   <div className="text-[8px] text-emerald-400 font-bold flex items-center gap-1">
                     <div className="w-1 h-1 bg-emerald-500 rounded-full animate-ping" />
                     蓄勢訊號：強力持有中，價格滯漲即為吸籌
                   </div>
                 )}
                 {stats[selectedTimeframe]?.netForce && stats[selectedTimeframe]!.netForce < -0.15 && (
                   <div className="text-[8px] text-red-400 font-bold flex items-center gap-1">
                     <div className="w-1 h-1 bg-red-500 rounded-full animate-ping" />
                     派發訊號：主力派貨中，嚴防情緒過熱後的踩踏
                   </div>
                 )}
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-white/5 rounded-sm">
                  <div className="text-[7px] text-white/20 font-mono uppercase mb-1">Velocity (當前速度)</div>
                  <div className={cn(
                    "text-xs font-mono font-bold",
                    (stats[selectedTimeframe]?.velocity || 0) >= 0 ? "text-orange-400" : "text-blue-400"
                  )}>
                    {(stats[selectedTimeframe]?.velocity || 0) > 0 ? '+' : ''}
                    {(stats[selectedTimeframe]?.velocity || 0).toFixed(3)}
                  </div>
                </div>
                <div className="p-2 bg-white/5 rounded-sm">
                  <div className="text-[7px] text-white/20 font-mono uppercase mb-1">Directional Force (作用力)</div>
                  <div className={cn(
                    "text-xs font-mono font-bold",
                    !(stats[selectedTimeframe]?.isBrake) ? "text-orange-400" : "text-blue-400"
                  )}>
                    {stats[selectedTimeframe]?.isBrake ? '減弱 (-)' : '增力 (+)'}
                    {stats[selectedTimeframe]?.isBrake && (
                      <span className="ml-2 text-[8px] font-mono px-1 rounded-sm bg-white/10 text-white/60">
                        BRAKE
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className={cn(
                  "p-2 rounded-sm transition-all border",
                  stats[selectedTimeframe]?.isBrake ? "bg-green-500/20 border-green-500/50 animate-pulse" : "bg-white/5 border-transparent"
                )}>
                  <div className="flex justify-between items-center mb-1">
                    <div className="text-[7px] text-white/20 font-mono uppercase">Brake System (剎車系統)</div>
                    {stats[selectedTimeframe]?.isHardBrake && (
                      <span className="text-[6px] font-mono px-1 rounded-full bg-green-500/20 text-green-400">
                        HARD (徹底踩死)
                      </span>
                    )}
                  </div>
                  <div className={cn(
                    "text-xs font-mono font-bold",
                    stats[selectedTimeframe]?.isBrake ? "text-green-400" : "text-white/20"
                  )}>
                    {stats[selectedTimeframe]?.isBrake ? "ACTIVE (動能減弱中)" : "OFF"}
                  </div>
                </div>

                {/* Membrane (阻力膜) - Pressure Analysis Background */}
                <div className={cn(
                  "p-2 rounded-sm transition-all border relative overflow-hidden",
                  stats[selectedTimeframe]?.isPressing 
                    ? (stats[selectedTimeframe]!.cc > 50 ? "bg-orange-500/20 border-orange-500/50" : "bg-blue-500/20 border-blue-500/50") 
                    : (stats[selectedTimeframe]?.isBPZone ? "bg-purple-500/20 border-purple-500/50 animate-pulse" : "bg-white/5 border-transparent")
                )}>
                   {/* Background Pressure Indicator */}
                   {stats[selectedTimeframe]?.isPressing && (
                      <motion.div 
                        className="absolute inset-x-0 bottom-0 bg-white/5 h-full pointer-events-none z-0"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      />
                   )}
                   <div className="relative z-10">
                      <div className="flex justify-between items-center mb-1">
                        <div className="text-[7px] text-white/20 font-mono uppercase">Membrane (阻力膜)</div>
                        {stats[selectedTimeframe]?.isPressing && (
                          <span className="text-[6px] font-mono px-1 rounded-full bg-white/10 text-white/40 uppercase">Pressure Active</span>
                        )}
                      </div>
                      <div className={cn(
                        "text-xs font-mono font-bold flex items-center justify-between",
                        stats[selectedTimeframe]?.isPressing 
                          ? (stats[selectedTimeframe]!.cc > 50 ? "text-orange-400" : "text-blue-400") 
                          : (stats[selectedTimeframe]?.isBPZone ? "text-purple-400" : "text-white/20")
                      )}>
                        <span>{stats[selectedTimeframe]?.isPressing ? "PRESSING" : (stats[selectedTimeframe]?.isBPZone ? "BREAKING" : "OFF")}</span>
                        {stats[selectedTimeframe]?.isPressing && (
                          <span className="text-[7px] font-mono text-white/30">
                            P: {Math.floor(Math.abs(stats[selectedTimeframe]!.cc - 50) * 2)}
                          </span>
                        )}
                      </div>
                   </div>
                </div>
              </div>

              {/* Super Power | Blow Through integration into Heartbeat */}
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-white/5">
                <div className={cn(
                  "p-2 border rounded-sm flex items-center justify-between",
                  stats[selectedTimeframe]?.isOverpowered ? "bg-orange-600/20 border-orange-500 animate-pulse" : "bg-white/10 border-white/10"
                )}>
                  <span className="text-[8px] font-mono text-white/40 uppercase">Super Power</span>
                  <span className={cn("text-[9px] font-mono font-bold", stats[selectedTimeframe]?.isOverpowered ? "text-orange-400" : "text-white/20")}>
                    {stats[selectedTimeframe]?.isOverpowered ? "TURBO" : "OFF"}
                  </span>
                </div>
                <div className={cn(
                  "p-2 border rounded-sm flex items-center justify-between",
                  blowThroughContext[selectedTimeframe]?.active ? "bg-red-500/20 border-red-500 animate-pulse" : "bg-white/10 border-white/10"
                )}>
                  <span className="text-[8px] font-mono text-white/40 uppercase">Blow Through</span>
                  <span className={cn("text-[9px] font-mono font-bold", blowThroughContext[selectedTimeframe]?.active ? "text-red-500" : "text-white/20")}>
                    {blowThroughContext[selectedTimeframe]?.active ? "ON" : "OFF"}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Signal Status Summary */}
            <div className="bg-[#0D0D0D] border border-white/5 p-4 rounded-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-3 h-3 text-orange-500" />
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Live Signal Status</span>
                </div>
                <span className="text-[8px] font-mono text-white/20 uppercase">{selectedTimeframe.toUpperCase()} Mode</span>
              </div>
              
              <div className="grid grid-cols-1 gap-2">
                <div className={cn(
                  "p-2 border rounded-sm flex flex-col gap-1",
                  reversalTimestamps[selectedTimeframe]
                    ? (stats[selectedTimeframe]?.cc < 50 ? "bg-green-500/10 border-green-500/30" : "bg-orange-500/10 border-orange-500/30")
                    : "bg-white/5 border-white/5"
                )}>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-white/40 uppercase">Reversal Detection (反轉訊號)</span>
                    <span className={cn(
                      "text-[9px] font-mono font-bold", 
                      reversalTimestamps[selectedTimeframe]
                        ? (stats[selectedTimeframe]?.cc < 50 ? "text-green-400" : "text-orange-400")
                        : "text-white/20"
                    )}>
                      {reversalTimestamps[selectedTimeframe] ? "ACTIVE" : "OFF"}
                    </span>
                  </div>
                  {reversalTimestamps[selectedTimeframe] && (
                    <div className="text-[7px] font-mono text-white/40 flex justify-between">
                      <span>{new Date(reversalTimestamps[selectedTimeframe]!).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="font-bold underline">PHYSICS CONFIRMED</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Reversal Physics Navigator (Unified Module) */}
              <div className="bg-[#0D0D0D] border border-white/5 p-4 rounded-sm space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                   <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-white/60" />
                      <h3 className="text-[10px] font-mono font-bold text-white/80 uppercase tracking-wider">Reversal Physics Navigator</h3>
                   </div>
                   <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-green-500/20 rounded-full animate-pulse" />
                      <span className="text-[8px] font-mono text-white/40 uppercase">Unified Physics Sync</span>
                   </div>
                </div>

                {(() => {
                  const analytics = reversalAnalytics[selectedTimeframe];
                  const liveStat = stats[selectedTimeframe];
                  const liveCC = liveStat?.cc ?? 50;
                  
                  if (!analytics || !liveStat) return (
                    <div className="py-8 flex flex-col items-center justify-center space-y-3">
                       <div className="relative">
                          <Navigation className="w-8 h-8 text-white/10 rotate-45" />
                          <div className="absolute inset-0 border border-dashed border-white/10 rounded-full animate-spin-slow" />
                       </div>
                       <p className="text-[9px] font-mono uppercase tracking-widest text-center text-white/20">
                          Syncing Physics Analytics...
                       </p>
                    </div>
                  );

                  const ctx = pressureContext[selectedTimeframe];
                  const isOverspeed = Math.abs(liveStat.velocity) > 1.2;
                  
                  // Predictive Prices
                  const unitValue = liveStat.ccUnitValue || 100;
                  const pAt50 = Math.floor(livePrice + (50 - liveCC) * unitValue);
                  const pAt0 = Math.floor(livePrice + (0 - liveCC) * unitValue);
                  const pAt100 = Math.floor(livePrice + (100 - liveCC) * unitValue);

                  // Time Estimation Helpers
                  const targetHours = liveCC < 50 ? analytics.avgHoursToBottom : analytics.avgHoursToTop;
                  const hoursPerCC = targetHours / 30; // Assuming ~30 CC reversal range as baseline
                  const hoursTo0 = Math.abs(liveCC - 0) * hoursPerCC;
                  const hoursTo50 = Math.abs(liveCC - 50) * hoursPerCC;
                  const hoursTo100 = Math.abs(liveCC - 100) * hoursPerCC;

                  const formatTime = (h: number) => {
                    const totalMs = h * 3600000;
                    const hh = Math.floor(totalMs / 3600000);
                    const mm = Math.floor((totalMs % 3600000) / 60000);
                    return `${hh}h ${mm}m`;
                  };

                  return (
                    <div className={cn(
                      "p-4 rounded-sm space-y-4 border relative overflow-hidden transition-all duration-700",
                      liveCC < 50 ? "bg-blue-600/10 border-blue-500/20" : "bg-orange-600/10 border-orange-500/20"
                    )}>
                      {/* Overlimit Warning Overlay */}
                      {isOverspeed && (
                        <div className="absolute top-0 right-0 p-2 z-20">
                           <div className="flex items-center gap-1 px-2 py-0.5 bg-red-500 rounded-sm animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]">
                              <Activity className="w-3 h-3 text-white" />
                              <span className="text-[7.5px] font-mono font-black text-white uppercase tracking-tighter">Overlimit</span>
                           </div>
                        </div>
                      )}

                      <div className="flex justify-between items-start relative z-10">
                        <div className="space-y-1">
                          <div className="text-[10px] font-mono text-white/40 uppercase">Est. Time to CC50</div>
                          <div className="text-3xl font-mono font-black tracking-tighter text-white">
                            {formatTime(hoursTo50)}
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <div className="text-[10px] font-mono text-white/40 uppercase">Momentum State</div>
                          <div className={cn(
                            "text-xs font-mono font-bold uppercase",
                            liveCC < 50 ? "text-blue-400" : "text-orange-400"
                          )}>
                            {liveCC < 25 ? "Focus Zone" : (liveCC > 75 ? "Warning Zone" : "Neutral Zone")}
                          </div>
                        </div>
                      </div>

                      {/* Physics Spectrum Bar */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] font-mono text-white/40 mb-1">
                          <span className={cn(liveCC < 25 && "text-blue-400 font-bold")}>PHYSICAL (CC18)</span>
                          <span className="font-bold text-white">TARGET (CC50)</span>
                          <span className={cn(liveCC > 75 && "text-orange-400 font-bold")}>BOUNDARY</span>
                        </div>

                        <div className="relative h-10 flex items-center group">
                          {/* Segmented Track */}
                          <div className="absolute inset-0 flex rounded-sm overflow-hidden border border-white/5">
                            <div className="w-[25%] h-full bg-blue-500/20 border-r border-white/5" />
                            <div className="w-[50%] h-full bg-purple-500/10 border-r border-white/5" />
                            <div className="w-[25%] h-full bg-orange-500/20" />
                          </div>

                          {/* Target Line (CC50) */}
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/40 z-10" />

                          {/* Milestones Prices Overlay */}
                          <div className="absolute inset-x-0 -top-8 flex justify-between px-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                             <div className="bg-black/80 px-1.5 py-0.5 rounded border border-white/10">
                                <span className="text-[8px] font-mono text-blue-400">${pAt0.toLocaleString()}</span>
                             </div>
                             <div className="bg-black/80 px-1.5 py-0.5 rounded border border-white/10">
                                <span className="text-[8px] font-mono text-white">${pAt50.toLocaleString()}</span>
                             </div>
                             <div className="bg-black/80 px-1.5 py-0.5 rounded border border-white/10">
                                <span className="text-[8px] font-mono text-orange-400">${pAt100.toLocaleString()}</span>
                             </div>
                          </div>

                          {/* Pointer (Market Cursor) */}
                          <motion.div 
                            className={cn(
                              "absolute top-0 bottom-0 w-1 z-20 transition-colors duration-300",
                              isOverspeed ? "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]" : "bg-white shadow-[0_0_15px_rgba(255,255,255,0.6)]"
                            )}
                            initial={false}
                            animate={{ left: `${liveCC}%` }}
                            transition={{ type: "spring", stiffness: 100, damping: 20 }}
                          >
                            <div className={cn(
                              "absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full border border-white/20",
                              isOverspeed ? "bg-red-500" : "bg-white"
                            )} />
                            <div className={cn(
                              "absolute -bottom-4 left-1/2 -translate-x-1/2 text-white text-[8px] font-mono font-bold px-1 rounded-sm",
                              isOverspeed ? "bg-red-500" : "bg-black/60 border border-white/10"
                            )}>
                              {liveCC.toFixed(1)}
                            </div>
                          </motion.div>
                        </div>
                      </div>

                      {/* Milestones Info Grid with Time Estimates */}
                      <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/5">
                        <div className="space-y-0.5">
                          <span className="text-[7.5px] font-mono text-white/30 uppercase block">Dist to CC0</span>
                          <span className="text-[10px] font-mono font-bold text-blue-400">{formatTime(hoursTo0)}</span>
                          <span className="text-[9px] font-mono text-white/60 block">${pAt0.toLocaleString()}</span>
                        </div>
                        <div className="space-y-0.5 text-center">
                          <span className="text-[7.5px] font-mono text-white/30 uppercase block">Dist to CC50</span>
                          <span className="text-[10px] font-mono font-bold text-white">{formatTime(hoursTo50)}</span>
                          <span className="text-[9px] font-mono text-white/60 block">${pAt50.toLocaleString()}</span>
                        </div>
                        <div className="space-y-0.5 text-right">
                          <span className="text-[7.5px] font-mono text-white/30 uppercase block">Dist to CC100</span>
                          <span className="text-[10px] font-mono font-bold text-orange-400">{formatTime(hoursTo100)}</span>
                          <span className="text-[9px] font-mono text-white/60 block">${pAt100.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Strategic Layers Container */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Strategic Exit Layers (Moved) */}
              {marketDiagnosis?.upsideLayers && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#1A1A1A]/50 border border-white/10 p-4 rounded-sm space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-green-400" />
                    <span className="text-[10px] font-mono font-bold text-green-400 uppercase tracking-widest">向上三層戰略排盤 (Strategic Exit Layers)</span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {marketDiagnosis.upsideLayers.map((layer, idx) => (
                      <div key={idx} className="p-3 bg-white/5 border border-white/5 rounded-sm space-y-3 relative overflow-hidden group hover:border-green-500/30 transition-colors">
                        <div className="absolute top-0 right-0 p-1 bg-white/10 text-[6px] font-mono text-white/40 uppercase">
                          Prob: {layer.probability}%
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <div className="text-[9px] font-mono text-white/40 uppercase">{layer.label}</div>
                            {layer.deltaPct !== undefined && (
                              <div className="text-[10px] font-mono font-bold text-green-400">
                                +{layer.deltaPct.toFixed(1)}%
                              </div>
                            )}
                          </div>
                          <div className="text-xl font-mono font-black text-white">${layer.price.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-[9px] font-mono text-white/60 leading-tight line-clamp-2 h-6">
                            {layer.description}
                          </p>
                          <div className="pt-2 border-t border-white/5">
                            <div className="text-[8px] font-mono text-green-400/60 uppercase mb-1">佈局策略</div>
                            <p className="text-[9px] font-mono text-green-400/90 leading-tight italic line-clamp-2 h-6">
                              {layer.strategy}
                            </p>
                          </div>
                        </div>
                        <div className="absolute bottom-0 left-0 h-0.5 bg-green-500/30" style={{ width: `${layer.probability}%` }} />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Strategic Entry Layers (Moved) */}
              {marketDiagnosis?.downsideLayers && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#1A1A1A]/50 border border-white/10 p-4 rounded-sm space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-orange-400" />
                    <span className="text-[10px] font-mono font-bold text-orange-400 uppercase tracking-widest">向下三層戰略排盤 (Strategic Entry Layers)</span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {marketDiagnosis.downsideLayers.map((layer, idx) => (
                      <div key={idx} className="p-3 bg-white/5 border border-white/5 rounded-sm space-y-3 relative overflow-hidden group hover:border-orange-500/30 transition-colors">
                        <div className="absolute top-0 right-0 p-1 bg-white/10 text-[6px] font-mono text-white/40 uppercase">
                          Prob: {layer.probability}%
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <div className="text-[9px] font-mono text-white/40 uppercase">{layer.label}</div>
                            {layer.deltaPct !== undefined && (
                              <div className="text-[10px] font-mono font-black text-orange-400">
                                {layer.deltaPct.toFixed(1)}%
                              </div>
                            )}
                          </div>
                          <div className="text-xl font-mono font-black text-white">${layer.price.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-[9px] font-mono text-white/60 leading-tight line-clamp-2 h-6">
                            {layer.description}
                          </p>
                          <div className="pt-2 border-t border-white/5">
                            <div className="text-[8px] font-mono text-orange-400/60 uppercase mb-1">佈局策略</div>
                            <p className="text-[9px] font-mono text-orange-400/90 leading-tight italic line-clamp-2 h-6">
                              {layer.strategy}
                            </p>
                          </div>
                        </div>
                        <div className="absolute bottom-0 left-0 h-0.5 bg-orange-500/30" style={{ width: `${layer.probability}%` }} />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>


            {/* 策略師據點系統 (Ladder Wall) */}
            <div className="grid grid-cols-1 gap-6">
              <LadderWall 
                data={
                  marketDiagnosis?.ladderData?.destiny[selectedTimeframe] || 
                  marketDiagnosis?.ladderData?.battlefield[selectedTimeframe] || 
                  marketDiagnosis?.ladderData?.tactical[selectedTimeframe]
                } 
                allData={marketDiagnosis?.ladderData}
                timeframe={selectedTimeframe === '1d' ? '24H' : selectedTimeframe.toUpperCase()}
              />
            </div>

            {/* CCP Cycle Monitor Panel (Moved) */}
            <CycleMonitor 
              history={dailyHistory} 
              currentPrice={livePrice} 
              isExhaustedBounce={stats[selectedTimeframe]?.isExhaustedBounce}
            />

            {/* Support Shift Block */}
            <div className="space-y-4">
              {/* Always show Support Shift if it's significant */}
              {marketDiagnosis?.supportShift.direction !== 'stable' && (
                <div className="bg-[#0D0D0D] border border-white/5 p-4 rounded-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center",
                      marketDiagnosis?.supportShift.direction === 'up' ? "bg-orange-500/20" : "bg-blue-500/20"
                    )}>
                      <TrendingUp className={cn("w-4 h-4", marketDiagnosis?.supportShift?.direction === 'up' ? "text-orange-400" : "text-blue-400")} />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-white/40 uppercase">技術支持位動態</div>
                      <div className={cn(
                        "text-xs font-mono font-bold",
                        marketDiagnosis?.supportShift?.direction === 'up' ? "text-orange-400" : "text-blue-400"
                      )}>
                        {marketDiagnosis?.supportShift?.msg}
                      </div>
                      {marketDiagnosis?.supportShift?.price && (
                        <div className="text-[10px] font-mono text-white/60 mt-1 font-black">
                          核心支持位：${marketDiagnosis.supportShift.price.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[8px] font-mono text-white/20 uppercase">支撐強度</div>
                    <div className="text-sm font-mono font-bold text-white">{(marketDiagnosis?.supportShift?.strength ?? 0).toFixed(0)}%</div>
                  </div>
                </div>
              )}
            </div>



            {/* CCP Cycle Monitor (Re-integrated) */}
            {cycleStats[selectedTimeframe] && (
              <div className="bg-[#0D0D0D] border border-orange-500/30 p-6 rounded-sm space-y-6 overflow-hidden relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-orange-500" />
                    <h2 className="font-mono text-sm uppercase tracking-widest text-white">CCP Cycle Monitor</h2>
                    <span className="text-[10px] font-mono text-white/20 uppercase tracking-widest px-2 py-0.5 border border-white/5 rounded-sm">Historical 200D Analysis</span>
                  </div>
                </div>

                <div className="relative h-64 bg-white/5 rounded-sm border border-white/5 p-4 flex flex-col justify-end">
                  {/* Grid Lines */}
                  {[0, 10, 20, 50, 80, 90, 100].map(level => (
                    <div key={level} className="absolute w-full h-px bg-white/5 left-0" style={{ bottom: `${level}%` }}>
                      <span className="absolute right-2 -top-1.5 text-[6px] font-mono text-white/20">{level}</span>
                    </div>
                  ))}

                  {/* Tactical Zones Integration */}
                  <div className="absolute top-0 left-0 w-full h-[5%] bg-red-500/20 border-b border-red-500/30 flex items-center justify-end px-4 z-10">
                    <span className="text-[8px] font-mono text-red-400 font-black uppercase tracking-tighter">Physics Limit [95-100]</span>
                  </div>
                  <div className="absolute top-[5%] left-0 w-full h-[10%] bg-orange-500/10 border-b border-orange-500/20 flex items-center justify-end px-4 z-10">
                    <span className="text-[8px] font-mono text-orange-400/60 font-bold uppercase tracking-tighter">Premium Zone [85-95]</span>
                  </div>
                  
                  <div className="absolute top-[15%] left-0 w-full h-[60%] bg-white/[0.02] flex items-center justify-center z-0">
                    <span className="text-[10px] font-mono text-white/5 uppercase tracking-[0.5em] rotate-12">Structural Equilibrium</span>
                  </div>

                  <div className="absolute bottom-[10%] left-0 w-full h-[15%] bg-blue-500/10 border-t border-blue-500/20 flex items-center justify-end px-4 z-10">
                    <span className="text-[8px] font-mono text-blue-400/60 font-bold uppercase tracking-tighter">Under-Valuation [10-25]</span>
                  </div>
                  <div className="absolute bottom-0 left-0 w-full h-[10%] bg-blue-600/20 border-t border-blue-500/40 flex items-center justify-end px-4 z-10">
                    <span className="text-[8px] font-mono text-blue-300 font-black uppercase tracking-tighter">Physics Cellar [0-10]</span>
                  </div>

                  {/* Visualization Area */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                     <div className="w-48 h-48 border-2 border-white/20 rounded-full flex items-center justify-center">
                        <div className="w-32 h-32 border border-white/10 rounded-full" />
                     </div>
                  </div>

                  {/* Highlight Circle (IDX) */}
                  <div className="absolute top-1/2 left-1/4 -translate-y-1/2 -translate-x-1/2">
                    <div className="w-20 h-20 border-2 border-orange-500 rounded-full flex flex-col items-center justify-center bg-[#0D0D0D] shadow-[0_0_20px_rgba(249,115,22,0.3)]">
                      <span className="text-[8px] font-mono text-white/40 uppercase">IDX</span>
                      <span className="text-xl font-mono font-black text-white">{cycleStats[selectedTimeframe]?.totalCycles || 0}</span>
                    </div>
                  </div>
                  
                  {/* Labels for Reversal stats */}
                  <div className="absolute bottom-1/4 right-10 flex flex-col items-end gap-1">
                    <span className="text-[8px] font-mono text-white/30 uppercase">High Risk (+20 to Super)</span>
                    <span className="text-[8px] font-mono text-white/20 uppercase">Buffer Zone (-20 to +20)</span>
                    <span className="text-[8px] font-mono text-white/30 uppercase">Focus Zone (Super to -20)</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-orange-500/5 border border-orange-500/20 rounded-sm">
                    <div className="text-[8px] font-mono text-orange-400 uppercase font-bold mb-1">Avg Hours to Top Reversal</div>
                    <div className="text-2xl font-mono font-bold text-white flex items-baseline gap-1">
                      {(cycleStats[selectedTimeframe]?.avgNeutralToHigh || 0).toFixed(1)} <span className="text-xs text-white/40">Hours</span>
                    </div>
                    <div className="text-[8px] font-mono text-white/20 mt-1 uppercase">
                      Based on {cycleStats[selectedTimeframe]?.totalCycles || 0} full cycles (Idx &gt; 0 to &lt; 0)
                    </div>
                  </div>
                  <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-sm">
                    <div className="text-[8px] font-mono text-blue-400 uppercase font-bold mb-1">Avg Hours to Bottom Reversal</div>
                    <div className="text-2xl font-mono font-bold text-white flex items-baseline gap-1">
                      {(cycleStats[selectedTimeframe]?.avgHighToNeutral || 0).toFixed(1)} <span className="text-xs text-white/40">Hours</span>
                    </div>
                    <div className="text-[8px] font-mono text-white/20 mt-1 uppercase">
                      Based on {cycleStats[selectedTimeframe]?.totalCycles || 0} full cycles (Idx &lt; 0 to &gt; 0)
                    </div>
                  </div>
                </div>

                <p className="text-[8px] font-mono text-white/20 italic">
                  * Calculation: From first "Pressure" light to peak/reversal point. Only counting events that successfully crossed the 50 (Idx 0) line.
                </p>
              </div>
            )}

            <HourlyMonitoringSystem 
              hourlyHistory={hourlyHistory}
              extremeMilestones={extremeMilestones}
              logPage={logPage}
              setLogPage={setLogPage}
              LOGS_PER_PAGE={LOGS_PER_PAGE}
            />

            {/* Inertia Map & Vacuum Monitor Panel */}
            <div className="bg-[#0D0D0D] border border-white/5 p-6 rounded-sm space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-orange-500" />
                  <h2 className="font-mono text-xs uppercase tracking-widest text-white/40">Inertia Map & Vacuum Monitor (慣性階梯與真空監測)</h2>
                </div>
                <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-sm border border-white/10">
                  {[
                    { type: '6M', label: '6個月' },
                    { type: '3M', label: '3個月' },
                    { type: '1M', label: '1個月' }
                  ].map(item => (
                    <button
                      key={item.type}
                      onClick={() => setInertiaLookbackType(item.type as any)}
                      className={cn(
                        "px-2 py-1 text-[8px] font-mono uppercase transition-all rounded-sm",
                        inertiaLookbackType === item.type 
                          ? "bg-orange-500 text-white font-bold" 
                          : "text-white/40 hover:text-white/60"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {marketDiagnosis?.inertiaMap && (
                <div className="space-y-6">
                  {/* Mode & Base Info */}
                  <div className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-sm">
                    <div className="space-y-1">
                      <div className={cn(
                        "text-[10px] font-mono font-bold uppercase tracking-wider",
                        marketDiagnosis.inertiaMap.mode === 'up' ? "text-green-400" : "text-orange-400"
                      )}>
                        {marketDiagnosis.inertiaMap.label}
                      </div>
                      <div className="text-[8px] font-mono text-white/40">
                        Base: ${marketDiagnosis.inertiaMap.basePrice.toLocaleString()} ({new Date(marketDiagnosis.inertiaMap.baseDate).toLocaleDateString()})
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={cn(
                        "text-xl font-mono font-bold",
                        (marketDiagnosis?.inertiaMap?.currentPct ?? 0) >= 0 ? "text-green-400" : "text-red-400"
                      )}>
                        {(marketDiagnosis?.inertiaMap?.currentPct ?? 0) >= 0 ? '+' : ''}{(marketDiagnosis?.inertiaMap?.currentPct ?? 0).toFixed(2)}%
                      </div>
                      <div className="text-[8px] font-mono text-white/20 uppercase">Current Inertia</div>
                    </div>
                  </div>
                  {/* Vacuum Warning */}
                  <AnimatePresence>
                    {marketDiagnosis.inertiaMap.isVacuum && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className={cn(
                          "p-4 border rounded-sm text-center relative overflow-hidden",
                          marketDiagnosis.inertiaMap.mode === 'up' 
                            ? "bg-green-600/20 border-green-500" 
                            : (marketDiagnosis.inertiaMap.vacuumType === 'extreme' ? "bg-red-600/20 border-red-500" : "bg-orange-600/20 border-orange-500")
                        )}
                      >
                        <motion.div 
                          animate={{ opacity: [0.2, 0.5, 0.2] }}
                          transition={{ duration: 1, repeat: Infinity }}
                          className="absolute inset-0 bg-current opacity-10"
                        />
                        <div className="relative z-10 flex flex-col items-center gap-1">
                          <AlertTriangle className={cn(
                            "w-5 h-5", 
                            marketDiagnosis.inertiaMap.mode === 'up' 
                              ? "text-green-400" 
                              : (marketDiagnosis.inertiaMap.vacuumType === 'extreme' ? "text-red-400" : "text-orange-400")
                          )} />
                          <span className={cn(
                            "text-xs font-mono font-bold uppercase tracking-widest", 
                            marketDiagnosis.inertiaMap.mode === 'up' 
                              ? "text-green-400" 
                              : (marketDiagnosis.inertiaMap.vacuumType === 'extreme' ? "text-red-400" : "text-orange-400")
                          )}>
                            {marketDiagnosis.inertiaMap.vacuumType === 'extreme' ? "Structural Collapse Risk (結構性崩潰風險)" : `進入 ${marketDiagnosis.inertiaMap.vacuumType === '1-2' ? '6%' : '3%'} 加速真空區`}
                          </span>
                          <span className="text-[9px] font-mono text-white/60">
                            {marketDiagnosis.inertiaMap.vacuumType === 'extreme' ? "Inertia exceeded 30%. Long-term trend may have reversed." : "市場缺乏結構支撐，價格可能出現加速位移。嚴禁接刀/追高。"}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Levels Visualization */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 1, label: '突破', range: '8% - 12%', desc: '情緒脫離震盪' },
                      { id: 2, label: '擴張', range: '18% - 22%', desc: '趨勢深度擴散' },
                      { id: 3, label: '極限', range: '25% - 30%', desc: '拋物線極限點' }
                    ].map((lvl) => {
                      const basePrice = marketDiagnosis.inertiaMap!.basePrice;
                      const mode = marketDiagnosis.inertiaMap!.mode;
                      const currentPct = marketDiagnosis.inertiaMap!.currentPct;
                      
                      // Check if current is in this level
                      const pctMatch = lvl.range.match(/(\d+)% - (\d+)%/);
                      const isAtLevel = pctMatch && Math.abs(currentPct) >= parseInt(pctMatch[1]) && Math.abs(currentPct) <= parseInt(pctMatch[2]);
                      
                      let targetPriceRange = '';
                      if (pctMatch) {
                        const lowPct = parseInt(pctMatch[1]) / 100;
                        const highPct = parseInt(pctMatch[2]) / 100;
                        const p1 = Math.floor(basePrice * (1 + (mode === 'up' ? lowPct : -lowPct)));
                        const p2 = Math.floor(basePrice * (1 + (mode === 'up' ? highPct : -highPct)));
                        targetPriceRange = `$${Math.min(p1, p2).toLocaleString()} - $${Math.max(p1, p2).toLocaleString()}`;
                      }

                      return (
                        <div 
                          key={lvl.id}
                          className={cn(
                            "p-3 border rounded-sm transition-all relative min-h-[90px] flex flex-col justify-between",
                            isAtLevel
                              ? (marketDiagnosis.inertiaMap!.mode === 'up' ? "bg-green-500/20 border-green-500/50" : "bg-red-500/20 border-red-500/50")
                              : "bg-white/5 border-white/5"
                          )}
                        >
                          {isAtLevel && (
                            <div className="absolute top-1 right-1">
                              <div className={cn(
                                "w-2 h-2 rounded-full animate-pulse",
                                marketDiagnosis.inertiaMap!.mode === 'up' ? "bg-green-400" : "bg-red-400"
                              )} />
                            </div>
                          )}
                          <div>
                            <div className={cn(
                              "text-[9px] font-mono font-bold uppercase mb-1",
                              isAtLevel ? (mode === 'up' ? "text-green-400" : "text-red-400") : "text-white/20"
                            )}>
                              {lvl.label}
                            </div>
                            <div className="text-[10px] font-mono font-bold mb-1 text-white/80">
                              {lvl.range}
                            </div>
                            <div className="text-[7px] font-mono text-white/20 leading-tight">
                              {lvl.desc}
                            </div>
                          </div>
                          
                          <div className={cn(
                            "pt-2 border-t border-white/5 text-[9px] font-mono font-black",
                            isAtLevel ? "text-orange-400" : "text-white/10"
                          )}>
                            {targetPriceRange}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className="pt-4 border-t border-white/5">
                    <div className="flex items-center justify-between text-[8px] font-mono text-white/20 uppercase">
                      <span>真空區：12-18% (加速)</span>
                      <span>真空區：22-25% (臨界)</span>
                      <span>極限：&gt;33% (崩潰)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Charts & Radar */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-[#0D0D0D] border border-white/5 p-6 rounded-sm space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-orange-500" />
                  <h2 className="font-mono text-sm uppercase tracking-widest">Market Momentum Heat Curve</h2>
                </div>
              </div>
              <div className="h-[450px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorCc" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} minTickGap={30} />
                    <YAxis yAxisId="left" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`} />
                    <YAxis yAxisId="right" orientation="right" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: '#151515', border: '1px solid #ffffff10', borderRadius: '4px' }} itemStyle={{ fontSize: '12px', fontFamily: 'monospace' }} labelStyle={{ fontSize: '10px', color: '#ffffff40', marginBottom: '4px' }} />
                    <Area yAxisId="right" type="monotone" dataKey="cc" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorCc)" />
                    <Line yAxisId="left" type="monotone" dataKey="price" stroke="#ffffff40" strokeWidth={1} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#0D0D0D] border border-white/5 p-6 rounded-sm">
                <div className="flex items-center gap-3 mb-6">
                  <Gauge className="w-5 h-5 text-blue-500" />
                  <h2 className="font-mono text-sm uppercase tracking-widest">Spatial Radar</h2>
                </div>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                      <PolarGrid stroke="#ffffff10" />
                      <PolarAngleAxis dataKey="name" tick={{ fill: '#ffffff40', fontSize: 10, fontFamily: 'monospace' }} />
                      <Radar name="Market" dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#0D0D0D] border border-white/5 p-6 rounded-sm flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                  <Activity className="w-5 h-5 text-purple-500" />
                  <h2 className="font-mono text-sm uppercase tracking-widest">Noise Oscilloscope</h2>
                </div>
                <div className="flex-1 min-h-[150px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <Line type="stepAfter" dataKey="cc" stroke="#a855f7" strokeWidth={1} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="border-t border-white/10 bg-[#0D0D0D] mt-12">
        <div className="max-w-[1600px] mx-auto px-6 h-12 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-white/30">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
              <span>Live Feed: Binance API</span>
            </div>
            <span>Latency: 42ms</span>
          </div>
          <div className="flex items-center gap-6">
            <span>Last Update: {new Date().toLocaleTimeString()}</span>
            <span className="text-orange-500/50">CCP Theory Engine Active</span>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {isManualOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
            onClick={() => setIsManualOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-xl overflow-hidden shadow-[0_0_50px_rgba(37,99,235,0.2)]"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-blue-500/10 to-transparent">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-6 h-6 text-blue-400" />
                  <h2 className="text-xl font-black italic tracking-tighter uppercase font-mono">Tactical Manual</h2>
                </div>
                <button onClick={() => setIsManualOpen(false)} className="text-white/40 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-8 max-h-[70vh] overflow-y-auto space-y-8 font-sans">
                {/* Section 1 */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-green-400 font-bold uppercase tracking-widest text-[10px]">
                    <Zap className="w-4 h-4" />
                    Phase 1: Realtime Thrust (即時買賣信號)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 border border-green-500/20 rounded-lg">
                      <div className="text-green-500 font-black text-xs mb-1 uppercase">Buying Signal (買入信號)</div>
                      <p className="text-[11px] text-white/60 leading-relaxed">
                        PA 指標曾跌破 <span className="text-green-400">5</span> (情緒冰點)，隨後反彈回升至 <span className="text-white">35-45</span> 區間正式觸發。
                      </p>
                    </div>
                    <div className="p-4 bg-white/5 border border-red-500/20 rounded-lg">
                      <div className="text-red-500 font-black text-xs mb-1 uppercase">Selling Signal (沽出信號)</div>
                      <p className="text-[11px] text-white/60 leading-relaxed">
                        PA 指標曾突破 <span className="text-red-400">95</span> (情緒沸點)，隨後逆轉回落至 <span className="text-white">55-85</span> 區間觸發。
                      </p>
                    </div>
                  </div>
                </section>

                {/* Section 2 */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-400 font-bold uppercase tracking-widest text-[10px]">
                    <TrendingUp className="w-4 h-4" />
                    Phase 2: Exit Threshold (獲利了結)
                  </div>
                  <div className="space-y-2">
                    <div className="p-4 bg-white/5 border border-white/10 rounded-lg flex items-start gap-3">
                      <div className="w-8 h-8 rounded bg-blue-500/20 flex items-center justify-center shrink-0">
                        <Wind className="w-4 h-4 text-blue-400" />
                      </div>
                      <div>
                        <div className="text-blue-400 font-bold text-[10px] uppercase mb-1">Authorization (執行標準)</div>
                        <p className="text-[11px] text-white/50">
                          買入後 PA 指標觸及 <span className="text-white font-bold">70</span> 關閉；沽出後 PA 指標降至 <span className="text-white font-bold">30</span> 關閉。
                          經回測 4H 週期，此策略成功率約 72%，回報率優於中性回歸。
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Section 3 */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-red-500 font-bold uppercase tracking-widest text-[10px]">
                    <AlertTriangle className="w-4 h-4" />
                    Phase 3: Blow Through (穿透規則)
                  </div>
                  <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <p className="text-[11px] text-red-200/80 leading-relaxed italic">
                      "當 PA 指標直接穿透 &gt;92 或 &lt;8 時，代表結構性變異 (Blow Through)，舊的支點失效。嚴禁逆勢，需等待 PA 回歸中位尋找新平衡。"
                    </p>
                  </div>
                </section>

                {/* Section 4 */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-white/40 font-bold uppercase tracking-widest text-[10px]">
                    <Layers className="w-4 h-4" />
                    Operational Workflow (實戰流程)
                  </div>
                  <ul className="text-[11px] text-white/60 space-y-2 list-disc pl-4 font-mono">
                    <li>預設採用 <span className="text-white font-bold">4H</span> 週期執行，這是目前驗證獲利與穩定性最佳的「天時」。</li>
                    <li>核心邏輯：情緒極端化後的首度回歸。當 PA 燈號由極端值轉向並觸及 35-85 區間時，為戰士出擊點。</li>
                    <li>禁止在 PA 處於極端超載 ( &gt;95 或 &lt;5 ) 時逆向交易，等待結構認證。</li>
                  </ul>
                </section>
              </div>

              <div className="p-4 bg-white/5 border-t border-white/10 text-center">
                <p className="text-[10px] text-white/20 uppercase font-mono tracking-widest leading-none">
                  Emotional Pivot Theory • System v4.2 • Execution Authorized
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
