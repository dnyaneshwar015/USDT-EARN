import { useEffect, useState } from 'react';
import { MarketPrice } from '../types';
import { api } from '../lib/api';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';

export function TickerBar() {
  const [prices, setPrices] = useState<Record<string, MarketPrice>>({
    'BTC/USDT': { price: 68420.50, change24h: 2.85, high24h: 69200, low24h: 67100, volume: '28.4K', spread: 4.50, buy: 68422.75, sell: 68418.25 },
    'ETH/USDT': { price: 3540.20, change24h: -0.92, high24h: 3610, low24h: 3480, volume: '142.5K', spread: 0.80, buy: 3540.60, sell: 3539.80 },
    'BNB/USDT': { price: 595.60, change24h: 4.12, high24h: 602, low24h: 578, volume: '84.1K', spread: 0.25, buy: 595.72, sell: 595.48 },
    'SOL/USDT': { price: 178.40, change24h: 5.68, high24h: 182, low24h: 169, volume: '412K', spread: 0.15, buy: 178.48, sell: 178.32 },
    'USDT/INR': { price: 87.45, change24h: 0.18, high24h: 87.9, low24h: 87.1, volume: '$12.4M', spread: 0.05, buy: 87.48, sell: 87.42 },
    'EUR/USD': { price: 1.0875, change24h: 0.35, high24h: 1.091, low24h: 1.084, volume: '$45.2M', spread: 0.0002, buy: 1.0876, sell: 1.0874 },
  });

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await api.getMarketPrices();
        if (res.prices) setPrices(res.prices);
      } catch {
        // use existing
      }
    };
    fetchPrices();
    const interval = setInterval(fetchPrices, 4000);
    return () => clearInterval(interval);
  }, []);

  const items = Object.entries(prices);

  return (
    <div id="market-ticker-ribbon" className="w-full bg-[#161A1E] border-b border-gray-800 h-10 flex items-center px-4 overflow-hidden relative select-none z-30">
      <div className="flex items-center space-x-2 absolute left-0 top-0 bottom-0 z-10 bg-[#161A1E] px-4 border-r border-gray-800/60 text-[#F0B90B] font-medium">
        <Activity className="w-3.5 h-3.5 text-[#00C076] animate-pulse" />
        <span className="hidden sm:inline font-mono uppercase tracking-wider text-[10px] text-gray-400 font-bold">MARKET TICKER:</span>
      </div>

      <div className="flex animate-marquee space-x-8 pl-36 sm:pl-44 whitespace-nowrap overflow-x-auto no-scrollbar items-center">
        {(items.concat(items) as [string, MarketPrice][]).map(([pair, data], idx) => {
          const isUp = data.change24h >= 0;
          return (
            <div key={`${pair}-${idx}`} className="inline-flex items-center space-x-1.5 text-gray-300 font-mono text-[11px] hover:text-white transition-colors">
              <span className="font-bold text-white">{pair}</span>
              <span className={isUp ? 'text-[#00C076] font-semibold' : 'text-[#CF304A] font-semibold'}>
                {data.price > 10 ? data.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : data.price.toFixed(4)} ({isUp ? '+' : ''}{data.change24h.toFixed(2)}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
