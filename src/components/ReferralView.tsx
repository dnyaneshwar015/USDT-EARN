import { useState, useEffect } from 'react';
import { SafeUser, ReferralItem } from '../types';
import { api } from '../lib/api';
import {
  Users,
  Copy,
  CheckCircle2,
  Share2,
  Gift,
  Award,
  Sparkles,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';

interface Props {
  user: SafeUser;
}

export function ReferralView({ user }: Props) {
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [referralLink, setReferralLink] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    qualifiedReferrals: 0,
    referralEarnings: 0,
    rewardPerReferral: 0.50,
  });

  const fetchReferrals = async () => {
    try {
      const res = await api.getReferrals();
      setReferrals(res.referrals);
      setReferralLink(res.referralLink || `${window.location.origin}/?ref=${user.referralCode}`);
      setStats({
        totalReferrals: res.totalReferrals,
        qualifiedReferrals: res.qualifiedReferrals,
        referralEarnings: res.referralEarnings,
        rewardPerReferral: res.rewardPerReferral || 0.50,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReferrals();
  }, []);

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(user.referralCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 text-[#F0B90B] text-xs font-semibold mb-2 font-mono">
              <Gift className="w-3.5 h-3.5" />
              <span>USDT_EARN PARTNER PROGRAM</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Referral System</h1>
            <p className="text-gray-400 text-sm mt-1 max-w-xl">
              Invite crypto traders to USDT_EARN. Receive <strong className="text-[#F0B90B] font-mono">${stats.rewardPerReferral.toFixed(2)} USDT</strong> for every qualifying referral.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-[#0B0E11] p-3.5 rounded-xl border border-gray-800 font-mono">
            <div className="w-10 h-10 rounded-lg bg-[#F0B90B]/10 flex items-center justify-center text-[#F0B90B]">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase">Total Referral Earnings</span>
              <span className="text-base text-[#00C076] font-bold">${stats.referralEarnings.toFixed(2)} USDT</span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Total Referrals</span>
            <Users className="w-4 h-4 text-[#F0B90B]" />
          </div>
          <div className="text-3xl font-bold text-white">{stats.totalReferrals}</div>
          <span className="text-[10px] text-gray-500 mt-1 block">Registered Users</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Qualified Referrals</span>
            <Sparkles className="w-4 h-4 text-[#00C076]" />
          </div>
          <div className="text-3xl font-bold text-[#00C076]">{stats.qualifiedReferrals}</div>
          <span className="text-[10px] text-gray-500 mt-1 block">Active Qualifying Accounts</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Commission per Referral</span>
            <TrendingUp className="w-4 h-4 text-[#F0B90B]" />
          </div>
          <div className="text-3xl font-bold text-[#F0B90B]">${stats.rewardPerReferral.toFixed(2)}</div>
          <span className="text-[10px] text-gray-500 mt-1 block">Configurable Platform Rate</span>
        </div>
      </div>

      {/* Link & Code Share Card */}
      <div className="bg-[#161A1E] rounded-xl p-6 sm:p-8 border border-gray-800 shadow-xl space-y-6">
        <h3 className="text-lg font-bold text-white flex items-center space-x-2 font-mono">
          <Share2 className="w-5 h-5 text-[#F0B90B]" />
          <span>Your Unique Partner Link & Code</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Referral Code */}
          <div className="space-y-2">
            <label className="block text-xs font-mono text-gray-300">Your Referral Code</label>
            <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-gray-800 flex items-center justify-between font-mono">
              <span className="text-base font-bold text-[#F0B90B] tracking-wider">
                {user.referralCode}
              </span>
              <button
                onClick={copyCode}
                className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg transition-colors flex items-center space-x-1 text-xs"
              >
                {copiedCode ? <CheckCircle2 className="w-4 h-4 text-[#00C076]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Referral Link */}
          <div className="space-y-2">
            <label className="block text-xs font-mono text-gray-300">Affiliate Link</label>
            <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-gray-800 flex items-center justify-between font-mono">
              <span className="text-xs text-gray-300 truncate pr-2">
                {referralLink}
              </span>
              <button
                onClick={copyLink}
                className="p-2 bg-[#F0B90B]/10 hover:bg-[#F0B90B]/20 text-[#F0B90B] rounded-lg transition-colors flex items-center space-x-1 text-xs flex-shrink-0"
              >
                {copiedLink ? <CheckCircle2 className="w-4 h-4 text-[#00C076]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3-Step Program Guide */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-800 text-xs">
          <div className="bg-[#0B0E11] p-4 rounded-xl border border-gray-800 space-y-1">
            <div className="font-bold text-[#F0B90B] font-mono">1. Share Your Link</div>
            <p className="text-gray-400">Invite colleagues, trading groups, or network contacts to register.</p>
          </div>
          <div className="bg-[#0B0E11] p-4 rounded-xl border border-gray-800 space-y-1">
            <div className="font-bold text-[#00C076] font-mono">2. They Register</div>
            <p className="text-gray-400">When they create an account and activate mining, referral qualification is recorded.</p>
          </div>
          <div className="bg-[#0B0E11] p-4 rounded-xl border border-gray-800 space-y-1">
            <div className="font-bold text-[#F0B90B] font-mono">3. Instant Reward</div>
            <p className="text-gray-400">+${stats.rewardPerReferral.toFixed(2)} USDT is automatically added to your available earnings.</p>
          </div>
        </div>
      </div>

      {/* Referred Members Table */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2 font-mono">
            <Users className="w-4 h-4 text-[#F0B90B]" />
            <span>Referred Members List</span>
          </h3>
          <button
            onClick={fetchReferrals}
            className="text-xs text-gray-400 hover:text-white flex items-center space-x-1 font-mono"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-gray-500">Loading referral team...</div>
        ) : referrals.length === 0 ? (
          <div className="py-8 text-center text-gray-500 font-mono text-xs">
            No referrals yet. Share your partner link to start earning rewards!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Joined Date</th>
                  <th className="py-3 px-4">Qualification Status</th>
                  <th className="py-3 px-4">Commission Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {referrals.map((r) => (
                  <tr key={r.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">@{r.referredUsername}</td>
                    <td className="py-3 px-4 text-gray-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {r.qualified ? (
                        <span className="inline-flex items-center text-[#00C076]">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          Qualified
                        </span>
                      ) : (
                        <span className="text-[#F0B90B]">Pending Activity</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#00C076]">
                      +${r.rewardAmount.toFixed(2)} USDT
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
