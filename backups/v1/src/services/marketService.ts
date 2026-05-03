export interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CCPStats {
  cc: number;
  deltaCC: number;
  accel: number;
  noise: number;
  pressure: number;
  rsi: number;
  price: number;
  state: 'Ignition' | 'Blow-off' | 'Fatigue' | 'Reversal' | 'Normal';
  lastReversalTime?: number;
  isPressing: boolean;
  isDivergent: boolean;
  cycleIndex: number; // Mapped -50 to +50
}

export interface HistoricalCycleStats {
  avgPressDuration: number; // in periods
  avgTimeToReversal: number; // in periods
  totalCycles: number;
}

export const fetchKlines = async (symbol: string, interval: string, limit: number = 100): Promise<MarketData[]> => {
  try {
    const url = `/api/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.error(`Fetch failed with status ${response.status}:`, errorData);
      throw new Error(errorData.error || `HTTP error ${response.status}`);
    }

    const data = await response.json();
    return data.map((d: any) => ({
      time: d[0],
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      volume: parseFloat(d[5]),
    }));
  } catch (error) {
    console.error('Error fetching klines:', error);
    return [];
  }
};

export const calculateRSI = (data: number[], period: number = 14): number => {
  if (data.length <= period) return 50;
  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = data[data.length - i] - data[data.length - i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
};

export const calculateCCP = (klines: MarketData[]): CCPStats => {
  const prices = klines.map(k => k.close);
  const currentPrice = prices[prices.length - 1];
  const prevPrice = prices[prices.length - 2];
  
  // CC calculation: Normalized position in a 50-period window
  const window = 50;
  const recentPrices = prices.slice(-window);
  const min = Math.min(...recentPrices);
  const max = Math.max(...recentPrices);
  
  // Avoid division by zero
  const range = max - min || 1;
  const cc = ((currentPrice - min) / range) * 100;
  
  const prevRecentPrices = prices.slice(-window - 1, -1);
  const prevMin = Math.min(...prevRecentPrices);
  const prevMax = Math.max(...prevRecentPrices);
  const prevRange = prevMax - prevMin || 1;
  const prevCC = ((prevPrice - prevMin) / prevRange) * 100;
  
  const deltaCC = cc - prevCC;
  
  const prevPrevRecentPrices = prices.slice(-window - 2, -2);
  const prevPrevMin = Math.min(...prevPrevRecentPrices);
  const prevPrevMax = Math.max(...prevPrevRecentPrices);
  const prevPrevRange = prevPrevMax - prevPrevMin || 1;
  const prevPrevCC = ((prices[prices.length - 3] - prevPrevMin) / prevPrevRange) * 100;
  
  const prevDeltaCC = prevCC - prevPrevCC;
  const accel = deltaCC - prevDeltaCC;
  
  // Noise: Volatility of the last 10 periods
  const returns = [];
  for (let i = 1; i < 11; i++) {
    returns.push(Math.abs((prices[prices.length - i] - prices[prices.length - i - 1]) / prices[prices.length - i - 1]));
  }
  const noise = (returns.reduce((a, b) => a + b, 0) / returns.length) * 1000;

  // Pressure: Distance from the 100-period high
  const fullWindow = klines.map(k => k.high);
  const periodHigh = Math.max(...fullWindow);
  const pressure = (periodHigh - currentPrice) / periodHigh;

  const rsi = calculateRSI(prices);

  // Determine Press: High CC + Low Speed + High Noise
  const isPressing = cc > 85 && Math.abs(deltaCC) < 0.8 && noise > 0.5;

  // Determine Divergence: Price up but CC down
  const priceChange = currentPrice - prices[prices.length - 2];
  const isDivergent = priceChange > 0 && deltaCC < -1 && cc > 60;

  // Determine state based on user's matrix
  let state: CCPStats['state'] = 'Normal';
  if (cc > 30 && cc < 60 && deltaCC > 0 && noise < 0.5) state = 'Ignition';
  else if (cc > 80 && cc < 90 && deltaCC > 0) state = 'Blow-off';
  else if (cc > 90 && deltaCC < 0) state = 'Fatigue';
  else if (cc > 80 && deltaCC < -2) state = 'Reversal';

  const cycleIndex = cc - 50;

  return { cc, deltaCC, accel, noise, pressure, rsi, price: currentPrice, state, isPressing, isDivergent, cycleIndex };
};

export const analyzeHistoricalCycles = (klines: MarketData[]): HistoricalCycleStats => {
  const window = 50;
  const pressEvents: { start: number; end: number | null; rev: number | null }[] = [];
  let currentPress: any = null;

  for (let i = window + 2; i < klines.length; i++) {
    const subKlines = klines.slice(0, i + 1);
    const stats = calculateCCP(subKlines);

    if (stats.isPressing) {
      if (!currentPress) {
        currentPress = { start: i, end: null, rev: null };
        pressEvents.push(currentPress);
      }
    } else {
      if (currentPress) {
        currentPress.end = i;
        // Look ahead for reversal within next 10 periods
        for (let j = i; j < Math.min(i + 10, klines.length); j++) {
          const futureStats = calculateCCP(klines.slice(0, j + 1));
          if (futureStats.state === 'Reversal') {
            currentPress.rev = j;
            break;
          }
        }
        currentPress = null;
      }
    }
  }

  const completedPresses = pressEvents.filter(e => e.end !== null);
  const avgDuration = completedPresses.length > 0 
    ? completedPresses.reduce((acc, e) => acc + (e.end! - e.start), 0) / completedPresses.length 
    : 0;
    
  const revEvents = completedPresses.filter(e => e.rev !== null);
  const avgTimeToRev = revEvents.length > 0
    ? revEvents.reduce((acc, e) => acc + (e.rev! - e.start), 0) / revEvents.length
    : 0;

  return {
    avgPressDuration: Number(avgDuration.toFixed(1)),
    avgTimeToReversal: Number(avgTimeToRev.toFixed(1)),
    totalCycles: completedPresses.length
  };
};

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
}

export interface ReversalAnalytics {
  avgHoursToTop: number;
  avgHoursToBottom: number;
  topCrossCount: number;
  bottomCrossCount: number;
}

export const calculateReversalAnalytics = (klines: MarketData[], interval: string): ReversalAnalytics => {
  const ccHistory: { cc: number; isPressing: boolean; state: string; time: number }[] = [];
  const window = 50;
  
  // 1. Generate full history of states
  for (let i = window; i < klines.length; i++) {
    const subKlines = klines.slice(0, i + 1);
    const stats = calculateCCP(subKlines);
    ccHistory.push({ 
      cc: stats.cc, 
      isPressing: stats.isPressing, 
      state: stats.state,
      time: klines[i].time 
    });
  }

  let topEvents: number[] = []; // hours from pressure to peak
  let bottomEvents: number[] = [];

  // Helper to get hours from periods
  const getHours = (periods: number) => {
    if (interval === '1h') return periods;
    if (interval === '4h') return periods * 4;
    if (interval === '12h') return periods * 12;
    if (interval === '1d') return periods * 24;
    return periods;
  };

  // 2. Scan for High Risk Pressure -> Peak -> Negative Cross
  for (let i = 0; i < ccHistory.length; i++) {
    if (ccHistory[i].cc > 70 && ccHistory[i].isPressing) {
      const pressureStartTime = i;
      let peakIdx = i;
      let reachedNegative = false;
      let reversalIdx = -1;

      for (let j = i + 1; j < ccHistory.length; j++) {
        if (ccHistory[j].cc > ccHistory[peakIdx].cc) peakIdx = j;
        
        if (ccHistory[j].state === 'Reversal' && reversalIdx === -1) {
          reversalIdx = j;
        }

        if (ccHistory[j].cc < 50) {
          reachedNegative = true;
          if (reversalIdx !== -1) {
            topEvents.push(getHours(reversalIdx - pressureStartTime));
          } else {
            topEvents.push(getHours(peakIdx - pressureStartTime));
          }
          i = j; // Skip to after this cycle
          break;
        }
      }
    }
  }

  // 3. Scan for Focus Zone Pressure -> Trough -> Positive Cross
  for (let i = 0; i < ccHistory.length; i++) {
    if (ccHistory[i].cc < 30 && ccHistory[i].isPressing) {
      const pressureStartTime = i;
      let troughIdx = i;
      let reachedPositive = false;
      let reversalIdx = -1;

      for (let j = i + 1; j < ccHistory.length; j++) {
        if (ccHistory[j].cc < ccHistory[troughIdx].cc) troughIdx = j;

        if (ccHistory[j].state === 'Reversal' && reversalIdx === -1) {
          reversalIdx = j;
        }

        if (ccHistory[j].cc > 50) {
          reachedPositive = true;
          if (reversalIdx !== -1) {
            bottomEvents.push(getHours(reversalIdx - pressureStartTime));
          } else {
            bottomEvents.push(getHours(troughIdx - pressureStartTime));
          }
          i = j;
          break;
        }
      }
    }
  }

  return {
    avgHoursToTop: topEvents.length > 0 ? topEvents.reduce((a, b) => a + b, 0) / topEvents.length : 0,
    avgHoursToBottom: bottomEvents.length > 0 ? bottomEvents.reduce((a, b) => a + b, 0) / bottomEvents.length : 0,
    topCrossCount: topEvents.length,
    bottomCrossCount: bottomEvents.length
  };
};

export interface BacktestResult {
  totalProfit: number;
  winRate: number;
  tradeCount: number;
  avgProfitPerTrade: number;
  maxDrawdown: number;
}

export const runBacktest = (klines: MarketData[], interval: string): BacktestResult => {
  const window = 50;
  let balance = 10000; // Start with $10,000
  let position = 0;
  let entryPrice = 0;
  let trades = 0;
  let wins = 0;
  let totalPnL = 0;
  let maxBalance = balance;
  let maxDD = 0;

  // Pre-calculate thresholds based on the full history provided (usually 1000 candles)
  const ccHistory: number[] = [];
  for (let i = window; i < klines.length; i++) {
    const subKlines = klines.slice(0, i + 1);
    ccHistory.push(calculateCCP(subKlines).cc);
  }
  const sortedCC = [...ccHistory].sort((a, b) => a - b);
  const lowThreshold = sortedCC[Math.floor(sortedCC.length * 0.05)] || 10;
  const highThreshold = sortedCC[Math.floor(sortedCC.length * 0.95)] || 90;

  // Simulation loop
  for (let i = window + 1; i < klines.length; i++) {
    const subKlines = klines.slice(0, i + 1);
    const stats = calculateCCP(subKlines);
    const currentPrice = klines[i].close;

    // Entry Logic: Super Focus Zone
    if (position === 0 && stats.cc <= lowThreshold) {
      position = balance / currentPrice;
      entryPrice = currentPrice;
      balance = 0;
    } 
    // Exit Logic: Super High Risk Zone or Neutral Cross
    else if (position > 0 && (stats.cc >= highThreshold || stats.cc >= 50)) {
      const pnl = (currentPrice - entryPrice) / entryPrice;
      balance = position * currentPrice;
      totalPnL += pnl;
      trades++;
      if (pnl > 0) wins++;
      position = 0;
      
      if (balance > maxBalance) maxBalance = balance;
      const dd = (maxBalance - balance) / maxBalance;
      if (dd > maxDD) maxDD = dd;
    }
  }

  // Final close if in position
  if (position > 0) {
    balance = position * klines[klines.length - 1].close;
  }

  const finalProfit = ((balance - 10000) / 10000) * 100;

  return {
    totalProfit: Number(finalProfit.toFixed(2)),
    winRate: trades > 0 ? Number(((wins / trades) * 100).toFixed(1)) : 0,
    tradeCount: trades,
    avgProfitPerTrade: trades > 0 ? Number((finalProfit / trades).toFixed(2)) : 0,
    maxDrawdown: Number((maxDD * 100).toFixed(2))
  };
};

export const calculateMultiPeriodStats = (klines: MarketData[], interval: string): MultiPeriodStats => {
  const ccHistory: number[] = [];
  // Calculate CC for each point in history to get a distribution
  for (let i = 50; i < klines.length; i++) {
    const subKlines = klines.slice(0, i + 1);
    ccHistory.push(calculateCCP(subKlines).cc);
  }

  const sortedCC = [...ccHistory].sort((a, b) => a - b);
  const superLowThreshold = sortedCC[Math.floor(sortedCC.length * 0.05)] || 10; // 5th percentile
  const superHighThreshold = sortedCC[Math.floor(sortedCC.length * 0.95)] || 90; // 95th percentile

  const cycleHistory = ccHistory.map(cc => cc - 50);
  
  const getAvg = (days: number) => {
    let periods = 0;
    if (interval === '1h') periods = days * 24;
    else if (interval === '4h') periods = days * 6;
    else if (interval === '12h') periods = days * 2;
    else if (interval === '1d') periods = days;
    
    const slice = cycleHistory.slice(-Math.min(periods, cycleHistory.length));
    return slice.length > 0 ? slice.reduce((a, b) => a + b, 0) / slice.length : 0;
  };

  const histMax = Math.max(...cycleHistory);
  const histMin = Math.min(...cycleHistory);
  
  // Natural Buffer: Mean +/- 1 Standard Deviation
  const mean = cycleHistory.reduce((a, b) => a + b, 0) / cycleHistory.length;
  const stdDev = Math.sqrt(cycleHistory.map(x => Math.pow(x - mean, 2)).reduce((a, b) => a + b, 0) / cycleHistory.length);

  return {
    oneWeek: getAvg(7),
    oneMonth: getAvg(30),
    twoHundredDays: getAvg(200),
    twoYears: getAvg(730),
    histMax,
    histMin,
    naturalBufferTop: mean + stdDev,
    naturalBufferBottom: mean - stdDev,
    superHighThreshold,
    superLowThreshold
  };
};
