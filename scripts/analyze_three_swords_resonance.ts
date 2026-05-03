import axios from 'axios';

interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const BINANCE_BASE = "https://api.binance.com/api/v3/klines";

async function fetchKlines(symbol: string, interval: string, limit: number, endTime?: number): Promise<MarketData[]> {
  const params: any = { symbol, interval, limit };
  if (endTime) params.endTime = endTime;
  
  try {
    const res = await axios.get(BINANCE_BASE, { params });
    return res.data.map((d: any) => ({
      time: d[0],
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4]),
      volume: parseFloat(d[5])
    }));
  } catch (e) {
    return [];
  }
}

async function fetchLongHistory(symbol: string, interval: string, total: number): Promise<MarketData[]> {
  let all: MarketData[] = [];
  let endTime: number | undefined = undefined;
  while (all.length < total) {
    const limit = Math.min(1000, total - all.length);
    const batch = await fetchKlines(symbol, interval, limit, endTime);
    if (batch.length === 0) break;
    all = [...batch, ...all];
    endTime = batch[0].time - 1;
    await new Promise(r => setTimeout(r, 50));
  }
  return all.sort((a, b) => a.time - b.time);
}

function getCC(prices: number[]): number {
  if (prices.length < 50) return 50;
  const current = prices[prices.length - 1];
  const window = prices.slice(-50);
  const min = Math.min(...window);
  const max = Math.max(...window);
  if (max === min) return 50;
  return ((current - min) / (max - min)) * 100;
}

async function runAnalysis() {
  const symbol = "BTCUSDT";
  console.log("正在執行：三劍俠共振頻率分析 (1D + 4H + 1H)...");
  
  // Fetch approx 2 years of 1h data
  const h1 = await fetchLongHistory(symbol, "1h", 17500);
  const h4 = await fetchLongHistory(symbol, "4h", 4500);
  const d1 = await fetchLongHistory(symbol, "1d", 800);
  
  let lowCount = 0;
  let midCount = 0;
  let highCount = 0;
  
  let lowEvents = 0;
  let midEvents = 0;
  let highEvents = 0;

  // Recovery counters
  let recover1d = 0;
  let recover2d = 0;
  let recover3d = 0;
  let recoveryTimes: number[] = [];

  let inLow = false;
  let inMid = false;
  let inHigh = false;
  let inFractalDip = false;

  let fractalDipCount = 0;
  let fractalDipEvents = 0;

  // Pre-calculate CC1H for efficiency in recovery search
  const cc1hMap = h1.map((_, i) => i >= 50 ? getCC(h1.slice(i - 50, i + 1).map(k => k.close)) : 50);

  for (let i = 100; i < h1.length; i++) {
    const time = h1[i].time;
    // ... we still need to calculate CC4 and CCD at each point for resonance check
    const subH4 = h4.filter(k => k.time <= time).slice(-50);
    const subD1 = d1.filter(k => k.time <= time).slice(-50);
    
    if (subH4.length < 50 || subD1.length < 50) continue;
    
    const cc1 = cc1hMap[i];
    const cc4 = getCC(subH4.map(k => k.close));
    const ccd = getCC(subD1.map(k => k.close));
    
    const isLow = cc1 < 20 && cc4 < 20 && ccd < 20;
    const isMid = cc1 >= 30 && cc1 <= 60 && cc4 >= 30 && cc4 <= 60 && ccd >= 30 && ccd <= 60;
    const isHigh = cc1 > 60 && cc4 > 60 && ccd > 60;
    
    // NEW: User combination: 1D > 50 AND (4H < 20 && 1H < 20)
    const isFractalDip = ccd > 50 && cc4 < 20 && cc1 < 20;

    if (isFractalDip) {
      fractalDipCount++;
      if (!inFractalDip) {
        fractalDipEvents++;
        inFractalDip = true;
      }
    } else {
      inFractalDip = false;
    }

    if (isLow) {
      lowCount++;
      if (!inLow) {
        lowEvents++;
        inLow = true;

        // Search for recovery to CC 50
        let recovered = false;
        for (let j = i + 1; j < h1.length; j++) {
          if (cc1hMap[j] >= 50) {
            const diffMs = h1[j].time - time;
            const diffHours = diffMs / (1000 * 60 * 60);
            recoveryTimes.push(diffHours);
            if (diffHours <= 24) recover1d++;
            if (diffHours <= 48) recover2d++;
            if (diffHours <= 72) recover3d++;
            recovered = true;
            break;
          }
        }
      }
    } else {
      inLow = false;
    }
    if (isMid) {
      midCount++;
      if (!inMid) {
        midEvents++;
        inMid = true;
      }
    } else {
      inMid = false;
    }
    
    if (isHigh) {
      highCount++;
      if (!inHigh) {
        highEvents++;
        inHigh = true;
      }
    } else {
      inHigh = false;
    }
  }
  
  console.log(`\n--- 三劍俠共振頻率分析結果 (約兩年數據) ---`);
  console.log(`1. 同時處於低位 (< 20):`);
  console.log(`   - 累計小時數: ${lowCount}`);
  console.log(`   - 獨立事件數: ${lowEvents}`);
  console.log(`   - 成功返回 CC 50 的統計 (從觸發瞬間起算):`);
  console.log(`     - 1天內 (<= 24h): ${recover1d} 次 (${(recover1d / lowEvents * 100).toFixed(1)}%)`);
  console.log(`     - 2天內 (<= 48h): ${recover2d} 次 (${(recover2d / lowEvents * 100).toFixed(1)}%)`);
  console.log(`     - 3天內 (<= 72h): ${recover3d} 次 (${(recover3d / lowEvents * 100).toFixed(1)}%)`);
  console.log(`     - 平均返回時長: ${(recoveryTimes.length ? recoveryTimes.reduce((a, b) => a + b, 0) / recoveryTimes.length : 0).toFixed(1)} 小時`);
  
  console.log(`\n2. 同時處於中性區 (30 - 60):`);
  console.log(`   - 累計小時數: ${midCount}`);
  console.log(`   - 獨立事件數: ${midEvents}`);
  
  console.log(`\n3. 同時處於高位 (> 60):`);
  console.log(`   - 累計小時數: ${highCount}`);
  console.log(`   - 獨立事件數: ${highEvents}`);

  console.log(`\n4. 牛市回調組合 (1D > 50 且 4H & 1H < 20):`);
  console.log(`   - 累計小時數: ${fractalDipCount}`);
  console.log(`   - 獨立事件數: ${fractalDipEvents}`);
  
  console.log("\n* 獨立事件定義為進入該區間後直到脫離該區間為一次完整事件。");
}

runAnalysis();
