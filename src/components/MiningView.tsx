import { useState, useEffect } from 'react';
import { SafeUser, DashboardStats } from '../types';
import { api } from '../lib/api';
import { Mining3DScene } from './Mining3DScene';
import {
  Cpu,
  Zap,
  Flame,
  Award,
  Clock,
  Sparkles,
  TrendingUp,
  AlertCircle,
  Activity,
  Layers,
  Power
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  user: SafeUser;
  stats: DashboardStats | null;
  onClaimSuccess: () => void;
}

export function MiningView({ user, stats, onClaimSuccess }: Props) {
  const [claiming, setClaiming] = useState(false);
  const [claimedReward, setClaimedReward] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [liveAccrued, setLiveAccrued] = useState<number>(0);

  const principal = user.principalBalance || 0;
  const hashRate = user.miningHashRate || 450;
  const dailyRate = stats?.dailyEarningRate || 1.5;

  // Real-time ticking counter simulating daily yield accumulation
  useEffect(() => {
    if (principal <= 0) return;
    const baseDaily = principal * (dailyRate / 100);
    const perSecond = baseDaily / 86400;

    const interval = setInterval(() => {
      setLiveAccrued((prev) => prev + perSecond);
    }, 1000);

    return () => clearInterval(interval);
  }, [principal, dailyRate]);

  const handleClaimMining = async () => {
    if (principal <= 0) {
      setError('Active USDT principal deposit required to claim mining yield. Please deposit USDT (BEP-20) first.');
      return;
    }

    setClaiming(true);
    setError(null);
    setClaimedReward(null);

    try {
      const res = await api.claimMining();
      setClaimedReward(res.earned);

      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#10b981', '#06b6d4', '#f59e0b', '#8b5cf6'],
      });

      setLiveAccrued(0);
      onClaimSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to claim mining rewards.');
    } finally {
      setClaiming(false);
    }
  };

  const estimatedToday = Math.round((principal * (dailyRate / 100)) * 100) / 100;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#00C076]/10 border border-[#00C076]/30 text-[#00C076] text-xs font-semibold mb-2 font-mono">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              <span>3D ASIC MINING RIG • BEP-20 YIELD ENGINE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Daily Mining Interface</h1>
            <p className="text-gray-400 text-sm mt-1 max-w-xl">
              Real-time 3D simulation of node hash-rates, algorithmic yield computation, and daily USDT harvest cycles.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-[#0B0E11] p-3.5 rounded-xl border border-gray-800 font-mono">
            <div className="w-10 h-10 rounded-lg bg-[#00C076]/10 flex items-center justify-center text-[#00C076]">
              <Power className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase">Mining Rig Status</span>
              <span className="text-xs text-[#00C076] font-bold flex items-center">
                <span className="w-2 h-2 rounded-full bg-[#00C076] mr-1.5 animate-ping"></span>
                ACTIVE (100% Uptime)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3D Viewport Scene */}
      <div className="space-y-3">
        <Mining3DScene miningActive={user.miningActive && principal > 0} hashRate={hashRate} />
        <div className="flex justify-between items-center text-[11px] text-gray-500 font-mono px-2">
          <span>Simulation Engine: Three.js WebGL Core v160</span>
          <span className="text-[#00C076]">Hardware Allocation: GPU Accelerated</span>
        </div>
      </div>

      {/* HUD Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Rig Hash-Rate</span>
            <Cpu className="w-4 h-4 text-[#F0B90B]" />
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">
            {hashRate.toFixed(1)} <span className="text-xs text-gray-500 font-normal">MH/s</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-1 font-mono">Algorithmic Power Rating</p>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Eligible Principal</span>
            <Layers className="w-4 h-4 text-[#00C076]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#00C076] tracking-tight">
            ${principal.toFixed(2)} <span className="text-xs text-gray-500 font-normal">USDT</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-1 font-mono">Staked on BNB Smart Chain</p>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Configured Daily Rate</span>
            <TrendingUp className="w-4 h-4 text-[#F0B90B]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#F0B90B] tracking-tight">
            {dailyRate.toFixed(2)}% <span className="text-xs text-gray-500 font-normal">/ 24h</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-1 font-mono">Est. +${estimatedToday.toFixed(2)} USDT / day</p>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Accumulated Yield</span>
            <Flame className="w-4 h-4 text-[#00C076]" />
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">
            ${user.availableEarnings.toFixed(2)} <span className="text-xs text-gray-500 font-normal">USDT</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-1 font-mono">Ready to Claim / Withdraw</p>
        </div>
      </div>

      {/* Claim Action Box */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Award className="w-5 h-5 text-[#F0B90B]" />
              <span>Harvest Daily Mining Yield</span>
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-mono">
              Last Harvest: {user.lastMiningClaim ? new Date(user.lastMiningClaim).toLocaleString() : 'Never'}
            </p>
          </div>

          <button
            onClick={handleClaimMining}
            disabled={claiming || principal <= 0}
            className="px-8 py-3.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl font-mono text-sm uppercase tracking-wide transition-all shadow-lg disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{claiming ? 'Processing Harvest...' : 'Claim Mining Rewards'}</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-mono text-gray-400">
            <span>24-Hour Mining Epoch Progress</span>
            <span className="text-[#00C076] font-bold">85% Complete</span>
          </div>
          <div className="w-full bg-[#0B0E11] h-2.5 rounded-full overflow-hidden border border-gray-800">
            <div className="bg-[#00C076] h-full rounded-full w-[85%] animate-pulse"></div>
          </div>
        </div>

        {claimedReward !== null && (
          <div className="bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl p-4 text-[#00C076] text-xs font-mono flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-[#00C076] flex-shrink-0" />
            <span>Harvest Successful! +${claimedReward.toFixed(2)} USDT credited to your available balance.</span>
          </div>
        )}

        {error && (
          <div className="bg-[#CF304A]/10 border border-[#CF304A]/30 rounded-xl p-4 text-[#CF304A] text-xs font-mono flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-[#CF304A] flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Compliance / Transparency Notice */}
      <div className="bg-[#0B0E11] rounded-xl p-4 border border-gray-800 text-xs text-gray-400 space-y-2">
        <div className="font-semibold text-gray-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-[#F0B90B]" />
          <span>Mining Simulation & Platform Yield Notice</span>
        </div>
        <p className="leading-relaxed text-gray-500 text-[11px]">
          The 3D interactive graphics above serve as a visual representation of your platform yield and node activity. 
          Client-side rendering in WebGL does not execute raw cryptographic proof-of-work on your device hardware. 
          Yield is computed server-side in accordance with configured platform parameters.
        </p>
      </div>
    </div>
  );
}
