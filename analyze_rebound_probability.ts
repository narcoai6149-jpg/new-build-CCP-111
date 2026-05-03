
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
  if (interval === '1h') return 3600000;
  if (interval === '4h') return 3600000 * 4;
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
    if (allData.length > 20000) break;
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

async function analyzeReboundDensity(interval: string, startTime: number) {
  const klines = await fetchKlinesSince('BTCUSDT', interval, startTime);
  const sequence = calculateCCPSequence(klines);
  
  const REBOUND_THRESHOLD = 0.025; // 2.5%
  const FUTURE_WINDOW = 24; // Look ahead 24 periods for rebound

  const bins = {
    'CC < 5': { count: 0, rebounds: 0 },
    'CC 5-15': { count: 0, rebounds: 0 },
    'CC 15-30': { count: 0, rebounds: 0 },
    'CC 30-50': { count: 0, rebounds: 0 },
    'CC > 50': { count: 0, rebounds: 0 },
  };

  const actualSequence = sequence.filter(s => s.price > 0);

  for (let i = 0; i < actualSequence.length - FUTURE_WINDOW; i++) {
    const stats = actualSequence[i];
    const cc = stats.cc;
    const currentPrice = stats.price;

    let binKey = '';
    if (cc < 5) binKey = 'CC < 5';
    else if (cc < 15) binKey = 'CC 5-15';
    else if (cc < 30) binKey = 'CC 15-30';
    else if (cc < 50) binKey = 'CC 30-50';
    else binKey = 'CC > 50';

    bins[binKey].count++;

    // Check for 2.5% rebound in future window
    let found = false;
    for (let j = 1; j <= FUTURE_WINDOW; j++) {
      const futureHigh = actualSequence[i + j].price; // Using price for simpler analysis
      if ((futureHigh - currentPrice) / currentPrice >= REBOUND_THRESHOLD) {
        found = true;
        break;
      }
    }
    if (found) bins[binKey].rebounds++;
  }

  console.log(`\n--- [時區: ${interval.toUpperCase()}] 2.5% 反彈點物理分佈 (2026-03-01 至今) ---`);
  console.log(`| 情緒區間 | 樣本數量 | 2.5%+反彈達成次數 | 反彈成功率 (機率) |`);
  console.log(`| :--- | :--- | :--- | :--- |`);
  
  Object.entries(bins).forEach(([key, val]) => {
    const rate = val.count > 0 ? (val.rebounds / val.count * 100).toFixed(2) : '0.00';
    console.log(`| ${key} | ${val.count} | ${val.rebounds} | ${rate}% |`);
  });
}

async function start() {
  const START_DATE = new Date('2026-03-01T00:00:00Z').getTime();
  console.log("正在執行「反彈捕捉效率」深度物理回測...");
  const tfs = ['1h', '4h', '1d'];
  for (const tf of tfs) {
    await analyzeReboundDensity(tf, START_DATE);
  }
}

start();
