export interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  takerBuyVolume?: number;
  netForce?: number;
}

export interface HappyBLStats {
  isActive: boolean;
  type: 'Press' | 'Cushion' | null;
  happyBL: number;
  emotionalGap: number;
  peakPrice: number;
  startPrice: number;
  targetPrice?: number;
  anchorPrice?: number;
  anchorTime?: number;
  certificationStatus: 'PENDING' | 'SUCCESS' | 'FAILED';
  remainingTime?: string;
  stabilityScore: number;
  moatRange?: { min: number; max: number };
  startTime?: number;
  isBlowThrough?: boolean;
  isBlowOccurredAfterStart?: boolean;
  failReason?: string;
  certifiedAt?: number;
}

export interface CCPStats {
  price: number;
  prevPrice: number;
  cc: number;
  turboCC: number;
  paCC: number;
  prevCC: number;
  prevTurboCC: number;
  prevPACC: number;
  p2CC: number;
  rangeMin: number;
  rangeMax: number;
  velocity: number;
  accel: number;
  signedAccel: number;
  kineticEnergy: number;
  brakeIntensity: number;
  isBrake: boolean;
  isHardBrake: boolean;
  pressForce: number;
  isPressing: boolean;
  isBPZone: boolean;
  volumeRatio: number;
  netForce: number;
  netForceMA: number;
  state: 'Accelerating' | 'Braking' | 'Pressing' | 'Reversal' | 'Neutral' | 'BP-Zone' | 'Accumulation' | 'Slow-Bleed';
  rsi: number;
  noise: number;
  pressure: number;
  isDivergent: boolean;
  isOverpowered: boolean;
  isBlowThrough: boolean;
  strategistTier: string;
  cycleIndex: number;
  ccUnitValue: number;
  rawCC: number;
  overflowEnergy: number;
  momentumSupply: number;
  isExhaustedBounce: boolean;
  happyBL?: HappyBLStats;
  reversalStartTime?: number;
  isBlowOccurredAfterReversal?: boolean;
  isPersistentReversal?: boolean;
  extremeInertia?: {
    lastUp?: {
      price: number;
      time: number;
      peakCC: number;
      currentDelta: number;
      isActive: boolean;
    };
    lastDown?: {
      price: number;
      time: number;
      peakCC: number;
      currentDelta: number;
      isActive: boolean;
    };
  };
  lastUpdated?: any;
  server_sync?: boolean;
}

export interface MarketDiagnosis {
  trend24h: {
    score: number;
    status: string;
    ma200: number;
    ma50: number;
    ma100: number;
    macd: { macd: number; signal: number; hist: number };
  };
  momentum4h: {
    score: number;
    status: string;
    ma20: number;
    macd: { macd: number; signal: number; hist: number };
    rsi: number;
    cc: number;
    tfStatus: { tf: string; state: string; color: string }[];
  };
  sentiment: {
    score: number;
    status: string;
    isExtreme: boolean;
  };
  structuralSignal?: {
    type: 'buy' | 'sell' | 'neutral';
    msg: string;
    confidence: number;
  };
  supportShift: {
    direction: 'up' | 'down' | 'stable';
    msg: string;
    strength: number;
    price?: number;
  };
  ladder?: LadderResult;
  mep?: {
    isActive: boolean;
    price: number;
    msg: string;
    confidence: number;
  };
  ccOverload?: {
    currentDuration: number;
    type: 'high' | 'low' | 'none';
    recoveryEstimate?: number;
    intensity: number;
    msg: string;
    strategicBenefit: string;
  };
  upsideLayers?: {
    label: string;
    price: number;
    probability: number;
    description: string;
    strategy: string;
    deltaPct?: number;
  }[];
  downsideLayers?: {
    label: string;
    price: number;
    probability: number;
    description: string;
    strategy: string;
    deltaPct?: number;
  }[];
  greedIntention?: {
    state: 'Accumulation' | 'Distribution' | 'Stable';
    msg: string;
    resonance: number;
    isSqueeze: boolean;
    isExpanding: boolean;
    volAnomaly: boolean;
    volMomentum: number;
    isDivergent: boolean;
    projections?: {
      buyTrigger: number;
      sellTrigger: number;
    };
  };
  warriorActions?: Record<string, {
    decapitation: boolean;
    retreat: boolean;
    msg?: string;
    history?: { time: number; type: string; msg: string }[];
  }>;
  targets: { label: string; price: number; type: 'bullish' | 'bearish' | 'neutral' }[];
  gravityTargets?: { label: string; price: number; type: 'bullish' | 'bearish' | 'neutral' }[];
  conclusion: string;
  ccComparison?: any[];
  inertiaMap?: any;
  ladderData?: {
    destiny: Record<string, LadderResult>;
    battlefield: Record<string, LadderResult>;
    tactical: Record<string, LadderResult>;
  };
}

export interface LadderStep {
  level: number;
  label: string;
  type: 'Normal' | 'Surge' | 'Breach';
  time: number;
  price: number;
  cc: number;
  oldPrice?: number;
  oldTime?: number;
  statusLabel?: string;
  statusType?: 'stability' | 'danger' | 'opportunity' | 'neutral';
}

export interface LadderResult {
  current: LadderStep;
  steps: LadderStep[];
  pivotPrice: number;
  unitHeight: number;
  strongholds?: LadderStep[];
}

export interface ArchmageBlessing {
  msg: string;
  warning: boolean;
  isHolyResonance: boolean;
  gravityBeacon: number | null;
  syncRatio: number;
  antennas: AntennaStatus[];
  confidence: number;
  netForceFlow?: 'Inflow' | 'Outflow' | 'Balance';
}

export interface AntennaStatus {
  label: string;
  status: string;
  strength: number;
  tf?: string;
  cc?: number;
}

export interface TargetCycleStats {
  avg50ToPress: number;
  avg50ToCushion: number;
  totalPressEvents: number;
  totalCushionEvents: number;
}

export interface TargetPrediction {
  targetPrice: number;
  targetCC: number;
  type: 'Cushion' | 'Press' | null;
  status: 'Active' | 'Completed' | 'Failed';
  completedAt: number | null;
  resetCounter: number;
  hoursToTarget: number;
  label: string;
  isNormal: boolean;
  avgPeriods?: number;
}

export interface ExtremeZoneStats {
  avgStayTop: number;
  avgStayBottom: number;
  vibrationTop: number;
  vibrationBottom: number;
  vibrationMiddle: number;
  strategyWinRate: number;
  strategyTradeCount: number;
  breakthroughTopCount: number;
  breakthroughBottomCount: number;
  greenLightHitRateDuringBreakthrough: number;
}

export interface MiddleZoneStats {
  timeInMiddle: number;
  tugOfWarIntensity: number;
  avgStayDuration: number;
  breakoutToTopRate: number;
  breakoutToBottomRate: number;
  volatilityInMiddle: number;
}

export interface MultiPeriodStats {
  oneWeek: number;
  oneMonth: number;
  twoHundredDays: number;
  twoYears: number;
  histMax: number;
  histMin: number;
  naturalBufferTop: number;
  naturalBufferBottom: number;
  superHighThreshold: number;
  superLowThreshold: number;
  gravityTargets: GravityTarget[];
}

export interface GravityTarget {
  label: string;
  price: number;
  cc4h: number;
  cc12h: number;
  cc24h: number;
  type?: 'bullish' | 'bearish' | 'neutral';
}

export interface ReversalAnalytics {
  avgHoursToTop: number;
  avgHoursToBottom: number;
  topCrossCount: number;
  bottomCrossCount: number;
}

export interface BacktestResult {
  winRate: number;
  totalPnL: number;
  totalTrades: number;
  wins: number;
  maxDrawdown: number;
  avgHoldTime: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
}

export interface PressBacktestResult {
  finalBalance: number;
  totalProfit: number;
  profitPct: number;
  tradeCount: number;
  winRate: number;
  avgCycleDays: number;
  lowSampleCount: number;
  highSampleCount: number;
  failCount: number;
  maxDrawdown: number;
  trades: any[];
}

export interface RhythmAnomaly {
  time: number;
  type: string;
  severity: 'Low' | 'Medium' | 'High';
  msg: string;
}

export interface RhythmStats {
  position: 'Neutral' | 'Expansion' | 'Contraction';
  positionPct: number;
  isNormal: boolean;
  anomalies: RhythmAnomaly[];
}

export interface MomentumConflict {
  tacticalForce: number;
  battlefieldForce: number;
  destinyForce: number;
  winningSide: 'Bullish' | 'Bearish' | 'Neutral';
  conflictSeverity: 'Low' | 'Medium' | 'High';
  alignment: 'Bullish' | 'Bearish' | 'Neutral';
  advice: string;
}

export interface CCCycleStats {
  avgHighToNeutral: number;
  avgNeutralToHigh: number;
  totalCycles: number;
  lastExtremeIdx: number;
  lastNeutralIdx: number;
  lastExtremeTime?: number;
  lastNeutralTime?: number;
}

export interface HourlyStat {
  time: number;
  price: number;
  cc: number;
  velocity: number;
  accel: number;
  state: string;
  isExtreme: boolean;
}

export interface EcosystemStats {
  negToPos: number;
  posToNeg: number;
  negToNeg: number;
  posToPos: number;
  pressBlowCount: number;
  cushionBlowCount: number;
  avgHappyBLGap: number;
}

export interface HistoricalCycleStats {
  avgPressDuration: number;
  avgTimeToReversal: number;
  totalCycles: number;
}
