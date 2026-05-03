
import { fetchKlines, calculateCCP } from '../src/services/marketService';

async function analyzeEcosystem() {
  const symbol = 'BTCUSDT';
  const interval = '4h';
  
  // Directly fetch from Binance for diagnostic
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=500`;
  const response = await fetch(url);
  const data = await response.json();
  const klines = data.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5]),
  }));
  
  const results = {
    case1: 0, // Neg -> 0 -> Pos
    case2: 0, // Pos -> 0 -> Neg
    case3: 0, // Neg -> 0 -> Neg
    case4: 0  // Pos -> 0 -> Pos
  };

  let lastZone: 'neg' | 'pos' | null = null;
  let hitZero = false;

  for (let i = 50; i < klines.length; i++) {
    const stats = calculateCCP(klines.slice(0, i + 1));
    const cc = stats.cc;

    if (cc < 30) {
      if (lastZone === 'pos' && hitZero) {
        results.case2++;
      } else if (lastZone === 'neg' && hitZero) {
        results.case3++;
      }
      lastZone = 'neg';
      hitZero = false;
    } else if (cc > 70) {
      if (lastZone === 'neg' && hitZero) {
        results.case1++;
      } else if (lastZone === 'pos' && hitZero) {
        results.case4++;
      }
      lastZone = 'pos';
      hitZero = false;
    } else if (cc >= 45 && cc <= 55) {
      if (lastZone !== null) hitZero = true;
    }
  }

  console.log('--- Ecosystem Analysis (4H) ---');
  console.log(`1. 負關注 -> 中間拉鋸 -> 正警戒: ${results.case1} 次`);
  console.log(`2. 正警戒 -> 中間拉鋸 -> 負關注: ${results.case2} 次`);
  console.log(`3. 負關注 -> 中間拉鋸 -> 回落負關注: ${results.case3} 次`);
  console.log(`4. 正警戒 -> 中間拉鋸 -> 回升正警戒: ${results.case4} 次`);
  
  const currentStats = calculateCCP(klines);
  console.log('\n--- Current Status ---');
  console.log(`Price: ${currentStats.price}`);
  console.log(`CC: ${currentStats.cc.toFixed(2)} (INX: ${currentStats.cycleIndex.toFixed(2)})`);
  console.log(`State: ${currentStats.state}`);
  console.log(`Pressing: ${currentStats.isPressing}`);
}

analyzeEcosystem();
