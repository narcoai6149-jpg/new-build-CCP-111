import { MarketData, CCPStats, HappyBLStats, LadderResult, MarketDiagnosis, LadderStep } from '../types';

export const calculateCCInternal = (prices: number[]) => {
  if (prices.length < 2) return { cc: 50, rawCC: 50, unitValue: 0, overflow: 0 };
  const current = prices[prices.length - 1];
  const refWindow = prices.slice(0, -1);
  const min = Math.min(...refWindow), max = Math.max(...refWindow);
  const range = max - min;
  if (range <= 0) return { cc: 50, rawCC: 50, unitValue: 0, overflow: 0 };
  const rawCC = ((current - min) / range) * 100;
  return { cc: Math.max(0, Math.min(100, rawCC)), rawCC, unitValue: range / 100, overflow: rawCC > 100 ? rawCC - 100 : (rawCC < 0 ? rawCC : 0) };
};

export const getCC = (prices: number[]): number => {
  if (prices.length < 50) return 50;
  const current = prices[prices.length - 1];
  const min = Math.min(...prices), max = Math.max(...prices);
  return max === min ? 50 : ((current - min) / (max - min)) * 100;
};

export const calculateMA = (data: number[], period: number): number => data.length < period ? 0 : data.slice(-period).reduce((a, b) => a + b, 0) / period;

export const determineState = (cc: number, v: number, a: number, isBrake: boolean, isPressing: boolean, isBPZone: boolean, prevV: number): CCPStats['state'] => {
  if ((prevV * v < 0) && (Math.abs(prevV) > 1 || isPressing)) return 'Reversal';
  if (isBPZone) return 'BP-Zone';
  if (isBrake) return 'Braking';
  if (isPressing) return 'Pressing';
  return Math.abs(v) > 0.5 ? 'Accelerating' : 'Neutral';
};

export const createDefaultStats = (price: number): CCPStats => ({
  price, prevPrice: price, cc: 50, turboCC: 50, paCC: 50, prevCC: 50, prevTurboCC: 50, prevPACC: 50, p2CC: 50, rangeMin: price, rangeMax: price, velocity: 0, accel: 0, signedAccel: 0, kineticEnergy: 0,
  brakeIntensity: 0, isBrake: false, isHardBrake: false, pressForce: 0, isPressing: false, isBPZone: false, volumeRatio: 1, 
  netForce: 0, netForceMA: 0,
  state: 'Neutral', rsi: 50,
  noise: 0, pressure: 0, isDivergent: false, isOverpowered: false, isBlowThrough: false, strategistTier: '共識層 (Consensus)', cycleIndex: 0,
  ccUnitValue: 0, rawCC: 50, overflowEnergy: 0, momentumSupply: 100, isExhaustedBounce: false
});

export const detectEmotionalPivot = (klines: MarketData[], currentCC: number, timeframe: string = '1h'): HappyBLStats | undefined => {
  const lookback = 400; let blowIdx = -1; let blowType: 'Press' | 'Cushion' | null = null; const windowSize = 50;
  for (let i = klines.length - 1; i >= Math.max(0, klines.length - lookback); i--) {
    const subPrices = klines.slice(Math.max(0, i - (windowSize - 1)), i + 1).map(k => k.close);
    if (subPrices.length < windowSize) continue;
    const cc = getCC(subPrices);
    if (cc >= 95.0) { blowIdx = i; blowType = 'Press'; break; }
    if (cc <= 5.0) { blowIdx = i; blowType = 'Cushion'; break; }
  }
  if (blowIdx === -1 || !blowType) return undefined;
  let originIdx = blowIdx;
  for (let i = blowIdx - 1; i >= Math.max(0, blowIdx - 200); i--) {
    const subPrices = klines.slice(Math.max(0, i - (windowSize - 1)), i + 1).map(k => k.close);
    if (subPrices.length < windowSize) continue;
    if (Math.abs(getCC(subPrices) - 50) < 10) { originIdx = i; break; }
  }
  const startPrice = klines[originIdx].close;
  const cyclePrices = klines.slice(blowIdx).map(k => k.close);
  const peakPrice = blowType === 'Press' ? Math.max(...cyclePrices) : Math.min(...cyclePrices);
  let anchorIdx = -1;
  for (let j = blowIdx + 1; j < klines.length; j++) {
    const midPrices = klines.slice(Math.max(0, j - (windowSize - 1)), j + 1).map(k => k.close);
    if (midPrices.length < windowSize) continue;
    if (Math.abs(getCC(midPrices) - 50) < 10) { anchorIdx = j; break; }
  }
  if (anchorIdx === -1) return { isActive: true, type: blowType, happyBL: 0, emotionalGap: 0, peakPrice, startPrice, certificationStatus: 'PENDING', stabilityScore: 0, startTime: klines[blowIdx].time };
  const anchorPrice = klines[anchorIdx].close;
  return { isActive: true, type: blowType, happyBL: Math.abs(peakPrice - startPrice) / startPrice * 100, emotionalGap: Math.abs(peakPrice - startPrice) / startPrice, peakPrice, startPrice, anchorPrice, anchorTime: klines[anchorIdx].time, certificationStatus: 'PENDING', stabilityScore: 100, startTime: klines[blowIdx].time };
};

export const calculateCCP = (klines: MarketData[], timeframe: string = '1h'): CCPStats => {
  const windowSize = 50;
  if (klines.length < windowSize + 2) return createDefaultStats(klines[klines.length - 1]?.close || 0);

  const prices = klines.map(k => k.close);
  const currentPrice = prices[prices.length - 1];
  const prevPrice = prices[prices.length - 2];
  const relevantPrices = prices.slice(-windowSize);
  const rangeMin = Math.min(...relevantPrices);
  const rangeMax = Math.max(...relevantPrices);

  const ccImpact = calculateCCInternal(relevantPrices);
  const cc = ccImpact.cc;
  
  const turboPrices = prices.slice(-12);
  const { cc: rawTurboCC } = calculateCCInternal(turboPrices);
  const shortRange = Math.max(...turboPrices) - Math.min(...turboPrices);
  const lastMove = Math.abs(currentPrice - (prices[prices.length - 2] || currentPrice));
  const nitroFactor = shortRange > 0 ? (lastMove / shortRange) : 0;
  
  let turboCC = rawTurboCC;
  if (nitroFactor > 0.4) {
    if (currentPrice > (prices[prices.length - 2] || 0)) turboCC = Math.min(100, turboCC + (nitroFactor * 8));
    else turboCC = Math.max(0, turboCC - (nitroFactor * 8));
  }
  
  const referenceWindow = prices.slice(-20);
  const avgRange = (Math.max(...referenceWindow) - Math.min(...referenceWindow)) / 2;
  const candleMove = currentPrice - (prices[prices.length - 2] || currentPrice);
  let paCC = 50 + (candleMove / (avgRange || 1)) * 50;
  paCC = Math.max(0, Math.min(100, paCC));

  const prevCCImpact = calculateCCInternal(prices.slice(-windowSize - 1, -1));
  const prevCC = prevCCImpact.cc;
  const prevTurboPrices = prices.slice(-windowSize - 1, -1);
  const { cc: prevTurboCC } = calculateCCInternal(prevTurboPrices.slice(-12));
  
  const prevReferenceWindow = prices.slice(-21, -1);
  const prevAvgRange = (Math.max(...prevReferenceWindow) - Math.min(...prevReferenceWindow)) / 2;
  const prevCandleMove = (prices[prices.length - 2] || 0) - (prices[prices.length - 3] || 0);
  let prevPACC = 50 + (prevCandleMove / (prevAvgRange || 1)) * 50;
  prevPACC = Math.max(0, Math.min(100, prevPACC));

  const p2CCImpact = calculateCCInternal(prices.slice(-windowSize - 2, -2));
  const p2CC = p2CCImpact.cc;

  const velocity = cc - prevCC;
  const prevVelocity = prevCC - p2CC;
  const rawAccel = velocity - prevVelocity;
  const kineticEnergy = 0.5 * Math.pow(velocity, 2);
  const isBrake = (velocity > 0 && rawAccel < 0) || (velocity < 0 && rawAccel > 0);
  const brakeIntensity = isBrake ? Math.abs(rawAccel) : 0;
  const isPressing = cc > 85 || cc < 15;
  const isBPZone = isPressing && isBrake && kineticEnergy < 0.05;

  const lastCandle = klines[klines.length - 1];
  const netForce = lastCandle.netForce || 0;
  const recentNetForces = klines.slice(-12).map(k => k.netForce || 0);
  const netForceMA = recentNetForces.length > 0 ? recentNetForces.reduce((a, b) => a + b, 0) / recentNetForces.length : 0;

  const volumes = klines.map(k => k.volume);
  const currentVol = volumes[volumes.length - 1];
  const avgVolLong = calculateMA(volumes, 60) || 1;
  const pricePercentile = (currentPrice - rangeMin) / (rangeMax - rangeMin || 1);
  const volatilityCompression = Math.abs(rangeMax - rangeMin) / currentPrice;

  const isLargeTF = ['1h', '4h', '1d', '1w', '1M'].includes(timeframe);
  const accumNetForceThreshold = isLargeTF ? 0.005 : 0.01;
  const volCompressionThreshold = isLargeTF ? 1.2 : 0.9;
  const isAccumulating = (cc >= 35 && cc <= 65) && (volatilityCompression < volCompressionThreshold) && (netForce > accumNetForceThreshold || netForceMA > 0);

  const distVolRatio = currentVol / (avgVolLong || 1);
  const priceMoveShort = Math.abs(currentPrice - (prices[prices.length - 12] || prices[0])) / (prices[prices.length - 12] || prices[0]);
  const isChurning = (distVolRatio > 1.3 && priceMoveShort < 0.02) || (netForce < -0.15 && priceMoveShort < 0.01); 
  const isHighDist = pricePercentile > 0.7 && (isChurning || (cc > 80 && (velocity < 0.2 || netForce < 0)));

  let isOverload = false;
  const overloadThreshold = timeframe === '4h' ? 24 : 12;
  if (klines.length >= overloadThreshold + windowSize) {
    let allExtreme = true;
    for (let j = 0; j < overloadThreshold; j++) {
      const idx = prices.length - 1 - j;
      const sub = prices.slice(idx - windowSize + 1, idx + 1);
      const c = calculateCCInternal(sub).cc;
      if (c < 90 && c > 10) { allExtreme = false; break; }
    }
    if (allExtreme) isOverload = true;
  }
  const isBlowThrough = isOverload || ((cc > 60 || cc < 40) && (Math.abs(velocity) > 5.0 || Math.abs(rawAccel) > 15.0)) || (paCC > 92 || paCC < 8);

  let derivedState = determineState(cc, velocity, rawAccel, isBrake, isPressing, isBPZone, prevVelocity);
  if (isAccumulating) derivedState = 'Accumulation';

  let strategistTier = "平穩區 (Neutral)";
  if (cc >= 95) strategistTier = "超級警戒區 (Super Alert)";
  else if (cc >= 80) strategistTier = "警戒區 (Alert)";
  else if (cc >= 40 && cc <= 60) strategistTier = "共識層 (Consensus)"; 
  else if (cc <= 5) strategistTier = "防城河 (Moat)";
  else if (cc <= 20) strategistTier = "揮刀層 (Attack)"; 
  else strategistTier = "過渡區 (Drift)";

  const recentDeltas = prices.slice(-10).map((p, i, arr) => i > 0 ? Math.abs(p - arr[i-1]) : 0);
  const avgDelta = recentDeltas.reduce((a, b) => a + b, 0) / 10;
  let targetSupply = 100 - (Math.abs(cc - 50) * 0.7) - (kineticEnergy * 1.2);
  if (isBPZone) targetSupply += 10; 
  const avgVol = volumes.slice(-30).reduce((a, b) => a + b, 0) / 30;
  const volRatio = volumes[volumes.length - 1] / (avgVol || 1);
  if (volRatio > 1.8) targetSupply += 5;
  let momentumSupply = Math.max(5, Math.min(100, targetSupply));

  let isExhaustedBounce = false;
  if (cc >= 30 && cc <= 60) {
    const lookback = 40;
    const stuckTime = 10; // Simplified for engine
    const isDyingInterest = true; // Simplified for engine
    if (cc >= 30 && cc <= 60 && isDyingInterest) isExhaustedBounce = true;
  }

  const extremeInertia: any = { lastUp: null, lastDown: null };
  // Inertia logic is complex, keeping a simplified version or moving it if really needed
  
  return {
    price: currentPrice, prevPrice, cc, turboCC, paCC, prevCC, prevTurboCC, prevPACC, p2CC, rangeMin, rangeMax, velocity, accel: Math.abs(rawAccel), signedAccel: rawAccel, kineticEnergy,
    brakeIntensity, isBrake, isHardBrake: brakeIntensity > 1.5, pressForce: 0.1, isPressing, isBPZone, volumeRatio: volRatio, 
    netForce, netForceMA,
    state: derivedState, rsi: 50,
    noise: 0, pressure: 0, isDivergent: false, isOverpowered: false, isBlowThrough, strategistTier, cycleIndex: cc - 50,
    ccUnitValue: ccImpact.unitValue, rawCC: ccImpact.rawCC, overflowEnergy: ccImpact.overflow, 
    momentumSupply, isExhaustedBounce, extremeInertia,
    happyBL: detectEmotionalPivot(klines, cc, timeframe)
  };
};

export const calculateLadderSystem = (klines: MarketData[], timeframe: string, currentCCStat?: CCPStats): LadderResult => {
  if (klines.length === 0) {
    const p = currentCCStat?.price || 0;
    return { current: { level: 0, label: 'N0', type: 'Normal', time: Date.now(), price: p, cc: 50 }, steps: [], pivotPrice: p, unitHeight: p * 0.01 };
  }
  const prices = klines.map(k => k.close);
  const currentPrice = prices[prices.length - 1];
  const windowSize = 50;
  const strongholds: LadderStep[] = [];
  
  strongholds.push({
    level: 0, label: '核心領地 (Origin)', type: 'Normal', time: klines[0].time, price: klines[0].close, cc: 50, statusLabel: '據點已建立', statusType: 'stability'
  });
  
  let inExtreme = false;
  for (let i = windowSize; i < klines.length; i++) {
    const subPrices = prices.slice(i - windowSize + 1, i + 1);
    const cc = getCC(subPrices);
    if (cc >= 95 || cc <= 5) inExtreme = true;
    else if (inExtreme && cc >= 40 && cc <= 60) {
      const lastSH = strongholds[strongholds.length - 1];
      const timeGap = klines[i].time - lastSH.time;
      const priceChangePct = Math.abs((klines[i].close - lastSH.price) / lastSH.price) * 100;
      if (timeGap >= 72 * 3600 * 1000 && priceChangePct >= 5.0) {
        const level = strongholds.length;
        strongholds.push({
          level, label: `戰略據點 ${level}`, type: 'Normal', time: klines[i].time, price: klines[i].close, cc, statusLabel: `據點 ${level} 已建立`, statusType: 'stability'
        });
        inExtreme = false;
      }
    }
  }
  const lastSH = strongholds[strongholds.length - 1];
  const pivotPrice = lastSH.price;
  const unitHeight = pivotPrice * 0.02;
  const diff = currentPrice - pivotPrice;
  const level = Math.round(diff / unitHeight);
  const currentStep: LadderStep = {
    level, label: level === 0 ? 'N0' : level > 0 ? `N${level}` : `B${Math.abs(level)}`, type: 'Normal', time: Date.now(), price: currentPrice, cc: currentCCStat?.cc || 50, oldPrice: pivotPrice, oldTime: lastSH.time
  };
  const steps: LadderStep[] = [];
  for (let l = 5; l >= -5; l--) {
    steps.push({ level: l, label: l === 0 ? 'N0' : l > 0 ? `N${l}` : `B${Math.abs(l)}`, type: 'Normal', time: 0, price: pivotPrice + (l * unitHeight), cc: 0 });
  }
  return { current: currentStep, steps, pivotPrice, unitHeight, strongholds };
};
export const calculateInertiaMap = (klines: MarketData[], currentPrice: number, lookbackDays: number): any => {
  if (klines.length === 0) return null;
  const now = Date.now();
  const lookbackMs = lookbackDays * 24 * 60 * 60 * 1000;
  const filtered = klines.filter(k => k.time >= (now - lookbackMs));
  if (filtered.length === 0) return null;
  const baseK = filtered[0];
  const basePrice = baseK.close;
  const diffPct = ((currentPrice - basePrice) / basePrice) * 100;
  const mode = diffPct >= 0 ? 'up' : 'down';
  const absDiff = Math.abs(diffPct);
  let isVacuum = false;
  let vacuumType = '';
  if (absDiff > 30) { isVacuum = true; vacuumType = 'extreme'; }
  else if (absDiff > 22 && absDiff < 25) { isVacuum = true; vacuumType = '2-3'; }
  else if (absDiff > 12 && absDiff < 18) { isVacuum = true; vacuumType = '1-2'; }
  return { mode, label: mode === 'up' ? '慣性擴張' : '慣性收縮', basePrice, baseDate: baseK.time, currentPct: diffPct, isVacuum, vacuumType };
};

export const calculateCCPSequence = (klines: MarketData[]): CCPStats[] => {
  const results: CCPStats[] = [];
  // Need at least windowSize (50) + some buffer
  for (let i = 52; i < klines.length; i++) {
    results.push(calculateCCP(klines.slice(0, i + 1)));
  }
  return results;
};

export const calculateMACD = (data: number[]) => ({ macd: 0, signal: 0, hist: 0 });

