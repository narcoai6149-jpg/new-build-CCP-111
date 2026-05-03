
import axios from 'axios';
import { calculateCCPSequence } from './src/services/marketService.js';

interface MarketData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function getMs(interval: string): number {
  if (interval === '1d') return 3600000 * 24;
  return 3600000;
}

async function fetchKlinesSince(symbol: string, interval: string, startTime: number): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  let allData: any[] = [];
  let currentStart = startTime - (100 * getMs(interval)); 

  while (true) {
    const response = await axios.get(url, {
      params: { symbol, interval, startTime: currentStart, limit: 1000 }
    });
    const data = response.data;
    if (data.length === 0) break;
    allData = [...allData, ...data];
    if (data.length < 1000) break;
    currentStart = data[data.length - 1][0] + 1;
    if (allData.length > 5000) break;
  }

  return allData.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5]),
  }));
}

async function start() {
  const START_DATE = new Date('2026-03-01T00:00:00Z').getTime();
  const d1Klines = await fetchKlinesSince('BTCUSDT', '1d', START_DATE);
  const d1Seq = calculateCCPSequence(d1Klines).filter(s => s.price > 0);

  let totalTriggers = 0;
  let droppedBelow15 = 0;
  let droppedBelow1 = 0;

  // We look for the start of a period where CC is in [15, 30]
  for (let i = 1; i < d1Seq.length; i++) {
    const prevCC = d1Seq[i-1].cc;
    const currentCC = d1Seq[i].cc;

    // Detect entry into the 15-30 zone
    if (currentCC >= 15 && currentCC <= 30 && prevCC > 30) {
      totalTriggers++;
      
      // Look forward to see if it drops further before bouncing back above 30
      let hit15 = false;
      let hit1 = false;
      
      for (let j = i + 1; j < d1Seq.length; j++) {
        const futureCC = d1Seq[j].cc;
        if (futureCC < 15) hit15 = true;
        if (futureCC < 1) hit1 = true;
        if (futureCC > 35) break; // Exit the "bottoming" phase
      }
      
      if (hit15) droppedBelow15++;
      if (hit1) droppedBelow1++;
    }
  }

  console.log(`\n--- 1D CC 情緒下墜路徑分析 (自 2026-03-01) ---`);
  console.log(`1D CC 進入 15-30 區間的總次數: ${totalTriggers} 次`);
  console.log(`隨後跌破 < 15 的次數: ${droppedBelow15} 次 (機率: ${(droppedBelow15/totalTriggers * 100).toFixed(2)}%)`);
  console.log(`隨後跌破 < 1 的次數: ${droppedBelow1} 次 (機率: ${(droppedBelow1/totalTriggers * 100).toFixed(2)}%)`);
  console.log(`\n--- 結論 ---`);
  console.log(`如果在 15-30 進場，有約 ${((totalTriggers-droppedBelow15)/totalTriggers * 100).toFixed(2)}% 的機率這就是此波情緒最低點。`);
}

start();
