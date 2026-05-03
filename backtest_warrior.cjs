
const axios = require('axios');

async function fetchAllKlines(symbol, interval, totalLimit = 1000) {
  const endpoints = [
    'https://api1.binance.com/api/v3/klines',
    'https://api2.binance.com/api/v3/klines',
    'https://api3.binance.com/api/v3/klines'
  ];
  
  let allKlines = [];
  let endTime = Date.now();
  
  while (allKlines.length < totalLimit) {
    const limit = Math.min(1000, totalLimit - allKlines.length);
    let batch = null;
    
    for (const url of endpoints) {
      try {
        const response = await axios.get(url, { params: { symbol, interval, limit, endTime } });
        batch = response.data.map(d => ({
          time: d[0],
          open: parseFloat(d[1]),
          high: parseFloat(d[2]),
          low: parseFloat(d[3]),
          close: parseFloat(d[4]),
          volume: parseFloat(d[5])
        }));
        break;
      } catch (e) {}
    }
    
    if (!batch || batch.length === 0) break;
    allKlines = [...batch, ...allKlines];
    endTime = batch[0].time - 1;
    await new Promise(r => setTimeout(r, 100));
  }
  return allKlines.sort((a, b) => a.time - b.time);
}

function calculateCC(prices, windowSize = 50) {
  const ccs = new Array(prices.length).fill(null);
  for (let i = windowSize - 1; i < prices.length; i++) {
    const window = prices.slice(i - windowSize + 1, i + 1);
    const current = window[window.length - 1];
    const min = Math.min(...window);
    const max = Math.max(...window);
    const range = max - min;
    if (range === 0) {
      ccs[i] = 50;
    } else {
      let cc = ((current - min) / range) * 100;
      ccs[i] = cc;
    }
  }
  return ccs;
}

const STRATEGIES = [
  {
    name: '狩獵者-未來 (Hunter-Future)',
    buy: { lTf: '1d', lVal: 40, sTf: '30m', sVal: 5 },
    sell: { lTf: '1h', lVal: 60, sTf: '15m', sVal: 85 }
  },
  {
    name: '狩獵者-極限 (Hunter-Extreme)',
    buy: { lTf: '1h', lVal: 30, sTf: '15m', sVal: 5 },
    sell: { lTf: '1h', lVal: 60, sTf: '15m', sVal: 85 }
  },
  {
    name: '狩獵者-獵光 (Hunter-Chaser)',
    buy: { lTf: '1h', lVal: 20, sTf: '15m', sVal: 5 },
    sell: { lTf: '1h', lVal: 60, sTf: '15m', sVal: 85 }
  }
];

async function runBacktest() {
  const symbol = 'BTCUSDT';
  const days = 730;
  
  try {
    const k1d = await fetchAllKlines(symbol, '1d', days + 100);
    const k1h = await fetchAllKlines(symbol, '1h', days * 24 + 100);
    const k30m = await fetchAllKlines(symbol, '30m', days * 48 + 100);
    const k15m = await fetchAllKlines(symbol, '15m', days * 96 + 100);

    const ccMap = {
      '1d': new Map(k1d.map((k, i) => [k.time, calculateCC(k1d.map(x => x.close))[i]])),
      '1h': new Map(k1h.map((k, i) => [k.time, calculateCC(k1h.map(x => x.close))[i]])),
      '30m': new Map(k30m.map((k, i) => [k.time, calculateCC(k30m.map(x => x.close))[i]])),
      '15m': new Map(k15m.map((k, i) => [k.time, calculateCC(k15m.map(x => x.close))[i]]))
    };

    console.log(`\n--- Backtest Analysis (Last 2 Years) ---\n`);

    STRATEGIES.forEach(strat => {
        let balance = 10000;
        let position = 0;
        let entryPrice = 0;
        let entryTime = 0;
        let trades = [];

        for (let i = 0; i < k15m.length; i++) {
            const k = k15m[i];
            const time = k.time;
            
            const getCCAt = (tf, t) => {
                let roundedTime = t;
                if (tf === '1d') roundedTime = new Date(t).setUTCHours(0,0,0,0);
                else if (tf === '1h') roundedTime = Math.floor(t / 3600000) * 3600000;
                else if (tf === '30m') roundedTime = Math.floor(t / 1800000) * 1800000;
                return ccMap[tf].get(roundedTime);
            };

            if (position === 0) {
                const lCC = getCCAt(strat.buy.lTf, time);
                const sCC = getCCAt(strat.buy.sTf, time);
                if (lCC !== undefined && lCC !== null && lCC < strat.buy.lVal && sCC !== undefined && sCC !== null && sCC < strat.buy.sVal) {
                    entryPrice = k.close;
                    entryTime = time;
                    position = balance / entryPrice;
                    balance = 0;
                }
            } else {
                const lCC = getCCAt(strat.sell.lTf, time);
                const sCC = getCCAt(strat.sell.sTf, time);
                if (lCC !== undefined && lCC !== null && lCC > strat.sell.lVal && sCC !== undefined && sCC !== null && sCC > strat.sell.sVal) {
                    const exitPrice = k.close;
                    balance = position * exitPrice;
                    trades.push({
                        entryTime,
                        exitTime: time,
                        pnl: (exitPrice - entryPrice) / entryPrice,
                        duration: time - entryTime
                    });
                    position = 0;
                }
            }
        }

        if (position > 0) balance = position * k15m[k15m.length - 1].close;

        // Metrics
        const wins = trades.filter(t => t.pnl > 0).length;
        const losses = trades.length - wins;
        const avgDuration = trades.reduce((a, b) => a + b.duration, 0) / (trades.length || 1);
        const profitRate = wins > 0 ? trades.filter(t => t.pnl > 0).reduce((a, b) => a + b.pnl, 0) / wins : 0;
        const lossRate = losses > 0 ? trades.filter(t => t.pnl < 0).reduce((a, b) => a + b.pnl, 0) / losses : 0;
        const weekly = trades.length / (days / 7);

        console.log(`[ ${strat.name} ]`);
        console.log(`最終獲利: $${balance.toLocaleString(undefined, {maximumFractionDigits:2})}`);
        console.log(`每週出擊/沽出: ${weekly.toFixed(2)} 次`);
        console.log(`勝率: ${((wins/(trades.length||1))*100).toFixed(2)}% | 盈虧比: ${Math.abs(profitRate/lossRate).toFixed(2)}`);
        console.log(`平均持倉時間: ${(avgDuration / 3600000).toFixed(1)}小時`);
        console.log(`成功獲利回報率: ${(profitRate*100).toFixed(2)}% | 失敗損失率: ${(lossRate*100).toFixed(2)}%`);
        console.log(`-----------------------------------`);
    });
    
    console.log(`註: 本金起始 $10,000，兩年前開始回測。`);
  } catch (e) {
    console.error(e);
  }
}

runBacktest();
