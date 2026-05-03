
const axios = require('axios');

async function fetchKlines(symbol, interval, limit) {
  const endpoints = [
    'https://api1.binance.com/api/v3/klines',
    'https://api2.binance.com/api/v3/klines',
    'https://api3.binance.com/api/v3/klines'
  ];
  
  let allData = [];
  let lastEndTime = Date.now();
  const maxLimit = 1000;
  
  while (allData.length < limit) {
    const currentLimit = Math.min(maxLimit, limit - allData.length);
    let success = false;
    
    for (const url of endpoints) {
      try {
        const response = await axios.get(url, { 
          params: { 
            symbol, 
            interval, 
            limit: currentLimit,
            endTime: lastEndTime 
          } 
        });
        
        const fetched = response.data.map(d => ({
          time: d[0],
          close: parseFloat(d[4])
        }));
        
        if (fetched.length === 0) break;
        
        // Append to the beginning since we are fetching backwards
        allData = fetched.concat(allData);
        lastEndTime = fetched[0].time - 1;
        success = true;
        break;
      } catch (e) {
        continue;
      }
    }
    
    if (!success) break;
    // Add a small delay to avoid rate limit
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  return allData;
}

function calculateCC(prices) {
  const windowSize = 50;
  const results = [];
  if (prices.length <= windowSize) return [];
  
  for (let i = windowSize; i < prices.length; i++) {
    const current = prices[i].close;
    const refWindow = prices.slice(i - windowSize, i).map(p => p.close);
    const min = Math.min(...refWindow);
    const max = Math.max(...refWindow);
    const range = max - min;
    
    let cc = 50;
    if (range !== 0) {
      cc = ((current - min) / range) * 100;
      cc = Math.max(0, Math.min(100, cc));
    }
    results.push({ time: prices[i].time, cc });
  }
  return results;
}

function getZone(cc) {
  if (cc <= 20) return 1; // 0-20
  if (cc <= 40) return 2; // 21-40
  if (cc <= 60) return 3; // 41-60
  if (cc <= 80) return 4; // 61-80
  return 5; // 81-100
}

const zoneNames = {
  1: '0-20',
  2: '21-40',
  3: '41-60',
  4: '61-80',
  5: '81-100'
};

async function analyzeInterval(interval, limit) {
  const data = await fetchKlines('BTCUSDT', interval, limit);
  const ccs = calculateCC(data);
  
  if (ccs.length === 0) return { interval, stats: {}, total: 0 };

  const stats = {
    1: { count: 0, rebounds: 0, doubleRebounds: 0, entries: 0 },
    2: { count: 0, rebounds: 0, doubleRebounds: 0, entries: 0 },
    3: { count: 0, rebounds: 0, doubleRebounds: 0, entries: 0 },
    4: { count: 0, rebounds: 0, doubleRebounds: 0, entries: 0 },
    5: { count: 0, rebounds: 0, doubleRebounds: 0, entries: 0 }
  };

  let currentZone = getZone(ccs[0].cc);
  let entryZone = null;
  let fromZone = null;

  ccs.forEach((item) => {
    const zone = getZone(item.cc);
    stats[zone].count++;

    if (zone !== currentZone) {
      const lastFromZone = currentZone;
      const newZone = zone;

      if (entryZone !== null && fromZone !== null) {
          // Rebound 1 zone (back to where we came from)
          if (newZone === fromZone) {
              stats[entryZone].rebounds++;
          }
          // Double Rebound (goes back and past the previous zone)
          // Entered B from A. Leave B to C.
          // Direction: entry - from (e.g., 2 - 3 = -1)
          // Rebound Direction: new - entry (e.g., 4 - 2 = +2)
          const enterDir = entryZone - fromZone;
          const exitDir = newZone - entryZone;
          if (Math.sign(enterDir) !== Math.sign(exitDir) && exitDir !== 0) {
            if (Math.abs(newZone - entryZone) >= 2) {
              stats[entryZone].doubleRebounds++;
            }
          }
      }

      fromZone = lastFromZone;
      entryZone = newZone;
      stats[newZone].entries++;
      currentZone = newZone;
    }
  });

  return { interval, stats, total: ccs.length };
}

function printStats(result) {
  if (result.total === 0) {
    console.log(`\n=== 幣安 BTCUSDT ${result.interval.toUpperCase()} 無數據 ===`);
    return;
  }
  console.log(`\n=== 幣安 BTCUSDT ${result.interval.toUpperCase()} 情緒分佈分析 ===`);
  console.log(`樣本總數: ${result.total}`);
  console.log(`---------------------------------------------------------------------------------------------------`);
  console.log(`| 區域 (CC) | 出現比例 | 進入次數 | 反彈(1區) | 反彈率(1) | 反彈(2區) | 反彈率(2) |`);
  console.log(`|-----------|----------|----------|-----------|-----------|-----------|-----------|`);

  for (let i = 1; i <= 5; i++) {
    const s = result.stats[i];
    const ratio = ((s.count / result.total) * 100).toFixed(2);
    const reboundRate = s.entries > 0 ? ((s.rebounds / s.entries) * 100).toFixed(2) : '0.00';
    const doubleReboundRate = s.entries > 0 ? ((s.doubleRebounds / s.entries) * 100).toFixed(2) : '0.00';
    
    console.log(`| ${zoneNames[i].padEnd(9)} | ${ratio.padStart(7)}% | ${s.entries.toString().padStart(8)} | ${s.rebounds.toString().padStart(9)} | ${reboundRate.padStart(8)}% | ${s.doubleRebounds.toString().padStart(9)} | ${doubleReboundRate.padStart(8)}% |`);
  }
}

async function run() {
  try {
    console.log("正在從幣安抓取數據並分析，請稍候...");
    
    // 定義各時區大約一年的 K 線數量
    const daily = await analyzeInterval('1d', 450);      // 1年約 365
    const fourHour = await analyzeInterval('4h', 2300);  // 1年約 2190
    const hourly = await analyzeInterval('1h', 9000);    // 1年約 8760
    const thirtyMin = await analyzeInterval('30m', 18000); // 1年約 17520
    const fifteenMin = await analyzeInterval('15m', 36000); // 1年約 35040
    const fiveMin = await analyzeInterval('5m', 50000);   // 5M 數據量極大，先取 5萬根 (約半年+) 以平衡速度與準確度

    printStats(daily);
    printStats(fourHour);
    printStats(hourly);
    printStats(thirtyMin);
    printStats(fifteenMin);
    printStats(fiveMin);

    console.log(`\n註解：`);
    console.log(`1. 反彈率(1)：進入該區域後，下一次離開該區域時是回到進入前的那個區域的機率 (1區回調)。`);
    console.log(`2. 反彈率(2)：進入該區域後，下一次離開該區域時不僅回到進入前區域，更穿透 2 個區域的機率 (強勢回調)。`);
    console.log(`3. 數據涵蓋：1D/4H/1H/30M/15M 均涵蓋約 1 年，5M 取最近約 50,000 根樣本。`);

  } catch (e) {
    console.error('Error:', e.message);
  }
}

run();
