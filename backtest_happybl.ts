
import { calculateCCP, MarketData } from './src/services/marketService';

interface HappyBLResult {
  type: 'Press' | 'Cushion';
  startTime: number;
  endTime: number;
  startPrice: number;
  endPrice: number;
  peakPrice: number;
  happyBL: number;
  targetPrice: number;
  actualPriceAt30_70: number;
  accuracy: number;
}

async function backtestHappyBL() {
  const symbol = 'BTCUSDT';
  const interval = '4h';
  const limit = 1000; // ~166 days for 4h, let's use 1500 for ~250 days or multiple calls
  
  console.log(`Fetching ${limit} klines for ${symbol} ${interval}...`);
  const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
  const rawData = await response.json();
  
  const klines: MarketData[] = rawData.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5])
  }));

  const results: HappyBLResult[] = [];
  let activeBlow: { type: 'Press' | 'Cushion', startIdx: number, peakPrice: number } | null = null;

  for (let i = 50; i < klines.length; i++) {
    const stats = calculateCCP(klines.slice(0, i + 1));
    
    // 1. Detect Blow (CC hits 100 or 0)
    if (!activeBlow) {
      if (stats.cc >= 99.9) {
        activeBlow = { type: 'Press', startIdx: i, peakPrice: stats.price };
      } else if (stats.cc <= 0.1) {
        activeBlow = { type: 'Cushion', startIdx: i, peakPrice: stats.price };
      }
    } else {
      // Track peak during blow
      if (activeBlow.type === 'Press') {
        activeBlow.peakPrice = Math.max(activeBlow.peakPrice, stats.price);
        
        // Target: CC returns to 70
        if (stats.cc <= 70) {
          const startPrice = klines[activeBlow.startIdx].close;
          const peakPrice = activeBlow.peakPrice;
          const endPrice = stats.price;
          
          // Formula: HappyBL = (Peak - Start) / Start * 100 (Emotional Gap %)
          const emotionalGap = (peakPrice - startPrice) / startPrice;
          const happyBL = emotionalGap * 100;
          
          // Target Price to offset emotion: Peak - (Peak - Start) * 1.2 (Mean reversion + overshoot)
          // Or more simply: Price where the technical indicator "normalizes"
          const targetPrice = peakPrice - (peakPrice - startPrice) * 1.382; // Using Fibonacci extension as a proxy for emotional exhaustion
          
          results.push({
            type: 'Press',
            startTime: klines[activeBlow.startIdx].time,
            endTime: klines[i].time,
            startPrice,
            peakPrice,
            endPrice,
            happyBL,
            targetPrice,
            actualPriceAt30_70: endPrice,
            accuracy: Math.min(endPrice, targetPrice) / Math.max(endPrice, targetPrice) * 100
          });
          activeBlow = null;
        }
      } else {
        activeBlow.peakPrice = Math.min(activeBlow.peakPrice, stats.price);
        
        // Target: CC returns to 30
        if (stats.cc >= 30) {
          const startPrice = klines[activeBlow.startIdx].close;
          const peakPrice = activeBlow.peakPrice;
          const endPrice = stats.price;
          
          const emotionalGap = (startPrice - peakPrice) / startPrice;
          const happyBL = emotionalGap * 100;
          
          const targetPrice = peakPrice + (startPrice - peakPrice) * 1.382;
          
          results.push({
            type: 'Cushion',
            startTime: klines[activeBlow.startIdx].time,
            endTime: klines[i].time,
            startPrice,
            peakPrice,
            endPrice,
            happyBL,
            targetPrice,
            actualPriceAt30_70: endPrice,
            accuracy: Math.min(endPrice, targetPrice) / Math.max(endPrice, targetPrice) * 100
          });
          activeBlow = null;
        }
      }
    }
  }

  console.log("\n--- HappyBL Backtest Results (Emotional Gap Recovery) ---");
  results.forEach((r, idx) => {
    console.log(`${idx + 1}. [${r.type} Blow]`);
    console.log(`   Duration: ${new Date(r.startTime).toLocaleDateString()} -> ${new Date(r.endTime).toLocaleDateString()}`);
    console.log(`   Emotional Gap (HappyBL): ${r.happyBL.toFixed(2)}%`);
    console.log(`   Peak Price: $${r.peakPrice.toFixed(2)}`);
    console.log(`   Predicted Normalization Price: $${r.targetPrice.toFixed(2)}`);
    console.log(`   Actual Price at CC 70/30: $${r.actualPriceAt30_70.toFixed(2)}`);
    console.log(`   Prediction Accuracy: ${r.accuracy.toFixed(1)}%`);
    console.log("--------------------------------------------------");
  });

  const avgAccuracy = results.reduce((a, b) => a + b.accuracy, 0) / results.length;
  console.log(`\nOverall Model Accuracy: ${avgAccuracy.toFixed(2)}%`);
  console.log(`Total Blow Events Analyzed: ${results.length}`);
}

backtestHappyBL();
