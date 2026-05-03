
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
  if (interval === '15m') return 900000;
  if (interval === '30m') return 1800000;
  if (interval === '1h') return 3600000;
  if (interval === '4h') return 3600000 * 4;
  if (interval === '1d') return 3600000 * 24;
  return 3600000;
}

async function fetchKlinesSince(symbol: string, interval: string, startTime: number): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  let allData: any[] = [];
  let currentStart = startTime - (50 * getMs(interval)); // Buffer for CC window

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

async function analyzeVolatilityAndCC(interval: string, startTime: number) {
  const klines = await fetchKlinesSince('BTCUSDT', interval, startTime);
  const sequence = calculateCCPSequence(klines);
  
  const bins = {
    'Super Peak (CC > 95)': { count: 0 },
    'Alert (CC 80-95)': { count: 0 },
    'Neutral (CC 31-79)': { count: 0 },
    'Attack (CC 20-30)': { count: 0 },
    'Buy Zone (CC 5-20)': { count: 0 },
    'Moat (CC < 5)': { count: 0 },
  };

  const actualSequence = sequence.filter(s => s.price > 0); // Cleanup

  for (let i = 0; i < actualSequence.length; i++) {
    const cc = actualSequence[i].cc;
    if (cc >= 95) bins['Super Peak (CC > 95)'].count++;
    else if (cc >= 80) bins['Alert (CC 80-95)'].count++;
    else if (cc > 30 && cc < 80) bins['Neutral (CC 31-79)'].count++;
    else if (cc > 20 && cc <= 30) bins['Attack (CC 20-30)'].count++;
    else if (cc >= 5 && cc <= 20) bins['Buy Zone (CC 5-20)'].count++;
    else if (cc < 5) bins['Moat (CC < 5)'].count++;
  }

  console.log(`\n--- [時區: ${interval.toUpperCase()}] 分佈分析 (2026-03-01 至今) ---`);
  console.log(`| 情緒區間 | 觸發次數 | 機率比率 | 買入推薦度 |`);
  console.log(`| :--- | :--- | :--- | :--- |`);
  
  Object.entries(bins).forEach(([key, val]) => {
    const ratio = (val.count / actualSequence.length * 100).toFixed(2);
    let recommendation = "---";
    if (key.includes('< 5')) recommendation = "⭐⭐⭐⭐⭐ (最強買點)";
    else if (key.includes('5-20')) recommendation = "⭐⭐⭐⭐ (安全買點)";
    else if (key.includes('20-30')) recommendation = "⭐⭐ (進攻點)";
    
    console.log(`| ${key} | ${val.count} | ${ratio}% | ${recommendation} |`);
  });
}

async function start() {
  const START_DATE = new Date('2026-03-01T00:00:00Z').getTime();
  console.log("正在執行各時區情緒地圖回測...");
  const tfs = ['15m', '30m', '1h', '4h', '1d'];
  for (const tf of tfs) {
    await analyzeVolatilityAndCC(tf, START_DATE);
  }
}

start();
