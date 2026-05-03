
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

async function fetchKlines(symbol: string, interval: string, startTime: number): Promise<MarketData[]> {
  const url = `https://api.binance.com/api/v3/klines`;
  const response = await axios.get(url, {
    params: {
      symbol,
      interval,
      startTime,
      limit: 1000
    }
  });
  
  // Binance returns 1000 max. We might need to fetch more if the gap is large.
  let data = response.data;
  let allData = [...data];
  
  while (data.length === 1000) {
    const lastTime = data[data.length - 1][0];
    const nextResponse = await axios.get(url, {
      params: {
        symbol,
        interval,
        startTime: lastTime + 1,
        limit: 1000
      }
    });
    data = nextResponse.data;
    allData = [...allData, ...data];
    if (data.length < 1000) break;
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

async function simulate(h1Threshold: number, m30Threshold: number, h1Data: MarketData[], m30Data: MarketData[]) {
  const h1Sequence = calculateCCPSequence(h1Data);
  const m30Sequence = calculateCCPSequence(m30Data);

  let capital = 10000;
  let position = 0;
  let trades = 0;
  let wins = 0;
  let losses = 0;
  let entryPrice = 0;
  let maxCapital = 10000;
  let maxDrawdown = 0;

  for (let j = 0; j < m30Sequence.length; j++) {
    const currentTime = m30Data[j + 50].time;
    const h1Index = h1Sequence.findIndex((s, idx) => {
        const h1Time = h1Data[idx+50].time;
        return h1Time <= currentTime && (idx === h1Sequence.length - 1 || h1Data[idx+51].time > currentTime);
    });

    if (h1Index === -1) continue;

    const h1 = h1Sequence[h1Index];
    const m30 = m30Sequence[j];
    const currentPrice = m30.price;

    if (position === 0) {
      if (h1.cc < h1Threshold && m30.cc < m30Threshold) {
        position = capital / currentPrice;
        entryPrice = currentPrice;
        capital = 0;
        trades++;
      }
    } else {
      if (h1.cc > 80 && m30.cc > 90) {
        const exitCapital = position * currentPrice;
        if (currentPrice > entryPrice) wins++;
        else losses++;
        capital = exitCapital;
        position = 0;
        
        if (capital > maxCapital) maxCapital = capital;
        const dd = (maxCapital - capital) / maxCapital;
        if (dd > maxDrawdown) maxDrawdown = dd;
      }
    }
  }

  if (position > 0) {
    capital = position * m30Data[m30Data.length - 1].close;
    position = 0;
  }

  return { capital, trades, winRate: trades > 0 ? (wins / trades) * 100 : 0, maxDrawdown: maxDrawdown * 100 };
}

async function start() {
  const START_TIME = new Date('2026-03-01T00:00:00Z').getTime();
  console.log(`正在抓取數據 (自 2026-03-01)...`);
  const h1Data = await fetchKlines('BTCUSDT', '1h', START_TIME - (50 * 3600000)); // Buffer for CC
  const m30Data = await fetchKlines('BTCUSDT', '30m', START_TIME - (50 * 1800000));

  console.log(`數據抓取完成。1H 條數: ${h1Data.length}, 30M 條數: ${m30Data.length}`);
  
  const scenarios = [
    { name: '1H < 15, 30M < 5', h1: 15, m30: 5 },
    { name: '1H < 20, 30M < 5', h1: 20, m30: 5 },
    { name: '1H < 25, 30M < 5', h1: 25, m30: 5 },
    { name: '1H < 30, 30M < 5', h1: 30, m30: 5 },
  ];

  for (const s of scenarios) {
    const result = await simulate(s.h1, s.m30, h1Data, m30Data);
    console.log(`\n方案: ${s.name}`);
    console.log(`最終本金: $${result.capital.toFixed(2)}`);
    console.log(`總交易次數: ${result.trades}`);
    console.log(`勝率: ${result.winRate.toFixed(2)}%`);
    console.log(`最大回撤: ${result.maxDrawdown.toFixed(2)}%`);
    console.log(`收益率: ${((result.capital - 10000) / 100).toFixed(2)}%`);
  }
}

start();
