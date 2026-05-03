
import axios from 'axios';

async function analyzeInertiaLimit() {
    const symbol = 'BTCUSDT';
    const interval = '1d';
    const limit = 1000; // ~3 years
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    
    const response = await axios.get(url);
    const klines = response.data;
    const prices = klines.map((k: any) => parseFloat(k[4]));
    
    let maxDrawdowns: number[] = [];
    let currentHigh = prices[0];
    let currentDrawdown = 0;
    let inDowncycle = false;

    for (let i = 1; i < prices.length; i++) {
        if (prices[i] > currentHigh) {
            if (inDowncycle && currentDrawdown > 0.05) {
                maxDrawdowns.push(currentDrawdown);
            }
            currentHigh = prices[i];
            currentDrawdown = 0;
            inDowncycle = false;
        } else {
            const dd = (currentHigh - prices[i]) / currentHigh;
            if (dd > currentDrawdown) {
                currentDrawdown = dd;
            }
            if (dd > 0.05) inDowncycle = true;
        }
    }

    maxDrawdowns.sort((a, b) => b - a);
    
    console.log("Top 10 Major Downward Cycles (Inertia %):");
    maxDrawdowns.slice(0, 10).forEach((dd, i) => {
        console.log(`${i+1}. ${(dd * 100).toFixed(2)}%`);
    });

    const avgMajor = maxDrawdowns.filter(dd => dd > 0.15).reduce((a, b) => a + b, 0) / maxDrawdowns.filter(dd => dd > 0.15).length;
    console.log(`\nAverage Major Correction (>15%): ${(avgMajor * 100).toFixed(2)}%`);
    
    // Find the "Inertia Limit" for healthy bull markets
    const bullCorrections = maxDrawdowns.filter(dd => dd > 0.1 && dd < 0.4);
    const avgBullInertia = bullCorrections.reduce((a, b) => a + b, 0) / bullCorrections.length;
    console.log(`Typical Bull Market Inertia (10-40% range): ${(avgBullInertia * 100).toFixed(2)}%`);
}

analyzeInertiaLimit();
