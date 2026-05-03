
import { fetchKlines, runMarketDiagnosis, calculateCCP } from './src/services/marketService';

async function checkLayers() {
    const k1d = await fetchKlines('BTCUSDT', '1d', 500);
    const k4h = await fetchKlines('BTCUSDT', '4h', 500);
    const k1h = await fetchKlines('BTCUSDT', '1h', 500);
    const k30m = await fetchKlines('BTCUSDT', '30m', 500);
    const k12h = await fetchKlines('BTCUSDT', '12h', 500);

    const stats = {
        '1d': calculateCCP(k1d),
        '4h': calculateCCP(k4h),
        '1h': calculateCCP(k1h),
        '30m': calculateCCP(k30m),
        '12h': calculateCCP(k12h)
    };

    const history = {
      '1d': k1d,
      '4h': k4h,
      '1h': k1h,
      '30m': k30m,
      '12h': k12h
    };
    const diagnosis = await runMarketDiagnosis(history, stats);
    console.log(JSON.stringify(diagnosis.downsideLayers, null, 2));
}

checkLayers();
