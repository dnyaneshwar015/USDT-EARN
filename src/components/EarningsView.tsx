import { useState } from 'react';
import { SafeUser, DashboardStats } from '../types';
import {
  TrendingUp,
  Percent,
  Layers,
  Sparkles,
  Calculator,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

interface Props {
  user: SafeUser;
  stats: DashboardStats | null;
  onNavigateToDeposit: () => void;
  onNavigateToMining: () => void;
}

export function EarningsView({ user, stats, onNavigateToDeposit, onNavigateToMining }: Props) {
  const [calcPrincipal, setCalcPrincipal] = useState<string>(user.principalBalance > 0 ? user.principalBalance.toString() : '1000');
  const [calcDays, setCalcDays] = useState<number>(30);

  const dailyRate = stats?.dailyEarningRate || 1.5;
  const principal = user.principalBalance || 0;
  const estimatedDaily = Math.round((principal * (dailyRate / 100)) * 100) / 100;
  const estimatedMonthly = Math.round((estimatedDaily * 30) * 100) / 100;

  // Calculation simulation
  const inputPrincipalNum = parseFloat(calcPrincipal) || 0;
  const projectedDaily = (inputPrincipalNum * (dailyRate / 100));
  const projectedTotal = projectedDaily * calcDays;
  const projectedEndingBalance = inputPrincipalNum + projectedTotal;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 text-[#F0B90B] text-xs font-semibold mb-2 font-mono">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>ALGORITHMIC YIELD & EARNINGS ENGINE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Earnings Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1 max-w-xl">
              Transparent, server-calculated daily yield metrics. View your staked principal, daily yield rates, and harvest projections.
            </p>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={onNavigateToMining}
              className="px-4 py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl text-xs font-mono uppercase tracking-wide transition-all shadow flex items-center space-x-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>3D Mining Rig</span>
            </button>
            <button
              onClick={onNavigateToDeposit}
              className="px-4 py-2.5 bg-[#1E2329] hover:bg-gray-800 text-white font-bold rounded-xl text-xs font-mono uppercase tracking-wide transition-all border border-gray-700 flex items-center space-x-1.5"
            >
              <span>Add Principal</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Staked Principal</span>
            <Layers className="w-4 h-4 text-[#00C076]" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            ${principal.toFixed(2)}
          </div>
          <span className="text-[10px] text-gray-500 mt-1 block">Active BEP-20 Capital</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Daily Yield Rate</span>
            <Percent className="w-4 h-4 text-[#F0B90B]" />
          </div>
          <div className="text-2xl font-bold text-[#F0B90B] tracking-tight">
            {dailyRate.toFixed(2)}%
          </div>
          <span className="text-[10px] text-gray-500 mt-1 block">Platform Configured Rate</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Today's Estimated</span>
            <Sparkles className="w-4 h-4 text-[#00C076]" />
          </div>
          <div className="text-2xl font-bold text-[#00C076] tracking-tight">
            +${estimatedDaily.toFixed(2)}
          </div>
          <span className="text-[10px] text-gray-500 mt-1 block">Est. 24-Hour Cycle Yield</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Available Earnings</span>
            <TrendingUp className="w-4 h-4 text-[#F0B90B]" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            ${user.availableEarnings.toFixed(2)}
          </div>
          <span className="text-[10px] text-gray-500 mt-1 block">Ready for Harvest / Withdraw</span>
        </div>
      </div>

      {/* Yield Projection Calculator */}
      <div className="bg-[#161A1E] rounded-xl p-6 sm:p-8 border border-gray-800 shadow-xl space-y-6">
        <div className="flex items-center space-x-2">
          <Calculator className="w-5 h-5 text-[#F0B90B]" />
          <h3 className="text-lg font-bold text-white font-mono">Yield Projection Calculator</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Input Controls */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono font-medium text-gray-300 mb-1.5">
                Principal Amount (USDT)
              </label>
              <input
                type="number"
                value={calcPrincipal}
                onChange={(e) => setCalcPrincipal(e.target.value)}
                placeholder="1000"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white font-mono focus:outline-none focus:border-[#F0B90B]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono text-gray-300 mb-1.5">
                <span>Projection Timeframe</span>
                <span className="text-[#F0B90B] font-bold">{calcDays} Days</span>
              </div>
              <input
                type="range"
                min="1"
                max="365"
                value={calcDays}
                onChange={(e) => setCalcDays(Number(e.target.value))}
                className="w-full accent-[#F0B90B]"
              />
              <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-1">
                <span>1 Day</span>
                <span>30 Days</span>
                <span>90 Days</span>
                <span>1 Year (365d)</span>
              </div>
            </div>
          </div>

          {/* Results Output */}
          <div className="bg-[#0B0E11] rounded-xl p-5 border border-gray-800 font-mono space-y-3 flex flex-col justify-center">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Daily Rate:</span>
              <span className="text-white font-bold">{dailyRate}% / day</span>
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>Estimated Daily Earnings:</span>
              <span className="text-[#00C076] font-bold">+${projectedDaily.toFixed(2)} USDT</span>
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>Projected Period Earnings ({calcDays}d):</span>
              <span className="text-[#F0B90B] font-bold">+${projectedTotal.toFixed(2)} USDT</span>
            </div>
            <div className="border-t border-gray-800 pt-3 flex justify-between text-sm">
              <span className="text-gray-300 font-bold">Estimated Total Value:</span>
              <span className="text-[#00C076] font-bold text-base">
                ${projectedEndingBalance.toFixed(2)} USDT
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compliance / Risk Disclaimer */}
      <div className="bg-[#0B0E11] rounded-xl p-4 border border-gray-800 text-xs text-gray-400 space-y-2">
        <div className="font-semibold text-gray-300 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-[#F0B90B]" />
          <span>Platform Risk Disclosure & Regulatory Disclaimer</span>
        </div>
        <p className="leading-relaxed text-[11px] text-gray-500">
          The yield rates and projections displayed on this page reflect platform-defined algorithmic parameters and do not represent contractual or guaranteed investment returns. Cryptocurrency assets and BEP-20 token values are subject to market volatility. Past simulations do not guarantee future performance. Please ensure proper risk management before staking funds.
        </p>
      </div>
    </div>
  );
}
