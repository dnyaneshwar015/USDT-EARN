import { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import { BarChart3, TrendingUp, Maximize2 } from 'lucide-react';

export function TradingChart() {
  const [selectedPair, setSelectedPair] = useState('BTC/USDT');
  const [timeframe, setTimeframe] = useState<'1H' | '24H' | '7D' | '1M' | '1Y'>('24H');
  const [chartType, setChartType] = useState<'area' | 'volume'>('area');

  // Generate realistic chart data based on timeframe & pair
  const chartData = useMemo(() => {
    const basePrice = selectedPair.startsWith('BTC')
      ? 68400
      : selectedPair.startsWith('ETH')
      ? 3540
      : selectedPair.startsWith('BNB')
      ? 595
      : 178;

    const points = timeframe === '1H' ? 12 : timeframe === '24H' ? 24 : timeframe === '7D' ? 28 : 30;
    const data = [];
    let currentPrice = basePrice * 0.96;

    for (let i = 0; i < points; i++) {
      const volatility = basePrice * 0.008;
      const change = (Math.sin(i * 0.5) + (Math.random() - 0.48)) * volatility;
      currentPrice += change;
      const high = currentPrice + Math.random() * volatility * 0.5;
      const low = currentPrice - Math.random() * volatility * 0.5;
      const volume = Math.floor(Math.random() * 500 + 100);

      let label = '';
      if (timeframe === '1H') label = `${i * 5}m`;
      else if (timeframe === '24H') label = `${i}:00`;
      else if (timeframe === '7D') label = `Day ${Math.floor(i / 4) + 1}`;
      else label = `Aug ${i + 1}`;

      data.push({
        time: label,
        price: Math.round(currentPrice * 100) / 100,
        high: Math.round(high * 100) / 100,
        low: Math.round(low * 100) / 100,
        volume,
        ma: Math.round((currentPrice * 0.98 + (i * 2)) * 100) / 100,
      });
    }
    return data;
  }, [selectedPair, timeframe]);

  const currentPrice = chartData[chartData.length - 1]?.price || 0;
  const startPrice = chartData[0]?.price || 0;
  const priceChange = currentPrice - startPrice;
  const percentChange = startPrice > 0 ? (priceChange / startPrice) * 100 : 0;
  const isPositive = priceChange >= 0;

  return (
    <div className="bg-[#161A1E] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-xl space-y-4">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="flex bg-[#0B0E11] p-1 rounded-lg border border-gray-800 text-xs">
            {['BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT'].map((pair) => (
              <button
                key={pair}
                onClick={() => setSelectedPair(pair)}
                className={`px-3 py-1 rounded font-mono font-bold transition-all ${selectedPair === pair ? 'bg-[#F0B90B] text-[#0B0E11] shadow' : 'text-gray-400 hover:text-white'}`}
              >
                {pair}
              </button>
            ))}
          </div>

          <div>
            <span className="text-xl font-bold font-mono text-white">
              ${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className={`ml-2 text-xs font-bold font-mono ${isPositive ? 'text-[#00C076]' : 'text-[#CF304A]'}`}>
              {isPositive ? '+' : ''}{percentChange.toFixed(2)}% ({isPositive ? '+' : ''}${priceChange.toFixed(2)})
            </span>
          </div>
        </div>

        {/* Timeframe & Mode Selectors */}
        <div className="flex items-center space-x-2">
          <div className="flex bg-[#0B0E11] p-1 rounded-lg border border-gray-800 text-xs">
            {(['1H', '24H', '7D', '1M', '1Y'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded font-mono text-[11px] transition-colors ${timeframe === tf ? 'bg-gray-800 text-white font-bold' : 'text-gray-500 hover:text-white'}`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex bg-[#0B0E11] p-1 rounded-lg border border-gray-800 text-xs">
            <button
              onClick={() => setChartType('area')}
              className={`p-1.5 rounded ${chartType === 'area' ? 'bg-[#1E2329] text-[#F0B90B]' : 'text-gray-500 hover:text-white'}`}
              title="Price Area"
            >
              <TrendingUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => setChartType('volume')}
              className={`p-1.5 rounded ${chartType === 'volume' ? 'bg-[#1E2329] text-[#F0B90B]' : 'text-gray-500 hover:text-white'}`}
              title="Volume"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div className="h-64 sm:h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'area' ? (
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="cryptoGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F0B90B" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#F0B90B" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2B313A" vertical={false} />
              <XAxis dataKey="time" stroke="#6B7280" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} />
              <YAxis
                domain={['auto', 'auto']}
                stroke="#6B7280"
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={false}
                orientation="right"
                tickFormatter={(v) => `$${v > 1000 ? (v / 1000).toFixed(1) + 'k' : v}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1E2329',
                  borderColor: '#374151',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#FFFFFF',
                  fontFamily: 'monospace',
                }}
                formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Price (USDT)']}
              />
              <Area type="monotone" dataKey="price" stroke="#F0B90B" strokeWidth={2} fillOpacity={1} fill="url(#cryptoGradient)" />
            </AreaChart>
          ) : (
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2B313A" vertical={false} />
              <XAxis dataKey="time" stroke="#6B7280" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} />
              <YAxis stroke="#6B7280" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} orientation="right" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1E2329',
                  borderColor: '#374151',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#FFFFFF',
                }}
              />
              <Bar dataKey="volume" fill="#00C076" radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono pt-2 border-t border-gray-800">
        <span>Order Matching: Real-Time Algorithmic Execution</span>
        <span className="flex items-center text-gray-400">
          <Maximize2 className="w-3 h-3 mr-1 text-[#F0B90B]" /> High Liquidity Order Flow
        </span>
      </div>
    </div>
  );
}
