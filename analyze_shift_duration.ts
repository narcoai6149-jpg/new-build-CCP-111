import axios from 'axios';

interface MarketData {
  time: number;
  close: number;
}

const getCC = (prices: number[]): number => {
  if (prices.length === 0) return 50;
  const current = prices[prices.length - 1];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  return ((current - min) / range) * 100;
};

async function fetchKlines(symbol: string, interval: string, limit: number, endTime?: number): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  const params: any = { symbol, interval, limit };
  if (endTime) params.endTime = endTime;
  
  const response = await axios.get(url, { params });
  return response.data.map((d: any) => ({
    time: d[0],
    close: parseFloat(d[4]),
  }));
}

async function getLongHistory(symbol: string, interval: string, totalLimit: number): Promise<MarketData[]> {
  let allKlines: MarketData[] = [];
  let endTime: number | undefined = undefined;
  
  while (allKlines.length < totalLimit) {
    const batch = await fetchKlines(symbol, interval, 1000, endTime);
    if (batch.length === 0) break;
    allKlines = [...batch, ...allKlines];
    endTime = batch[0].time - 1;
    console.log(`Fetched ${allKlines.length} klines...`);
  }
  return allKlines.slice(-totalLimit);
}

async function analyze() {
  const symbol = 'BTCUSDT';
  const interval = '4h'; // 4H is best for structural shifts
  const totalKlines = 6570; // ~3 years
  
  console.log("Fetching BTC history for 3 years...");
  const klines = await getLongHistory(symbol, interval, totalKlines);
  
  const windowSize = 50;
  let lastSupportPrice = 0;
  let lastShiftTime = 0;
  let currentDirection: 'up' | 'down' | 'neutral' = 'neutral';
  
  const upDurations: number[] = [];
  const downDurations: number[] = [];
  
  console.log("Analyzing shifts...");
  
  for (let i = windowSize; i < klines.length; i++) {
    const prices = klines.slice(i - windowSize + 1, i + 1).map(k => k.close);
    const cc = getCC(prices);
    const currentPrice = klines[i].close;
    const currentTime = klines[i].time;
    
    // Check if CC is in neutral zone (40-60)
    if (cc >= 45 && cc <= 55) {
      if (lastSupportPrice === 0) {
        lastSupportPrice = currentPrice;
        lastShiftTime = currentTime;
        continue;
      }
      
      const diffPct = (currentPrice - lastSupportPrice) / lastSupportPrice * 100;
      
      if (diffPct > 1.5) {
        // Support Shift UP
        if (lastShiftTime > 0) {
          const durationDays = (currentTime - lastShiftTime) / (1000 * 60 * 60 * 24);
          upDurations.push(durationDays);
        }
        lastSupportPrice = currentPrice;
        lastShiftTime = currentTime;
        currentDirection = 'up';
      } else if (diffPct < -1.5) {
        // Support Shift DOWN
        if (lastShiftTime > 0) {
          const durationDays = (currentTime - lastShiftTime) / (1000 * 60 * 60 * 24);
          downDurations.push(durationDays);
        }
        lastSupportPrice = currentPrice;
        lastShiftTime = currentTime;
        currentDirection = 'down';
      }
    }
  }
  
  const avg = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const median = (arr: number[]) => {
    if (arr.length === 0) return 0;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };

  console.log("\n=== BTC Technical Support Shift Analysis (3 Years) ===");
  console.log(`Total Shift Events Found: ${upDurations.length + downDurations.length}`);
  
  console.log("\n[上升位 (Support Shift UP)]");
  console.log(`次數: ${upDurations.length}`);
  console.log(`平均維持天數: ${avg(upDurations).toFixed(2)} 天`);
  console.log(`中位數: ${median(upDurations).toFixed(2)} 天`);
  console.log(`最短: ${Math.min(...upDurations).toFixed(2)} 天`);
  console.log(`最長: ${Math.max(...upDurations).toFixed(2)} 天`);
  
  console.log("\n[下跌位 (Support Shift DOWN)]");
  console.log(`次數: ${downDurations.length}`);
  console.log(`平均維持天數: ${avg(downDurations).toFixed(2)} 天`);
  console.log(`中位數: ${median(downDurations).toFixed(2)} 天`);
  console.log(`最短: ${Math.min(...downDurations).toFixed(2)} 天`);
  console.log(`最長: ${Math.max(...downDurations).toFixed(2)} 天`);
  
  console.log("\n[綜合結論]");
  const allDurations = [...upDurations, ...downDurations];
  console.log(`全週期平均維持天數: ${avg(allDurations).toFixed(2)} 天`);
  console.log(`情緒物理規律: 上升位通常比下跌位維持時間更${avg(upDurations) > avg(downDurations) ? '長' : '短'}。`);
}

analyze().catch(console.error);
