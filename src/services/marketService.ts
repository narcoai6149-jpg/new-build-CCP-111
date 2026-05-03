import axios from 'axios';
import { 
  MarketData, 
  CCPStats, 
  HappyBLStats, 
  MarketDiagnosis, 
  LadderResult, 
  ArchmageBlessing, 
  AntennaStatus,
  LadderStep,
  HistoricalCycleStats, 
  TargetPrediction, 
  TargetCycleStats, 
  GravityTarget, 
  MultiPeriodStats, 
  ReversalAnalytics, 
  BacktestResult, 
  PressBacktestResult, 
  RhythmAnomaly, 
  RhythmStats, 
  MomentumConflict, 
  CCCycleStats, 
  HourlyStat,
  ExtremeZoneStats,
  EcosystemStats,
  MiddleZoneStats
} from '../types';
import { 
  calculateCCP, 
  calculateCCInternal, 
  calculateInertiaMap, 
  calculateMA, 
  calculateLadderSystem, 
  getCC,
  createDefaultStats,
  detectEmotionalPivot,
  determineState,
  calculateCCPSequence,
  calculateMACD
} from '../lib/cc-engine';

import { 
  collection, 
  doc, 
  onSnapshot, 
  query, 
  limit, 
  orderBy, 
  getDocs 
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export { 
  calculateCCP, 
  calculateCCInternal, 
  calculateInertiaMap, 
  calculateMA, 
  calculateLadderSystem, 
  getCC,
  createDefaultStats,
  detectEmotionalPivot,
  determineState,
  calculateCCPSequence,
  calculateMACD
};

export type {
  MarketData, 
  CCPStats, 
  HappyBLStats, 
  MarketDiagnosis, 
  LadderResult, 
  ArchmageBlessing, 
  AntennaStatus,
  LadderStep,
  HistoricalCycleStats, 
  TargetPrediction, 
  TargetCycleStats, 
  GravityTarget, 
  MultiPeriodStats, 
  ReversalAnalytics, 
  BacktestResult, 
  PressBacktestResult, 
  RhythmAnomaly, 
  RhythmStats, 
  MomentumConflict, 
  CCCycleStats, 
  HourlyStat,
  ExtremeZoneStats,
  MiddleZoneStats,
  EcosystemStats
};

export const analyzeTargetCycles = (klines: MarketData[]): TargetCycleStats => {
  const window = 50;
  let lastNeutralIdx = -1;
  let fiveZeroToPressDurs: number[] = [];
  let fiveZeroToCushionDurs: number[] = [];
  
  // Transition states
  let currentStartIdx = -1;
  let currentDir: 'UP' | 'DOWN' | 'NONE' = 'NONE';

  const prices = klines.map(k => k.close);
  
  for (let i = window; i < klines.length; i++) {
    const cc = getCC(prices.slice(i - window + 1, i + 1));

    if (cc >= 49.5 && cc <= 50.5) {
      lastNeutralIdx = i;
      currentStartIdx = i;
      currentDir = 'NONE';
    } else if (lastNeutralIdx !== -1) {
      if (cc > 60 && currentDir !== 'DOWN') {
        currentDir = 'UP';
      } else if (cc < 40 && currentDir !== 'UP') {
        currentDir = 'DOWN';
      }

      if (cc >= 85 && currentDir === 'UP') {
        fiveZeroToPressDurs.push(i - currentStartIdx);
        lastNeutralIdx = -1; 
        currentDir = 'NONE';
      } else if (cc <= 15 && currentDir === 'DOWN') {
        fiveZeroToCushionDurs.push(i - currentStartIdx);
        lastNeutralIdx = -1;
        currentDir = 'NONE';
      }
    }
  }

  return {
    avg50ToPress: fiveZeroToPressDurs.length > 0 ? fiveZeroToPressDurs.reduce((a, b) => a + b, 0) / fiveZeroToPressDurs.length : 15,
    avg50ToCushion: fiveZeroToCushionDurs.length > 0 ? fiveZeroToCushionDurs.reduce((a, b) => a + b, 0) / fiveZeroToCushionDurs.length : 15,
    totalPressEvents: fiveZeroToPressDurs.length,
    totalCushionEvents: fiveZeroToCushionDurs.length
  };
};

export const calculateTargetPrediction = (
  currentStats: CCPStats,
  history: MarketData[],
  timeframe: string,
  existingPrediction: TargetPrediction | null,
  cycleStats?: TargetCycleStats
): TargetPrediction | null => {
  if (history.length < 30) return null;

  const { cc, velocity } = currentStats;
  const now = Date.now();

  let type: 'Cushion' | 'Press' | null = null;
  if (cc >= 58) type = 'Press';
  else if (cc <= 42) type = 'Cushion';

  const isCurrentlyAtPeak = type === 'Press' ? cc >= 99 : cc <= 1;

  if (isCurrentlyAtPeak) {
    return {
      targetPrice: currentStats.price,
      targetCC: type === 'Press' ? 99 : 1,
      type: type,
      status: 'Completed',
      completedAt: now,
      resetCounter: 0,
      hoursToTarget: 0,
      label: '目標已達成',
      isNormal: true,
      avgPeriods: type === 'Press' ? cycleStats?.avg50ToPress : cycleStats?.avg50ToCushion
    };
  }

  if (cc > 45 && cc < 55) return null;
  
  if (!type) {
    if (existingPrediction && existingPrediction.status === 'Active') {
      const isReversing = (existingPrediction.type === 'Press' && cc < 50) || 
                          (existingPrediction.type === 'Cushion' && cc > 50);
      if (isReversing) return null;
      type = existingPrediction.type;
    } else {
      return null;
    }
  }

  const recentHistory = history.slice(-60);
  const prices = recentHistory.map(k => k.close);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  
  const targetCC = type === 'Press' ? 99 : 1;
  const targetPrice = (targetCC / 100) * range + min;

  const avgPeriod = type === 'Press' ? (cycleStats?.avg50ToPress || 15) : (cycleStats?.avg50ToCushion || 15);
  const distance = Math.abs(targetCC - cc);
  
  const minVelocity = 50 / (avgPeriod * 1.8); 
  const effectiveVelocity = Math.max(Math.abs(velocity), minVelocity);
  const periodsToTarget = distance / effectiveVelocity;

  const tfMatch = timeframe.match(/(\d+)([mhdw])/);
  let hoursPerPeriod = 1;
  if (tfMatch) {
    const val = parseInt(tfMatch[1]);
    const unit = tfMatch[2];
    if (unit === 'm') hoursPerPeriod = val / 60;
    else if (unit === 'h') hoursPerPeriod = val;
    else if (unit === 'd') hoursPerPeriod = val * 24;
  }
  const hoursToTarget = periodsToTarget * hoursPerPeriod;

  const historicalAvgVelocity = 50 / avgPeriod;
  const isNormal = Math.abs(velocity) <= historicalAvgVelocity * 2.2;

  return {
    targetPrice,
    targetCC,
    type,
    status: 'Active',
    completedAt: null,
    resetCounter: 0,
    hoursToTarget,
    label: type === 'Press' ? '預期到達高位區 (Press)' : '預期到達低位區 (Cushion)',
    isNormal,
    avgPeriods: avgPeriod
  };
};

export const analyzeEcosystem = (klines: MarketData[]): EcosystemStats => {
  let pressBlowCount = 0;
  let cushionBlowCount = 0;
  let totalGap = 0;
  let gapCount = 0;

  const sequence = calculateCCPSequence(klines);
  
  let count1 = 0; 
  let count2 = 0; 
  let count3 = 0; 
  let count4 = 0; 
  let state: 'NONE' | 'NEG_START' | 'POS_START' = 'NONE';
  let reachedZero = false;

  for (const stats of sequence) {
    const cc = stats.cc;
    if (cc >= 99.9) pressBlowCount++;
    if (cc <= 0.1) cushionBlowCount++;
    if (stats.happyBL?.isActive) {
      totalGap += stats.happyBL.happyBL;
      gapCount++;
    }
    if (state === 'NONE') {
      if (cc < 30) { state = 'NEG_START'; reachedZero = false; }
      else if (cc > 70) { state = 'POS_START'; reachedZero = false; }
    } else if (state === 'NEG_START') {
      if (cc >= 50) reachedZero = true;
      if (reachedZero) {
        if (cc > 70) { count1++; state = 'NONE'; }
        else if (cc < 30) { count3++; state = 'NONE'; }
      }
    } else if (state === 'POS_START') {
      if (cc <= 50) reachedZero = true;
      if (reachedZero) {
        if (cc < 30) { count2++; state = 'NONE'; }
        else if (cc > 70) { count4++; state = 'NONE'; }
      }
    }
  }

  return { negToPos: count1, posToNeg: count2, negToNeg: count3, posToPos: count4, pressBlowCount, cushionBlowCount, avgHappyBLGap: gapCount > 0 ? totalGap / gapCount : 0 };
};

// Add subscribeToMarketStatus function
export const subscribeToMarketStatus = (callback: (data: Record<string, CCPStats>) => void) => {
  const tfs = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1M'];
  const results: Record<string, CCPStats> = {};
  
  const unsubscribes = tfs.map(tf => {
    return onSnapshot(doc(db, 'market_status', tf), (snapshot) => {
      if (snapshot.exists()) {
        results[tf] = snapshot.data() as CCPStats;
      }
      callback({ ...results });
    }, (err) => {
      console.error(`Snapshot error for ${tf}:`, err);
      callback({ ...results });
    });
  });
  
  return () => unsubscribes.forEach(u => u());
};

// Add fetchHistoryFromFirestore function
export const fetchHistoryFromFirestore = async (timeframe: string, limitCount: number = 300): Promise<any[]> => {
  const logsRef = collection(db, 'hourly_logs');
  const q = query(
    logsRef, 
    orderBy('timestamp', 'desc'), 
    limit(limitCount)
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data()).reverse();
};

export const fetch24hTicker = async (symbol: string, retries = 5): Promise<{ priceChangePercent: number } | null> => {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const url = `/api/ticker`;
      const response = await axios.get(url, { params: { symbol }, timeout: 45000 });
      const data = response.data;
      if (data && typeof data === 'object' && data.error) throw new Error(`Ticker Proxy Error: ${data.error}`);
      return { priceChangePercent: parseFloat(data.priceChangePercent) };
    } catch (error: any) {
      if (attempt < retries - 1) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      return null;
    }
  }
  return null;
};

export const analyzeExtremeZones = (klines: MarketData[]): ExtremeZoneStats => {
  let staysTop: number[] = [];
  let staysBottom: number[] = [];
  let currentStayTop = 0;
  let currentStayBottom = 0;
  let noiseTop: number[] = [];
  let noiseBottom: number[] = [];
  let noiseMiddle: number[] = [];
  let balance = 10000;
  let position = 0;
  let entryPrice = 0;
  let trades = 0;
  let wins = 0;
  let breakthroughTop = 0;
  let breakthroughBottom = 0;
  let greenLightHits = 0;

  const ccHistory = calculateCCPSequence(klines);

  for (let i = 1; i < ccHistory.length; i++) {
    const curr = ccHistory[i];
    if (curr.cc > 80) { currentStayTop++; noiseTop.push(curr.noise); } 
    else { if (currentStayTop > 0) staysTop.push(currentStayTop); currentStayTop = 0; }
    if (curr.cc < 20) { currentStayBottom++; noiseBottom.push(curr.noise); } 
    else { if (currentStayBottom > 0) staysBottom.push(currentStayBottom); currentStayBottom = 0; }
    if (curr.cc >= 40 && curr.cc <= 60) noiseMiddle.push(curr.noise);

    if (position === 0 && curr.cc < 25) { position = balance / curr.price; entryPrice = curr.price; balance = 0; } 
    else if (position > 0 && curr.cc > 80) {
      const pnl = (curr.price - entryPrice) / entryPrice;
      balance = position * curr.price;
      trades++; if (pnl > 0) wins++;
      position = 0;
    }
    const isHighGreenLight = curr.cc > 80 && curr.velocity > 0 && curr.isBrake;
    const isLowGreenLight = curr.cc < 25 && curr.velocity < 0 && curr.isBrake;
    if (curr.cc >= 99.9) { breakthroughTop++; if (isHighGreenLight) greenLightHits++; }
    if (curr.cc <= 0.1) { breakthroughBottom++; if (isLowGreenLight) greenLightHits++; }
  }

  return {
    avgStayTop: staysTop.length > 0 ? staysTop.reduce((a, b) => a + b, 0) / staysTop.length : 0,
    avgStayBottom: staysBottom.length > 0 ? staysBottom.reduce((a, b) => a + b, 0) / staysBottom.length : 0,
    vibrationTop: noiseTop.length > 0 ? noiseTop.reduce((a, b) => a + b, 0) / noiseTop.length : 0,
    vibrationBottom: noiseBottom.length > 0 ? noiseBottom.reduce((a, b) => a + b, 0) / noiseBottom.length : 0,
    vibrationMiddle: noiseMiddle.length > 0 ? noiseMiddle.reduce((a, b) => a + b, 0) / noiseMiddle.length : 0,
    strategyWinRate: trades > 0 ? (wins / trades) * 100 : 0,
    strategyTradeCount: trades,
    breakthroughTopCount: breakthroughTop,
    breakthroughBottomCount: breakthroughBottom,
    greenLightHitRateDuringBreakthrough: (breakthroughTop + breakthroughBottom) > 0 ? (greenLightHits / (breakthroughTop + breakthroughBottom)) * 100 : 0
  };
};

export const analyzeMiddleZone = (klines: MarketData[]): MiddleZoneStats => {
  let inMiddleCount = 0;
  let tugOfWarFlips = 0;
  let stays: number[] = [];
  let currentStay = 0;
  let topBreakouts = 0;
  let bottomBreakouts = 0;
  let totalMiddleExits = 0;

  const ccHistory = calculateCCPSequence(klines);

  for (let i = 1; i < ccHistory.length; i++) {
    const curr = ccHistory[i];
    const prev = ccHistory[i-1];
    const isInMiddle = curr.cc >= 40 && curr.cc <= 60;
    if (isInMiddle) {
      inMiddleCount++; currentStay++;
      if (Math.sign(curr.velocity) !== Math.sign(prev.velocity) && Math.abs(curr.velocity) > 0.5) tugOfWarFlips++;
    } else {
      if (currentStay > 0) {
        stays.push(currentStay); totalMiddleExits++;
        if (curr.cc > 60) {
          for (let j = i; j < Math.min(i + 20, ccHistory.length); j++) {
            if (ccHistory[j].cc > 80) { topBreakouts++; break; }
            if (ccHistory[j].cc < 50) break; 
          }
        } else if (curr.cc < 40) {
          for (let j = i; j < Math.min(i + 20, ccHistory.length); j++) {
            if (ccHistory[j].cc < 20) { bottomBreakouts++; break; }
            if (ccHistory[j].cc > 50) break;
          }
        }
      }
      currentStay = 0;
    }
  }
  const avgStay = stays.length > 0 ? stays.reduce((a, b) => a + b, 0) / stays.length : 0;
  return { timeInMiddle: (inMiddleCount / (ccHistory.length || 1)) * 100, tugOfWarIntensity: (tugOfWarFlips / (inMiddleCount || 1)) * 100, avgStayDuration: avgStay, breakoutToTopRate: totalMiddleExits > 0 ? (topBreakouts / totalMiddleExits) * 100 : 0, breakoutToBottomRate: totalMiddleExits > 0 ? (bottomBreakouts / totalMiddleExits) * 100 : 0, volatilityInMiddle: 0 };
};

export const fetchKlines = async (symbol: string, interval: string, limit: number = 100, retries = 5): Promise<MarketData[]> => {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const url = '/api/klines';
      const response = await axios.get(url, { params: { symbol, interval, limit }, timeout: 45000 });
      let data = response.data;
      if (typeof data === 'string' && data.trim().startsWith('[')) try { data = JSON.parse(data); } catch (e) {}
      if (data && !Array.isArray(data) && data.error) throw new Error(`Backend Proxy Error: ${data.error}`);
      if (!Array.isArray(data)) throw new Error(`Received non-array response from server.`);
      return data.map((d: any) => {
        const totalVol = parseFloat(d[5]);
        const takerBuyVol = parseFloat(d[9]); // 索引 9 是主動買入量
        const netF = totalVol > 0 ? (2 * takerBuyVol - totalVol) / totalVol : 0;
        return { 
          time: d[0], 
          open: parseFloat(d[1]), 
          high: parseFloat(d[2]), 
          low: parseFloat(d[3]), 
          close: parseFloat(d[4]), 
          volume: totalVol,
          takerBuyVolume: takerBuyVol,
          netForce: netF
        };
      });
    } catch (error: any) {
      if (attempt === retries - 1) return [];
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  return [];
};

export const fetchLongHistory = async (symbol: string, interval: string, totalLimit: number = 1000): Promise<MarketData[]> => {
  if (totalLimit <= 1000) return fetchKlines(symbol, interval, totalLimit);
  let allKlines: MarketData[] = [];
  let endTime: number | undefined = undefined;
  while (allKlines.length < totalLimit) {
    const limit = Math.min(1000, totalLimit - allKlines.length);
    const url = `/api/klines`;
    const params: any = { symbol, interval, limit };
    if (endTime) params.endTime = endTime;
    try {
      const response = await axios.get(url, { params, timeout: 45000 });
      const data = response.data;
      if (!Array.isArray(data) || data.length === 0) break;
      const batch = data.map((d: any) => {
        const totalVol = parseFloat(d[5]);
        const takerBuyVol = parseFloat(d[9]);
        const netF = totalVol > 0 ? (2 * takerBuyVol - totalVol) / totalVol : 0;
        return { 
          time: d[0], 
          open: parseFloat(d[1]), 
          high: parseFloat(d[2]), 
          low: parseFloat(d[3]), 
          close: parseFloat(d[4]), 
          volume: totalVol,
          takerBuyVolume: takerBuyVol,
          netForce: netF
        };
      });
      allKlines = endTime ? [...batch, ...allKlines] : batch;
      endTime = batch[0].time - 1;
      if (data.length < limit) break;
      await new Promise(resolve => setTimeout(resolve, 800));
    } catch (e) { break; }
  }
  return allKlines;
};

export const findLastActivePressure = (klines: MarketData[]): { startTime: number, type: 'top' | 'bottom', state: 'extreme' | 'countdown' } | null => {
  const window = 50; if (klines.length < window + 10) return null;
  const sequence = calculateCCPSequence(klines.slice(-250));
  for (let i = sequence.length - 1; i >= 0; i--) {
    const stats = sequence[i];
    if (stats.isPressing) {
      const type = stats.cc > 50 ? 'top' : 'bottom';
      let hitNeutral = false;
      for (let j = i + 1; j < sequence.length; j++) if ((type === 'top' && sequence[j].cc <= 50) || (type === 'bottom' && sequence[j].cc >= 50)) { hitNeutral = true; break; }
      if (!hitNeutral) return { startTime: stats.happyBL?.startTime || klines[klines.length - (sequence.length - i)].time, type, state: 'extreme' };
      else break;
    }
  }
  return null;
};

// Removed duplicated functions: calculateCCP, calculateCCInternal, createDefaultStats, determineState, detectEmotionalPivot (moved to cc-engine.ts)


// Removed duplicated functions: getCC, calculateMA, calculateLadderSystem, calculateInertiaMap (moved to cc-engine.ts)


export const runMarketDiagnosis = async (
  history: Record<string, MarketData[]>,
  allStats: Record<string, CCPStats | null>,
  inertiaDays: number = 30
): Promise<MarketDiagnosis> => {
  const klines1h = history['1h'] || [];
  const klines4h = history['4h'] || [];
  const klines1d = history['1d'] || [];
  
  const currentPrice = klines1h[klines1h.length - 1]?.close || 0;
  
  // Calculate Multi-Period Stats for Gravity Targets
  const mpStats = await calculateMultiPeriodStats(klines4h, '4h', klines1d);
  const gravityTargetsRaw = mpStats.gravityTargets;
  const targets = gravityTargetsRaw.map(t => ({
    label: t.label,
    price: t.price,
    type: 'neutral' as const
  }));

  // Calculate Ladders for different planes
  const ladderTactical = calculateLadderSystem(klines1h, '1h', allStats['1h'] || undefined);
  const ladderBattlefield = calculateLadderSystem(klines4h, '4h', allStats['4h'] || undefined);
  const ladderDestiny = calculateLadderSystem(klines1d, '1d', allStats['1d'] || undefined);

  const l4 = ladderBattlefield;
  const curLvl = l4.current.level;
  
  // ... rest of the code updated to use mpStats targets if needed
  
  const upsideLayers = [
    { label: '第一防禦區', price: l4.pivotPrice + (curLvl + 1) * l4.unitHeight, probability: 65, description: '擴展位', strategy: '止盈/觀察' },
    { label: '第二防禦區', price: l4.pivotPrice + (curLvl + 2) * l4.unitHeight, probability: 35, description: '強阻力', strategy: '波段空單' },
    { label: '終極防禦區', price: l4.pivotPrice + (curLvl + 5) * l4.unitHeight, probability: 10, description: '超載區', strategy: '終極止盈' }
  ];

  const downsideLayers = [
    { label: '第一防禦區', price: l4.pivotPrice + (curLvl - 1) * l4.unitHeight, probability: 60, description: '回測位', strategy: '守候佈局' },
    { label: '核心據點', price: l4.pivotPrice, probability: 25, description: '物理中軸', strategy: '核心進場' },
    { label: '極端穿透區', price: l4.pivotPrice - 2 * l4.unitHeight, probability: 10, description: '結構穿透', strategy: '極端防禦' }
  ];

  const inertiaMap = calculateInertiaMap(klines1d, currentPrice, inertiaDays);

  // --- NEW: Greed Intention (貪婪之意) Logic ---
  const prices4h = klines4h.map(k => k.close);
  const volumes4h = klines4h.map(k => k.volume);
  
  // Bollinger Bands (20 period)
  const bbPeriod = 20;
  const recentPrices = prices4h.slice(-bbPeriod);
  const mean = recentPrices.reduce((a, b) => a + b, 0) / (bbPeriod || 1) || 1;
  const stdDev = Math.sqrt(recentPrices.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (bbPeriod || 1));
  const bbUpper = mean + 2 * stdDev;
  const bbLower = mean - 2 * stdDev;
  const bbWidth = (bbUpper - bbLower) / (mean || 1);
  
  // BB Dynamics: Squeeze (< 0.06) or Expansion (> 0.10)
  const isSqueeze = bbWidth < 0.06;
  const isExpanding = bbWidth > 0.10;
  
  // Live Volume Analysis
  const lookbackVolCount = Math.min(50, volumes4h.length);
  const avgVol = volumes4h.slice(-lookbackVolCount).reduce((a, b) => a + b, 0) / (lookbackVolCount || 1);
  const currentVol = volumes4h[volumes4h.length - 1] || 0;
  const volRatio = currentVol / (avgVol || 1);
  const volMomentum = Math.min(100, (volRatio / 2) * 100); // 100% means double the average volume
  const volLow = volRatio < 0.95;
  const volHigh = volRatio > 1.35;
  
  const cc1h = allStats['1h']?.cc || 50;
  const cc4h = allStats['4h']?.cc || 50;
  
  // Plan B: Emotional Divergence (Kinetic Energy Conflict)
  // Check if 1H Trend (CC) conflicts with 4H Trend (CC), or Price vs CC
  const h1Velo = allStats['1h']?.velocity || 0;
  const h4Velo = allStats['4h']?.velocity || 0;
  const isTrendDivergent = (h1Velo > 0.5 && h4Velo < -0.2) || (h1Velo < -0.5 && h4Velo > 0.2);
  
  const priceChange = prices4h[prices4h.length - 1] - prices4h[prices4h.length - 2];
  const isPriceCCDivergent = (priceChange > 0 && h1Velo < -0.5) || (priceChange < 0 && h1Velo > 0.5);
  
  const isDivergent = isTrendDivergent || isPriceCCDivergent;

  let greedState: 'Accumulation' | 'Distribution' | 'Stable' = 'Stable';
  let greedMsg = "策略師：當前布林通道寬度與成交量處於常態波動，引力中心穩固，未偵測到明顯量價背離。";
  
  if (isSqueeze && volLow && cc4h >= 40 && cc4h <= 70) {
    greedState = 'Accumulation';
    greedMsg = "【狀態 A: 蓄勢】偵測到布林壓縮與縮量共振。戰神目前正在蓄力階段，市場處於「強勢整理區」，靜待成交量同步放大與價格突破前高。";
  } else if ((volHigh || isDivergent) && cc4h > 10 && cc4h < 85) {
    // Modified: Distribution also triggers on Divergence (Plan B)
    greedState = 'Distribution';
    const divergenceMsg = isDivergent ? "偵測到「情緒背離」！動能衝突劇烈，" : "偵測到異常放量與價格停滯。";
    greedMsg = `【狀態 B: 派發】${divergenceMsg}目前處於「量價背離」階段，大廈將傾，引力塌陷風險升高，策略師發出防禦警告。`;
  }

  // --- NEW: Warrior Actions (掠奪邊界-吸盡 & 無形之牢-脫離) Logic ---
  const warriorActions: Record<string, { decapitation: boolean; retreat: boolean; msg?: string; history?: { time: number; type: string; msg: string }[] }> = {};
  const tfsToMonitor = ['15m', '30m', '1h', '4h', '1d'];
  
  tfsToMonitor.forEach(tf => {
    const stats = allStats[tf];
    if (!stats) return;
    
    const cc = stats.cc;
    const isTactical = ['15m', '30m', '1h'].includes(tf);
    
    // 掠奪邊界-吸盡 (Absorption): Mandatory Hooking (強制掛鉤)
    // 必須滿足：1. 情緒極值 (CC > 85 | < 15)  2. 4H 蓄勢狀態 (Accumulation)  3. 物理動能衰竭 (Exhausted)
    const isBorderExtreme = (cc > 85 || cc < 15);
    const isExhausted = volLow || (stats.velocity < 5 && stats.velocity > -5);
    
    // 強制掛鉤邏輯：取消絕對竭盡觸發，必須與 Accumulation 蓄勢狀態共振
    const decapitationBase = (greedState === 'Accumulation') && isBorderExtreme && isExhausted;
    
    // Safety Valve: Inhibit during "Blow Through" (Distribution + High Vol)
    const isInhibited = (greedState === 'Distribution' && volHigh);
    const decapitation = decapitationBase && !isInhibited;
    
    // 無形之牢-脫離 (Departure): High Sentiment but momentum failing
    const isBrakeDepotForTF = (tf === '1h') && (allStats['1h']?.cc || 50) <= 12 && (allStats['1h']?.isBrake || false) && (allStats['4h']?.cc || 50) <= 18;
    
    // Valid retreat: Distribution + Extreme CC + Decelerating (Brake)
    const exitUpperLimit = isTactical ? 88 : 92;
    const exitLowerLimit = isTactical ? 12 : 8;
    const isDecelerating = stats.isBrake || stats.velocity < 0;
    const retreat = ((greedState === 'Distribution') && (cc > exitUpperLimit || cc < exitLowerLimit) && isDecelerating) || isBrakeDepotForTF;
    
    // Virtual History (Simulated for UI demonstration based on current TF stats)
    const history: { time: number; type: string; msg: string }[] = [];
    if (decapitation) {
      history.push({ time: Date.now(), type: 'decapitation', msg: `[${tf}] 掠奪邊界-吸盡: 蓄勢區情緒捕獲` });
    }
    if (retreat) {
      const reason = isBrakeDepotForTF ? "BRAKE DEPOT 潰散" : "無形之牢-脫離";
      history.push({ time: Date.now(), type: 'retreat', msg: `[${tf}] 觸發${reason}` });
    }

    warriorActions[tf] = {
      decapitation,
      retreat,
      msg: decapitation ? "掠奪邊界-吸盡" : (retreat ? (isBrakeDepotForTF ? "BRAKE DEPOT 撤退" : "無形之牢-脫離") : undefined),
      history
    };
  });

  return {
    trend24h: { score: 0, status: 'Neutral', ma200: mpStats.twoHundredDays, ma50: 0, ma100: 0, macd: { macd: 0, signal: 0, hist: 0 } },
    momentum4h: { score: 0, status: 'Neutral', ma20: 0, macd: { macd: 0, signal: 0, hist: 0 }, rsi: 50, cc: allStats['4h']?.cc || 50, tfStatus: [] },
    sentiment: { score: 0, status: 'Neutral', isExtreme: false },
    targets,
    gravityTargets: targets,
    upsideLayers,
    downsideLayers,
    greedIntention: {
      state: greedState,
      msg: greedMsg,
      resonance: isSqueeze ? 80 : 40,
      isSqueeze,
      isExpanding,
      volAnomaly: volHigh || volLow,
      volMomentum,
      isDivergent, // Pass it through
      projections: {
        buyTrigger: prices4h.length > 0 ? (Math.min(...prices4h.slice(-24)) + (Math.max(...prices4h.slice(-24)) - Math.min(...prices4h.slice(-24))) * 0.20) : 0,
        sellTrigger: prices4h.length > 0 ? (Math.min(...prices4h.slice(-24)) + (Math.max(...prices4h.slice(-24)) - Math.min(...prices4h.slice(-24))) * 0.85) : 0
      }
    },
    warriorActions,
    conclusion: "系統據點已標定。當前處於新擴張週期。",
    supportShift: { direction: 'stable', msg: '據點穩固', strength: 0 },
    ladder: l4,
    ladderData: {
      destiny: { '1d': ladderDestiny },
      battlefield: { '4h': ladderBattlefield, '1h': ladderTactical },
      tactical: { '15m': ladderTactical } 
    },
    inertiaMap
  };
};

export const findHistoricalCCMatch = (klines: MarketData[], targetCC: number) => null;
export const getArchmageAdvice = (allStats: any, lockedPivots: any, diagnosis?: any): ArchmageBlessing => {
  const s4h = allStats['4h'];
  if (!s4h) return { msg: "正在感應市場頻率...", warning: false, isHolyResonance: false, gravityBeacon: null, syncRatio: 1, antennas: [], confidence: 50 };

  const currentPrice = s4h.price;
  const cc = s4h.cc;
  
  // Extract dynamic gravity target from multi-period stats if available
  const mainGravity = diagnosis?.gravityTargets?.find((t: any) => t.label.includes('WCOG'))?.price || (currentPrice * 0.98); 
  
  const distToGravity = ((currentPrice - mainGravity) / mainGravity) * 100;
  const isExtreme = cc > 90 || cc < 10;
  
  let msg = "";
  let warning = false;
  let resonance = false;

  if (isExtreme) {
    msg = `警告：情緒進入溢出狀態。物理引力正在修正，目標指向 $${mainGravity.toLocaleString(undefined, { maximumFractionDigits: 0 })}。`;
    warning = true;
  } else if (cc >= 40 && cc <= 60) {
    msg = `平衡顯現：市場情緒回歸中性引力。共識位 $${mainGravity.toLocaleString(undefined, { maximumFractionDigits: 0 })} 正成為結構性支點。`;
    resonance = true;
  } else {
    msg = `引力牽引：價格正向 $${mainGravity.toLocaleString(undefined, { maximumFractionDigits: 0 })} 靠攏。動能平衡係數：${(100 - Math.min(100, Math.abs(distToGravity) * 5)).toFixed(0)}%`;
  }

  const netForce = s4h.netForceMA || 0;
  let netForceFlow: 'Inflow' | 'Outflow' | 'Balance' = 'Balance';
  if (netForce > 0.01) netForceFlow = 'Inflow';
  else if (netForce < -0.01) netForceFlow = 'Outflow';

  return {
    msg,
    warning,
    isHolyResonance: resonance,
    gravityBeacon: mainGravity,
    syncRatio: 1 - (Math.abs(cc - 50) / 100),
    antennas: [
      { label: "時空同步", status: resonance ? "SYNC" : "DRIFT", strength: 80 },
      { label: "引力捕獲", status: Math.abs(distToGravity) < 2 ? "MATCH" : "SEEK", strength: 90 }
    ],
    confidence: resonance ? 95 : 75,
    netForceFlow
  };
};

export const identifyHistoricalPivot = (klines: MarketData[], target?: any) => null;
export const analyzeHistoricalCycles = (klines: MarketData[]): HistoricalCycleStats => ({
  avgPressDuration: 0,
  avgTimeToReversal: 0,
  totalCycles: 0
});
export const calculateMultiPeriodStats = async (klines: MarketData[], timeframe: string, monthlyKlines: MarketData[]): Promise<MultiPeriodStats> => {
  if (klines.length === 0) {
    return {
      oneWeek: 0, oneMonth: 0, twoHundredDays: 0, twoYears: 0,
      histMax: 0, histMin: 0, naturalBufferTop: 0, naturalBufferBottom: 0,
      superHighThreshold: 0, superLowThreshold: 0, gravityTargets: []
    };
  }

  const prices = klines.map(k => k.close);
  const currentPrice = prices[prices.length - 1];
  
  const getMA = (p: number[], n: number) => {
    const sub = p.slice(-n);
    if (sub.length === 0) return 0;
    return sub.reduce((a, b) => a + b, 0) / sub.length;
  };

  const getWMA = (p: number[], n: number) => {
    const sub = p.slice(-Math.min(p.length, n));
    if (sub.length === 0) return 0;
    let sum = 0;
    let weightSum = 0;
    for (let i = 0; i < sub.length; i++) {
        const weight = i + 1;
        sum += sub[i] * weight;
        weightSum += weight;
    }
    return sum / weightSum;
  };

  // 200-period weighted gravity center
  // If timeframe is 1h, 200 days is 4800 periods. If 4h, it's 1200 periods.
  const wcog200 = getWMA(prices, timeframe === '1d' ? 200 : (timeframe === '4h' ? 1200 : 4800));

  const gravityTargets: GravityTarget[] = [
    { label: '長線共識引力中心 (200D WCOG)', price: wcog200, cc4h: 50, cc12h: 50, cc24h: 50 },
    { label: '引力回歸位 (120H MA)', price: getMA(prices, 120), cc4h: 50, cc12h: 50, cc24h: 50 },
    { label: '情緒平衡軸 (Dynamic)', price: wcog200 * 0.985, cc4h: 50, cc12h: 50, cc24h: 50 }
  ];

  return {
    oneWeek: getMA(prices, 168),
    oneMonth: getMA(prices, 720),
    twoHundredDays: wcog200,
    twoYears: 0,
    histMax: Math.max(...prices),
    histMin: Math.min(...prices),
    naturalBufferTop: currentPrice * 1.05,
    naturalBufferBottom: currentPrice * 0.95,
    superHighThreshold: currentPrice * 1.15,
    superLowThreshold: currentPrice * 0.85,
    gravityTargets
  };
};
export const calculateReversalAnalytics = (klines: MarketData[], timeframe: string): ReversalAnalytics => ({
  avgHoursToTop: 0,
  avgHoursToBottom: 0,
  topCrossCount: 0,
  bottomCrossCount: 0
});
export const runBacktest = (klines: MarketData[], timeframe: string): BacktestResult => ({
  winRate: 0,
  totalPnL: 0,
  totalTrades: 0,
  wins: 0,
  maxDrawdown: 0,
  avgHoldTime: 0,
  avgWin: 0,
  avgLoss: 0,
  profitFactor: 0
});
export const runPressBacktest = (klines: MarketData[], symbol?: string, balance?: number): PressBacktestResult => ({
  finalBalance: balance || 10000,
  totalProfit: 0,
  profitPct: 0,
  tradeCount: 0,
  winRate: 0,
  avgCycleDays: 0,
  lowSampleCount: 0,
  highSampleCount: 0,
  failCount: 0,
  maxDrawdown: 0,
  trades: []
});
export const runUserCustomBacktest = (k: any) => ({});

export const validateHypothesis = (klines: MarketData[]): { successRate: number; totalEvents: number; avgDropToBottom: number; avgDaysToRecovery: number; } => ({
  successRate: 0,
  totalEvents: 0,
  avgDropToBottom: 0,
  avgDaysToRecovery: 0
});

export const analyzeRhythm = (allStats: Record<string, CCPStats | null>, timeframe: string): RhythmStats => ({
  position: 'Neutral' as any,
  positionPct: 0,
  isNormal: true,
  anomalies: []
});

export const calculateMomentumConflict = (allStats: Record<string, CCPStats | null>): MomentumConflict => ({
  tacticalForce: 0,
  battlefieldForce: 0,
  destinyForce: 0,
  winningSide: 'Neutral',
  conflictSeverity: 'Low',
  alignment: 'Neutral',
  advice: ""
});

export const analyzeCCCycleStats = (klines: MarketData[]): CCCycleStats => ({
  avgHighToNeutral: 0,
  avgNeutralToHigh: 0,
  totalCycles: 0,
  lastExtremeIdx: 0,
  lastNeutralIdx: 0
});

export const filterMoatStyle = (klines: MarketData[]) => [];
export const identifyTraditionalBuyZone = (klines: MarketData[]): number | null => null;
export const calculateRSI = (prices: number[], n: number) => [];


export const calculateHourlyHistory = (klines: MarketData[], timeframe?: string): HourlyStat[] => {
  if (klines.length === 0) return [];
  
  const results: HourlyStat[] = [];
  const windowSize = 52;
  
  for (let i = windowSize; i < klines.length; i++) {
    const subKlines = klines.slice(Math.max(0, i - windowSize + 1), i + 1);
    const stat = calculateCCP(subKlines);
    
    results.push({
      time: klines[i].time,
      price: klines[i].close,
      cc: stat.cc,
      velocity: stat.velocity,
      accel: stat.accel,
      state: stat.state,
      isExtreme: stat.cc >= 90 || stat.cc <= 10
    });
  }
  
  return results;
};

// Safely override performance measure
if (typeof window !== 'undefined' && window.performance && window.performance.measure) {
  const originalMeasure = window.performance.measure.bind(window.performance);
  window.performance.measure = (name: string, start?: any, end?: any) => {
    try { return originalMeasure(name, start, end); } catch (e) { return {} as any; }
  };
}

