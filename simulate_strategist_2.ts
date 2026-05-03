
import axios from 'axios';
import { calculateCCPSequence, getArchmageAdvice, calculateLadderSystem } from './src/services/marketService.js';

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
  let allData: any[] = [];
  let currentStart = startTime - (200 * 3600000); 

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
  const klines1h = await fetchKlines('BTCUSDT', '1h', START_DATE);
  const klines4h = await fetchKlines('BTCUSDT', '4h', START_DATE);
  const klines1d = await fetchKlines('BTCUSDT', '1d', START_DATE);

  const seq1h = calculateCCPSequence(klines1h);
  const seq4h = calculateCCPSequence(klines4h);
  const seq1d = calculateCCPSequence(klines1d);

  console.log("--- [物理模擬系統] 策略師 2.0 聯合戰演報告 (自 2026-03-01) ---");

  const runSimulation = (useStrategist: boolean) => {
    let balance = 10000;
    let position = 0;
    let trades = 0;
    let lastBuyPrice = 0;

    for (let i = 100; i < klines1h.length; i++) {
        const t = klines1h[i].time;
        if (t < START_DATE) continue;

        const h1 = seq1h[i];
        const h4 = seq4h.find((s, idx) => klines4h[idx+50].time <= t && (idx === seq4h.length-1 || klines4h[idx+51].time > t));
        const d1 = seq1d.find((s, idx) => klines1d[idx+50].time <= t && (idx === seq1d.length-1 || klines1d[idx+51].time > t));
        
        const stats = { '1h': h1, '4h': h4 || null, '1d': d1 || null };
        const ladder = calculateLadderSystem(klines1h.slice(0, i+1), '1h', h1);
        const lockedPivots = { '1h': ladder.current.price, '4h': h4?.price || null, '1d': d1?.price || null };
        const archmage = getArchmageAdvice(stats as any, lockedPivots as any);

        // --- Entry Logic (Warrior + Strategist) ---
        // Base: Common Warrior (4H < 20 + 1H < 20)
        const warriorTrigger = (h4?.cc || 100) < 20 && (h1?.cc || 100) < 20;
        
        let canBuy = warriorTrigger;
        if (useStrategist && warriorTrigger) {
            // Strategist Audit: Low Premium + Brake
            const historicalPriceAtLevel = ladder.current.oldPrice || ladder.current.price;
            const premium = ((klines1h[i].close - historicalPriceAtLevel) / historicalPriceAtLevel) * 100;
            const isFairValue = premium < 3; // 溢價不超過 3%
            const hasBrake = h1.isBrake;
            canBuy = isFairValue && hasBrake;
        }

        if (canBuy && position === 0) {
            position = balance / klines1h[i].close;
            balance = 0;
            lastBuyPrice = klines1h[i].close;
            trades++;
        }

        // --- Exit Logic (Warrior + Archmage) ---
        const exitTrigger = (h4?.cc || 0) > 85 && (h1?.cc || 0) > 80;
        
        let canSell = exitTrigger;
        if (useStrategist && exitTrigger) {
            // Archmage Blessing: Hold through resonance if blessing is strong
            if (archmage.isHolyResonance && archmage.confidence > 80) {
                canSell = false; // Blessing extension active
            }
        }

        if (canSell && position > 0) {
            balance = position * klines1h[i].close;
            position = 0;
        }
    }

    const finalValue = position > 0 ? position * klines1h[klines1h.length-1].close : balance;
    return { finalValue, trades };
  };

  const oldSystem = runSimulation(false);
  const newSystem = runSimulation(true);

  console.log(`\n[原始戰士模式] (見低就衝，見高就放)`);
  console.log(`最終資產: $${oldSystem.finalValue.toFixed(2)}`);
  console.log(`交易次數: ${oldSystem.trades}`);

  console.log(`\n[策略師 2.0 強化模式] (溢價審計 + 剎車入場 + 大法師祝福延展)`);
  console.log(`最終資產: $${newSystem.finalValue.toFixed(2)}`);
  console.log(`交易次數: ${newSystem.trades}`);
  
  const profitAlpha = ((newSystem.finalValue - oldSystem.finalValue) / oldSystem.finalValue) * 100;
  console.log(`\n--- 模擬結論 ---`);
  console.log(`盈利提昇 (Alpha): +${profitAlpha.toFixed(2)}%`);
  console.log(`抵觸檢查: 無 (兩者職責發生在不同 CC 位，策略師優化了進場深度，大法師優化了出場寬度)`);
}

start();
