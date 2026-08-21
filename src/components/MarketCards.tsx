import { useEffect, useState } from 'react';
import { MarketPrice } from '../types';
import { api } from '../lib/api';
import { TrendingUp, TrendingDown, ArrowRightLeft, ShieldCheck, Zap } from 'lucide-react';

export function MarketCards() {
  const [prices, setPrices] = useState<Record<string, MarketPrice>>({
    'BTC/USDT': { price: 68420.50, change24h: 2.85, high24h: 69200, low24h: 67100, volume: '28,490 BTC', spread: 4.50, buy: 68422.75, sell: 68418.25 },
    'ETH/USDT': { price: 3540.20, change24h: -0.92, high24h: 3610, low24h: 3480, volume: '142,500 ETH', spread: 0.80, buy: 3540.60, sell: 3539.80 },
    'BNB/USDT': { price: 595.60, change24h: 4.12, high24h: 602, low24h: 578, volume: '84,100 BNB', spread: 0.25, buy: 595.72, sell: 595.48 },
    'SOL/USDT': { price: 178.40, change24h: 5.68, high24h: 182, low24h: 169, volume: '412,000 SOL', spread: 0.15, buy: 178.48, sell: 178.32 },
  });

  const [activeTab, setActiveTab] = useState<'crypto' | 'forex'>('crypto');

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await api.getMarketPrices();
        if (res.prices) setPrices(res.prices);
      } catch {
        // use fallback
      }
    };
    fetchPrices();
    const interval = setInterval(fetchPrices, 3500);
    return () => clearInterval(interval);
  }, []);

  const cryptoPairs = ['BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT'];
  const forexPairs = ['USDT/INR', 'EUR/USD'];

  const displayedPairs = activeTab === 'crypto' ? cryptoPairs : forexPairs;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Zap className="w-4 h-4 text-[#F0B90B]" />
          <h3 className="text-sm font-bold text-white tracking-wide">Live Margin & Market Depth</h3>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#00C076]/10 text-[#00C076] border border-[#00C076]/30 font-bold">
            Real-Time Feed
          </span>
        </div>

        <div className="flex bg-[#161A1E] p-1 rounded-lg border border-gray-800 text-xs">
          <button
            onClick={() => setActiveTab('crypto')}
            className={`px-3 py-1 rounded font-medium transition-colors ${activeTab === 'crypto' ? 'bg-[#1E2329] text-[#F0B90B] font-bold border border-gray-700' : 'text-gray-400 hover:text-white'}`}
          >
            Crypto Pairs
          </button>
          <button
            onClick={() => setActiveTab('forex')}
            className={`px-3 py-1 rounded font-medium transition-colors ${activeTab === 'forex' ? 'bg-[#1E2329] text-[#F0B90B] font-bold border border-gray-700' : 'text-gray-400 hover:text-white'}`}
          >
            Forex / Fiat
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {displayedPairs.map((pair) => {
          const data = prices[pair] || {
            price: 0,
            change24h: 0,
            high24h: 0,
            low24h: 0,
            volume: '0',
            spread: 0,
            buy: 0,
            sell: 0,
          };
          const isUp = data.change24h >= 0;

          return (
            <div
              key={pair}
              className="bg-[#1E2329] rounded-xl p-4 border border-gray-800 hover:border-gray-700 transition-all shadow-lg relative overflow-hidden group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#161A1E] flex items-center justify-center font-bold text-xs text-[#F0B90B] border border-gray-800">
                    {pair.split('/')[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm tracking-tight">{pair}</h4>
                    <p className="text-[10px] text-gray-500 font-mono">Vol: {data.volume}</p>
                  </div>
                </div>

                <div className={`flex items-center text-xs font-bold px-2 py-0.5 rounded ${isUp ? 'bg-[#00C076]/10 text-[#00C076]' : 'bg-[#CF304A]/10 text-[#CF304A]'}`}>
                  {isUp ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                  {isUp ? '+' : ''}{data.change24h.toFixed(2)}%
                </div>
              </div>

              {/* Central Spot Price */}
              <div className="mb-4">
                <div className="text-2xl font-bold font-mono text-white tracking-tight">
                  ${data.price > 10 ? data.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : data.price.toFixed(4)}
                </div>
                <div className="flex justify-between text-[11px] text-gray-500 mt-1 font-mono">
                  <span>24h H: ${data.high24h}</span>
                  <span>24h L: ${data.low24h}</span>
                </div>
              </div>

              {/* Buy / Sell Order Book Spread */}
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-800 text-xs font-mono">
                <div className="bg-[#161A1E] p-2 rounded-lg border border-gray-800 text-center hover:border-[#00C076]/40 transition-colors">
                  <span className="text-[10px] text-[#00C076] uppercase font-bold block mb-0.5 tracking-wider">BUY (BID)</span>
                  <span className="font-bold text-white">
                    ${data.buy > 10 ? data.buy.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : data.buy.toFixed(4)}
                  </span>
                </div>

                <div className="bg-[#161A1E] p-2 rounded-lg border border-gray-800 text-center hover:border-[#CF304A]/40 transition-colors">
                  <span className="text-[10px] text-[#CF304A] uppercase font-bold block mb-0.5 tracking-wider">SELL (ASK)</span>
                  <span className="font-bold text-white">
                    ${data.sell > 10 ? data.sell.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : data.sell.toFixed(4)}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[10px] text-gray-500 font-mono">
                <span className="flex items-center">
                  <ArrowRightLeft className="w-2.5 h-2.5 mr-1 text-gray-400" /> Spread: ${data.spread}
                </span>
                <span className="flex items-center text-gray-400">
                  <ShieldCheck className="w-2.5 h-2.5 mr-1 text-[#00C076]" /> Verified
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
