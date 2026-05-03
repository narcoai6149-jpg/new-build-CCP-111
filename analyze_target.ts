
import axios from 'axios';

async function analyzeTargetProbability() {
    const symbol = 'BTCUSDT';
    const interval = '1h';
    const limit = 500; // ~20 days of hourly data
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
    
    const response = await axios.get(url);
    const klines = response.data;
    const currentPrice = parseFloat(klines[klines.length - 1][4]);
    const targetPrice = 76149;
    const priceGap = (targetPrice - currentPrice) / currentPrice; // ~2.7%

    console.log(`Current Price: $${currentPrice}`);
    console.log(`Target Price: $${targetPrice}`);
    console.log(`Price Gap: ${(priceGap * 100).toFixed(2)}%`);

    // Analyze historical 2.7% moves within 3 days (72 hours)
    let successCount = 0;
    let totalWindows = 0;
    const windowSize = 72; 

    for (let i = 0; i < klines.length - windowSize; i++) {
        totalWindows++;
        const startPrice = parseFloat(klines[i][4]);
        const futurePrices = klines.slice(i + 1, i + 1 + windowSize).map((k: any) => parseFloat(k[2])); // High prices
        const maxFuture = Math.max(...futurePrices);
        
        if ((maxFuture - startPrice) / startPrice >= priceGap) {
            successCount++;
        }
    }

    console.log(`\nHistorical Probability of +${(priceGap * 100).toFixed(2)}% move within 3 days: ${((successCount / totalWindows) * 100).toFixed(2)}%`);
}

analyzeTargetProbability();
