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
  const daysRequested = 3 * 365;
  const historyRequired = daysRequested + 50; // Add CC window
  
  console.log(`正在執行：1D < 20 頻率分析 (過去 3 年, 約 ${daysRequested} 天)...`);
  
  const d1 = await fetchLongHistory(symbol, "1d", historyRequired);
  
  if (d1.length < 50) {
    console.error("數據不足，無法計算 CC。");
    return;
  }

  let lowDays = 0;
  let lowEvents = 0;
  let inLow = false;
  
  // Recovery statistics
  let recover5d = 0;
  let recover10d = 0;
  let recover20d = 0;

  for (let i = 50; i < d1.length; i++) {
    const window = d1.slice(i - 50, i + 1);
    const cc = getCC(window.map(k => k.close));
    
    if (cc < 20) {
      lowDays++;
      if (!inLow) {
        lowEvents++;
        inLow = true;
        
        // Look ahead for recovery to 50
        for (let j = i + 1; j < d1.length; j++) {
            const recoveryWindow = d1.slice(j - 50, j + 1);
            const recoveryCC = getCC(recoveryWindow.map(k => k.close));
            if (recoveryCC >= 50) {
                const daysToRecover = j - i;
                if (daysToRecover <= 5) recover5d++;
                if (daysToRecover <= 10) recover10d++;
                if (daysToRecover <= 20) recover20d++;
                break;
            }
        }
      }
    } else {
      inLow = false;
    }
  }
  
  console.log(`\n--- 1D < 20 統計結果 (過去 3 年) ---`);
  console.log(`- 總分析天數: ${d1.length - 50} 天`);
  console.log(`- CC < 20 累計天數: ${lowDays} 天`);
  console.log(`- 獨立低位事件數: ${lowEvents} 次`);
  console.log(`\n- 恢復至 CC 50 的速度:`);
  console.log(`  - 5天內恢復: ${recover5d} 次 (${(recover5d / lowEvents * 100).toFixed(1)}%)`);
  console.log(`  - 10天內恢復: ${recover10d} 次 (${(recover10d / lowEvents * 100).toFixed(1)}%)`);
  console.log(`  - 20天內恢復: ${recover20d} 次 (${(recover20d / lowEvents * 100).toFixed(1)}%)`);
}

runAnalysis();
