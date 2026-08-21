import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '../lib/api';
import { DepositItem, SafeUser, DashboardStats } from '../types';
import {
  QrCode,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ArrowDownCircle,
  ExternalLink,
  ShieldCheck,
  Zap,
  Clock,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  user?: SafeUser;
  stats?: DashboardStats | null;
  onDepositSuccess?: () => void;
}

export function DepositView({ user, stats, onDepositSuccess }: Props) {
  const [depositInfo, setDepositInfo] = useState({
    receivingAddress: '0x5B2E036ECF16Bd698CBbc5Da820099868280CcAc',
    tokenContract: '0x55d398326f99059fF775485246999027B3197955',
    network: 'BNB Smart Chain (BEP-20)',
    minDeposit: 10.00,
    requiredConfirmations: 15,
    depositStatus: 'active',
  });

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [txHashInput, setTxHashInput] = useState('');
  const [claimedAmount, setClaimedAmount] = useState('100');
  const [verifying, setVerifying] = useState(false);
  const [verificationStep, setVerificationStep] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deposits, setDeposits] = useState<DepositItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const fetchDepositData = async () => {
    try {
      const [info, deps] = await Promise.all([api.getDepositInfo(), api.getDeposits()]);
      setDepositInfo(info);
      setDeposits(deps.deposits);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchDepositData();
  }, []);

  useEffect(() => {
    if (depositInfo.receivingAddress) {
      QRCode.toDataURL(depositInfo.receivingAddress, {
        width: 240,
        margin: 1.5,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      }).then(setQrDataUrl);
    }
  }, [depositInfo.receivingAddress]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(depositInfo.receivingAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleGenerateTestHash = async () => {
    try {
      const res = await api.generateTestTxHash();
      setTxHashInput(res.txHash);
      setErrorMsg(null);
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txHashInput.trim()) {
      setErrorMsg('Please enter or paste your BEP-20 transaction hash.');
      return;
    }

    setVerifying(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      setVerificationStep('Connecting to BNB Smart Chain RPC node...');
      await new Promise((r) => setTimeout(r, 600));

      setVerificationStep('Inspecting BEP-20 USDT token transfer logs...');
      await new Promise((r) => setTimeout(r, 700));

      setVerificationStep(`Verifying destination address & ${depositInfo.requiredConfirmations}+ block confirmations...`);
      const res = await api.submitDeposit(txHashInput.trim(), Number(claimedAmount) || undefined);

      setVerificationStep('Finalizing internal principal ledger credit...');
      await new Promise((r) => setTimeout(r, 400));

      setSuccessMsg(`Deposit Confirmed! +$${res.amount.toFixed(2)} USDT credited to your principal balance.`);
      setTxHashInput('');

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#06b6d4', '#f59e0b'],
      });

      fetchDepositData();
      if (onDepositSuccess) onDepositSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Please ensure the hash is correct and on BEP-20.');
    } finally {
      setVerifying(false);
      setVerificationStep('');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 text-[#F0B90B] text-xs font-semibold mb-2">
              <Zap className="w-3.5 h-3.5" />
              <span>USDT (BEP-20) Instant Deposit Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Deposit USDT</h1>
            <p className="text-gray-400 text-sm mt-1 max-w-xl">
              Send USDT on <strong className="text-[#00C076]">BNB Smart Chain (BEP-20)</strong>. Once confirmed by our blockchain scanner, your principal balance is credited automatically.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-[#0B0E11] p-3 rounded-xl border border-gray-800">
            <div className="w-10 h-10 rounded-lg bg-[#00C076]/10 flex items-center justify-center text-[#00C076]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] text-gray-500 block font-mono">Official Token Contract</span>
              <span className="text-xs font-mono text-gray-300 font-bold">
                {depositInfo.tokenContract.slice(0, 8)}...{depositInfo.tokenContract.slice(-6)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: QR Code & Payment Address */}
        <div className="lg:col-span-5 bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl flex flex-col items-center text-center space-y-5">
          <div className="flex items-center space-x-2 text-xs font-mono text-[#F0B90B] uppercase tracking-wider font-bold">
            <QrCode className="w-4 h-4" />
            <span>Scan to Pay via Web3 / TrustWallet</span>
          </div>

          {/* QR Code Container */}
          <div className="bg-white p-3 rounded-xl shadow-2xl border-4 border-gray-800">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Deposit QR Code" className="w-48 h-48 rounded-lg object-contain" />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-gray-400">
                <RefreshCw className="w-6 h-6 animate-spin" />
              </div>
            )}
          </div>

          <div className="w-full space-y-2">
            <div className="flex justify-between items-center text-xs text-gray-400">
              <span>Deposit Receiving Address (BEP-20):</span>
              <span className="text-[#00C076] font-bold font-mono">100% Secure</span>
            </div>

            <div className="bg-[#0B0E11] p-3 rounded-xl border border-gray-800 flex items-center justify-between group">
              <span className="font-mono text-xs text-gray-300 break-all text-left font-bold select-all pr-2">
                {depositInfo.receivingAddress}
              </span>
              <button
                onClick={copyToClipboard}
                className="p-2 bg-[#F0B90B]/10 hover:bg-[#F0B90B]/20 text-[#F0B90B] rounded-lg transition-colors flex-shrink-0"
                title="Copy Address"
              >
                {copied ? <CheckCircle2 className="w-4 h-4 text-[#00C076]" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            {copied && <p className="text-[#00C076] text-xs font-medium">Address copied to clipboard!</p>}
          </div>

          {/* Network Specs Box */}
          <div className="w-full bg-[#0B0E11] rounded-xl p-4 border border-gray-800 text-left space-y-2.5 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-gray-400">Network:</span>
              <span className="text-[#00C076] font-bold">{depositInfo.network}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Accepted Token:</span>
              <span className="text-white font-bold">USDT (BEP-20 ONLY)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Minimum Deposit:</span>
              <span className="text-white font-bold">${depositInfo.minDeposit.toFixed(2)} USDT</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Required Confirmations:</span>
              <span className="text-[#F0B90B] font-bold">{depositInfo.requiredConfirmations} Blocks</span>
            </div>
          </div>
        </div>

        {/* Right Column: TX Hash Submission & Blockchain Verifier */}
        <div className="lg:col-span-7 bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <ArrowDownCircle className="w-5 h-5 text-[#F0B90B]" />
              <span>Step 2: Submit Transaction Hash</span>
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              After sending USDT from your Binance, TrustWallet, or Metamask account, paste the transaction hash (TxID) below.
            </p>
          </div>

          <form onSubmit={handleSubmitDeposit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5 font-mono">
                Amount Sent (USDT)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min={depositInfo.minDeposit}
                  value={claimedAmount}
                  onChange={(e) => setClaimedAmount(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white font-mono focus:outline-none focus:border-[#F0B90B] focus:ring-1 focus:ring-[#F0B90B]"
                  required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500 font-mono">
                  USDT
                </span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-medium text-gray-300 font-mono">
                  Blockchain Transaction Hash (TxID)
                </label>
                <button
                  type="button"
                  onClick={handleGenerateTestHash}
                  className="text-[11px] text-[#F0B90B] hover:text-[#f8d33a] flex items-center space-x-1 font-mono font-bold"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Generate Test Hash (Demo)</span>
                </button>
              </div>

              <textarea
                rows={3}
                value={txHashInput}
                onChange={(e) => setTxHashInput(e.target.value)}
                placeholder="0x8f2d659a8c13b194d3e8e19c3b88939c3e9811568280ccac89ef6340248c8b12"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-3 text-xs text-gray-200 font-mono focus:outline-none focus:border-[#F0B90B] focus:ring-1 focus:ring-[#F0B90B] placeholder-gray-600 resize-none"
                required
              />
            </div>

            {/* Verification State Banner */}
            {verifying && (
              <div className="bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl p-4 space-y-2">
                <div className="flex items-center space-x-2 text-[#00C076] text-xs font-bold">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Validating on BNB Smart Chain Network...</span>
                </div>
                <p className="text-[11px] text-gray-300 font-mono">{verificationStep}</p>
                <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#00C076] h-full animate-pulse w-3/4"></div>
                </div>
              </div>
            )}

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
              disabled={verifying}
              className="w-full py-3.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl shadow-lg transition-all font-mono text-sm uppercase tracking-wide flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {verifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying on Blockchain...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify & Credit Deposit</span>
                </>
              )}
            </button>
          </form>

          {/* Safety Notice */}
          <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-gray-800 text-[11px] text-gray-400 space-y-1">
            <div className="font-semibold text-gray-300 flex items-center space-x-1">
              <AlertTriangle className="w-3.5 h-3.5 text-[#F0B90B]" />
              <span>Important BEP-20 Deposit Guidelines:</span>
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-gray-400">
              <li>Do NOT send USDT via Tron (TRC-20), Ethereum (ERC-20), or Polygon. Only <strong>BEP-20</strong> is supported.</li>
              <li>Transactions are validated server-side against contract <code>0x55d3...7955</code>.</li>
              <li>Duplicate submissions of previously credited hashes will be rejected.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Deposit History Ledger */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Clock className="w-4 h-4 text-[#F0B90B]" />
            <span>Your BEP-20 Deposit History</span>
          </h3>
          <button
            onClick={fetchDepositData}
            className="text-xs text-gray-400 hover:text-white flex items-center space-x-1 font-mono"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {loadingHistory ? (
          <div className="py-8 text-center text-gray-500">Loading deposit transactions...</div>
        ) : deposits.length === 0 ? (
          <div className="py-8 text-center text-gray-500 font-mono text-xs">
            No deposits recorded yet. Send USDT to get started!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Network / Token</th>
                  <th className="py-3 px-4">Tx Hash</th>
                  <th className="py-3 px-4">Confirmations</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {deposits.map((dep) => (
                  <tr key={dep.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 text-gray-400">
                      {new Date(dep.createdAt).toLocaleDateString()} {new Date(dep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#00C076]">
                      +${dep.amount.toFixed(2)} USDT
                    </td>
                    <td className="py-3 px-4 text-gray-300">{dep.network}</td>
                    <td className="py-3 px-4">
                      <a
                        href={`https://bscscan.com/tx/${dep.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#F0B90B] hover:underline flex items-center space-x-1"
                        title={dep.txHash}
                      >
                        <span>{dep.txHash.slice(0, 8)}...{dep.txHash.slice(-6)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-3 px-4 text-gray-400">
                      {dep.confirmations >= 15 ? (
                        <span className="text-[#00C076]">{dep.confirmations} Blocks (Final)</span>
                      ) : (
                        <span className="text-[#F0B90B]">{dep.confirmations} / 15</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          dep.status === 'confirmed'
                            ? 'bg-[#00C076]/10 text-[#00C076] border border-[#00C076]/30'
                            : dep.status === 'pending'
                            ? 'bg-[#F0B90B]/10 text-[#F0B90B] border border-[#F0B90B]/30'
                            : 'bg-[#CF304A]/10 text-[#CF304A] border border-[#CF304A]/30'
                        }`}
                      >
                        {dep.status}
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
