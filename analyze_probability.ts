
import axios from 'axios';

async function analyzeDrawdownProbability() {
    const symbol = 'BTCUSDT';
    const interval = '1d';
    const limit = 1000; // ~3 years
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    
    const response = await axios.get(url);
    const klines = response.data;
    const prices = klines.map((k: any) => parseFloat(k[4]));
    
    let highCCCount = 0;
    let drawdownCount = 0;
    const targetDrawdown = 0.0825; // ~8.25% to reach 68000 from 74141
    const windowDays = 30;

    for (let i = 50; i < prices.length - windowDays; i++) {
        const subPrices = prices.slice(i - 50, i + 1);
        const min = Math.min(...subPrices);
        const max = Math.max(...subPrices);
        const currentPrice = prices[i];
        const cc = ((currentPrice - min) / (max - min)) * 100;

        if (cc > 90) {
            highCCCount++;
            // Check if price hits targetDrawdown within next 30 days
            const futurePrices = prices.slice(i + 1, i + 1 + windowDays);
            const minFuture = Math.min(...futurePrices);
            const maxDrawdown = (currentPrice - minFuture) / currentPrice;
            
            if (maxDrawdown >= targetDrawdown) {
                drawdownCount++;
            }
        }
    }

    console.log(`Total High CC (>90) instances: ${highCCCount}`);
    console.log(`Instances reaching -8.25% drawdown within 30 days: ${drawdownCount}`);
    console.log(`Probability: ${((drawdownCount / highCCCount) * 100).toFixed(2)}%`);
}

analyzeDrawdownProbability();
