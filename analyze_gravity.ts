async function fetchKlines(symbol: string, interval: string, limit: number) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url);
  const data: any = await res.json();
  return data.map((d: any) => ({
    time: d[0],
    open: parseFloat(d[1]),
    high: parseFloat(d[2]),
    low: parseFloat(d[3]),
    close: parseFloat(d[4]),
    volume: parseFloat(d[5])
  }));
}

function calculateCCP(klines: any[]) {
  const prices = klines.map(k => k.close);
  const currentPrice = prices[prices.length - 1];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const cc = ((currentPrice - min) / (max - min)) * 100;
  return cc;
}

// Estimate CC if price moves to target
function estimateCC(klines: any[], targetPrice: number) {
  const prices = klines.map(k => k.close);
  // Replace last price with target for estimation
  const simulatedPrices = [...prices.slice(0, -1), targetPrice];
  const min = Math.min(...simulatedPrices);
  const max = Math.max(...simulatedPrices);
  return ((targetPrice - min) / (max - min)) * 100;
}

async function analyze() {
  console.log("Fetching Monthly (1M) data for technical levels...");
  const monthly = await fetchKlines('BTCUSDT', '1M', 24);
  const lastMonth = monthly[monthly.length - 1];
  const prevMonth = monthly[monthly.length - 2];
  
  // Traditional Monthly Pivot Points / Volatility Projections
  // Using Monthly ATR/Volatility for 1W, 2W, 1M, 3M projections
  const monthlyRange = monthly.map(m => m.high - m.low);
  const avgMonthlyRange = monthlyRange.reduce((a, b) => a + b, 0) / monthlyRange.length;
  
  const currentPrice = lastMonth.close;
  
  // Projections (Simplified Volatility Model)
  // 1W ~ 1/4 of monthly range, 2W ~ 1/2, 1M ~ 1, 3M ~ 1.7 (sqrt(3))
  const targets = [
    { label: '1 Week', factor: 0.25 },
    { label: '2 Weeks', factor: 0.5 },
    { label: '1 Month', factor: 1.0 },
    { label: '3 Months', factor: 1.73 }
  ];

  const timeframes = [
    { label: '4H', value: '4h' },
    { label: '12H', value: '12h' },
    { label: '24H', value: '1d' }
  ];

  const tfData: any = {};
  for (const tf of timeframes) {
    tfData[tf.value] = await fetchKlines('BTCUSDT', tf.value, 100);
  }

  console.log(`Current Price: $${currentPrice.toFixed(2)}`);
  console.log("\n--- Gravity Target Analysis (Traditional Monthly Projection) ---");

  for (const t of targets) {
    const vol = avgMonthlyRange * t.factor;
    const up1 = currentPrice + vol * 0.5;
    const up2 = currentPrice + vol * 1.0;
    const up3 = currentPrice + vol * 1.5;
    const dn1 = currentPrice - vol * 0.5;
    const dn2 = currentPrice - vol * 1.0;
    const dn3 = currentPrice - vol * 1.5;

    console.log(`\nTarget Period: ${t.label}`);
    const levels = [
      { name: 'Upper Tier 3', price: up3 },
      { name: 'Upper Tier 2', price: up2 },
      { name: 'Upper Tier 1', price: up1 },
      { name: 'Lower Tier 1', price: dn1 },
      { name: 'Lower Tier 2', price: dn2 },
      { name: 'Lower Tier 3', price: dn3 }
    ];

    for (const level of levels) {
      process.stdout.write(`${level.name.padEnd(12)}: $${level.price.toFixed(2).padEnd(10)} | `);
      for (const tf of timeframes) {
        const estCC = estimateCC(tfData[tf.value], level.price);
        process.stdout.write(`${tf.label} CC: ${estCC.toFixed(1).padStart(5)}  `);
      }
      console.log();
    }
  }
}

analyze();
