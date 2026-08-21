import React, { useState, useEffect } from 'react';
import { SafeUser, WithdrawalItem, DashboardStats } from '../types';
import { api } from '../lib/api';
import {
  ArrowUpCircle,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Wallet,
  Lock,
} from 'lucide-react';

interface Props {
  user: SafeUser;
  stats: DashboardStats | null;
  onWithdrawSuccess: () => void;
}

export function WithdrawView({ user, stats, onWithdrawSuccess }: Props) {
  const [amount, setAmount] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [confirmAddress, setConfirmAddress] = useState('');
  const [securityPassword, setSecurityPassword] = useState('');
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchWithdrawals = async () => {
    try {
      const res = await api.getWithdrawals();
      setWithdrawals(res.withdrawals);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const minWithdrawal = stats?.settings?.minWithdrawal || 10;
  const withdrawalFee = stats?.settings?.withdrawalFee || 1.00;
  const dailyCeiling = stats?.dailyWithdrawalCeiling || user.balance;

  const numAmount = parseFloat(amount) || 0;
  const netReceive = Math.max(0, numAmount - withdrawalFee);

  const handleSetMax = () => {
    const maxPossible = Math.min(user.balance, dailyCeiling);
    setAmount(maxPossible > 0 ? maxPossible.toFixed(2) : '0');
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (numAmount < minWithdrawal) {
      setErrorMsg(`Minimum withdrawal amount is ${minWithdrawal.toFixed(2)} USDT.`);
      return;
    }

    if (numAmount > user.balance) {
      setErrorMsg(`Amount exceeds your available balance ($${user.balance.toFixed(2)} USDT).`);
      return;
    }

    if (walletAddress.trim() !== confirmAddress.trim()) {
      setErrorMsg('BEP-20 wallet addresses do not match.');
      return;
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress.trim())) {
      setErrorMsg('Invalid BNB Smart Chain (BEP-20) address format. Must be 42 characters starting with 0x.');
      return;
    }

    if (!securityPassword) {
      setErrorMsg('Security confirmation password is required.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.requestWithdrawal({
        amount: numAmount,
        walletAddress: walletAddress.trim(),
        securityPassword,
      });

      setSuccessMsg(res.message);
      setAmount('');
      setWalletAddress('');
      setConfirmAddress('');
      setSecurityPassword('');
      fetchWithdrawals();
      onWithdrawSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit withdrawal request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 text-[#F0B90B] text-xs font-semibold mb-2 font-mono">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>BEP-20 SECURE WITHDRAWAL GATEWAY</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Withdraw USDT</h1>
            <p className="text-gray-400 text-sm mt-1 max-w-xl">
              Withdraw directly to your BNB Smart Chain BEP-20 wallet address. Requests undergo automated security checks and admin verification.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-[#0B0E11] p-3.5 rounded-xl border border-gray-800 font-mono">
            <div className="w-10 h-10 rounded-lg bg-[#F0B90B]/10 flex items-center justify-center text-[#F0B90B]">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase">Available to Withdraw</span>
              <span className="text-base text-white font-bold">${user.balance.toFixed(2)} USDT</span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <span className="text-xs text-gray-400 block mb-1">Configured Daily Ceiling</span>
          <div className="text-xl font-bold text-[#F0B90B]">${dailyCeiling.toFixed(2)} USDT</div>
          <span className="text-[10px] text-gray-500">1.5% of eligible principal / balance</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <span className="text-xs text-gray-400 block mb-1">Network Fee (BSC Gas)</span>
          <div className="text-xl font-bold text-gray-200">${withdrawalFee.toFixed(2)} USDT</div>
          <span className="text-[10px] text-gray-500">Flat network relay fee</span>
        </div>

        <div className="bg-[#1E2329] rounded-xl p-4 sm:p-5 border border-gray-800 shadow-md">
          <span className="text-xs text-gray-400 block mb-1">Pending In Queue</span>
          <div className="text-xl font-bold text-white">${user.pendingWithdrawal.toFixed(2)} USDT</div>
          <span className="text-[10px] text-gray-500">Under admin review</span>
        </div>
      </div>

      {/* Withdrawal Form */}
      <div className="bg-[#161A1E] rounded-xl p-6 sm:p-8 border border-gray-800 shadow-xl space-y-6">
        <h3 className="text-lg font-bold text-white flex items-center space-x-2">
          <ArrowUpCircle className="w-5 h-5 text-[#F0B90B]" />
          <span>Submit Withdrawal Request</span>
        </h3>

        <form onSubmit={handleWithdrawSubmit} className="space-y-5">
          {/* Amount */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-mono font-medium text-gray-300">
                Withdrawal Amount (USDT)
              </label>
              <button
                type="button"
                onClick={handleSetMax}
                className="text-xs text-[#00C076] hover:text-[#00C076]/80 font-mono font-semibold"
              >
                USE MAX ELIGIBLE
              </button>
            </div>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min={minWithdrawal}
                max={user.balance}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Min: ${minWithdrawal.toFixed(2)} USDT`}
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-3.5 text-sm text-white font-mono focus:outline-none focus:border-[#F0B90B] focus:ring-1 focus:ring-[#F0B90B]"
                required
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500 font-mono">
                USDT
              </span>
            </div>
          </div>

          {/* Fee Calculation Breakdown */}
          {numAmount > 0 && (
            <div className="bg-[#0B0E11] rounded-xl p-3.5 border border-gray-800 text-xs font-mono space-y-1.5">
              <div className="flex justify-between text-gray-400">
                <span>Requested Amount:</span>
                <span>${numAmount.toFixed(2)} USDT</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Network Execution Fee:</span>
                <span>-${withdrawalFee.toFixed(2)} USDT</span>
              </div>
              <div className="flex justify-between text-[#00C076] font-bold border-t border-gray-800 pt-1.5">
                <span>Net You Will Receive:</span>
                <span>${netReceive.toFixed(2)} USDT</span>
              </div>
            </div>
          )}

          {/* Destination Address */}
          <div>
            <label className="block text-xs font-mono font-medium text-gray-300 mb-1.5">
              BEP-20 USDT Wallet Address
            </label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              placeholder="0x..."
              className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-3 text-xs text-white font-mono focus:outline-none focus:border-[#F0B90B] focus:ring-1 focus:ring-[#F0B90B]"
              required
            />
          </div>

          {/* Confirm Address */}
          <div>
            <label className="block text-xs font-mono font-medium text-gray-300 mb-1.5">
              Confirm BEP-20 Wallet Address
            </label>
            <input
              type="text"
              value={confirmAddress}
              onChange={(e) => setConfirmAddress(e.target.value)}
              placeholder="0x..."
              className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-3 text-xs text-white font-mono focus:outline-none focus:border-[#F0B90B] focus:ring-1 focus:ring-[#F0B90B]"
              required
            />
          </div>

          {/* Security Password */}
          <div>
            <label className="block text-xs font-mono font-medium text-gray-300 mb-1.5">
              Account Password (Security Verification)
            </label>
            <div className="relative">
              <input
                type="password"
                value={securityPassword}
                onChange={(e) => setSecurityPassword(e.target.value)}
                placeholder="Enter password to authorize withdrawal"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white font-mono focus:outline-none focus:border-[#F0B90B] focus:ring-1 focus:ring-[#F0B90B]"
                required
              />
              <Lock className="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {errorMsg && (
            <div className="bg-[#CF304A]/10 border border-[#CF304A]/30 rounded-xl p-3.5 flex items-start space-x-2 text-[#CF304A] text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#CF304A]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl p-3.5 flex items-start space-x-2 text-[#00C076] text-xs">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#00C076]" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || user.balance < minWithdrawal}
            className="w-full py-3.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl shadow-lg transition-all font-mono text-sm uppercase tracking-wide flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Processing Authorization...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Submit Withdrawal to Queue</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Withdrawal Queue & History */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Clock className="w-4 h-4 text-[#F0B90B]" />
            <span>Withdrawal Requests & History</span>
          </h3>
          <button
            onClick={fetchWithdrawals}
            className="text-xs text-gray-400 hover:text-white flex items-center space-x-1 font-mono"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {loadingHistory ? (
          <div className="py-8 text-center text-gray-500">Loading withdrawals...</div>
        ) : withdrawals.length === 0 ? (
          <div className="py-8 text-center text-gray-500 font-mono text-xs">
            No withdrawal requests on record.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">Requested At</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Net Receive</th>
                  <th className="py-3 px-4">Destination (BEP-20)</th>
                  <th className="py-3 px-4">Tx Hash</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {withdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 text-gray-400">
                      {new Date(w.requestedAt).toLocaleDateString()} {new Date(w.requestedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-200">
                      ${w.amount.toFixed(2)} USDT
                    </td>
                    <td className="py-3 px-4 font-bold text-[#00C076]">
                      ${w.netAmount.toFixed(2)} USDT
                    </td>
                    <td className="py-3 px-4 text-gray-300">
                      {w.walletAddress.slice(0, 6)}...{w.walletAddress.slice(-4)}
                    </td>
                    <td className="py-3 px-4">
                      {w.txHash ? (
                        <a
                          href={`https://bscscan.com/tx/${w.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#F0B90B] hover:underline flex items-center space-x-1"
                        >
                          <span>{w.txHash.slice(0, 8)}...</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-gray-500">Pending Broadcast</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          w.status === 'completed' || w.status === 'sent'
                            ? 'bg-[#00C076]/10 text-[#00C076] border border-[#00C076]/30'
                            : w.status === 'approved'
                            ? 'bg-[#00C076]/10 text-[#00C076] border border-[#00C076]/30'
                            : w.status === 'pending'
                            ? 'bg-[#F0B90B]/10 text-[#F0B90B] border border-[#F0B90B]/30'
                            : 'bg-[#CF304A]/10 text-[#CF304A] border border-[#CF304A]/30'
                        }`}
                      >
                        {w.status}
                      </span>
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
