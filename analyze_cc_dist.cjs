

const axios = require('axios');

async function fetchKlines(symbol, interval, limit) {
  const endpoints = [
    'https://api1.binance.com/api/v3/klines',
    'https://api2.binance.com/api/v3/klines',
    'https://api3.binance.com/api/v3/klines'
  ];
  
  for (const url of endpoints) {
    try {
      const response = await axios.get(url, { params: { symbol, interval, limit } });
      return response.data.map(d => parseFloat(d[4])); // Close prices
    } catch (e) {
      console.log(`Failed ${url}: ${e.message}`);
    }
  }
  throw new Error('All endpoints failed');
}

function calculateCC(prices) {
  const windowSize = 50;
  const results = [];
  for (let i = windowSize; i < prices.length; i++) {
    const current = prices[i];
    const refWindow = prices.slice(i - windowSize, i);
    const min = Math.min(...refWindow);
    const max = Math.max(...refWindow);
    const range = max - min;
    if (range === 0) {
      results.push(50);
    } else {
      let cc = ((current - min) / range) * 100;
      cc = Math.max(0, Math.min(100, cc));
      results.push(cc);
    }
  }
  return results;
}

async function run() {
  try {
    const prices = await fetchKlines('BTCUSDT', '1d', 1000);
    const ccs = calculateCC(prices);
    
    const buckets = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const counts = buckets.map(() => 0);
    
    ccs.forEach(cc => {
      // Find the closest bucket
      let bestIdx = 0;
      let minDiff = Infinity;
      buckets.forEach((b, idx) => {
        const diff = Math.abs(cc - b);
        if (diff < minDiff) {
          minDiff = diff;
          bestIdx = idx;
        }
      });
      counts[bestIdx]++;
    });
    
    console.log('--- 1D CC Distribution (Last ~2 Years) ---');
    console.log('| CC Bucket | Count | Percentage |');
    console.log('|-----------|-------|------------|');
    buckets.forEach((b, i) => {
      const pct = ((counts[i] / ccs.length) * 100).toFixed(2);
      console.log(`| ${b.toString().padStart(9)} | ${counts[i].toString().padStart(5)} | ${pct.padStart(10)}% |`);
    });
    
  } catch (e) {
    console.error(e.message);
  }
}

run();
