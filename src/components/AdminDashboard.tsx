import React, { useState, useEffect } from 'react';
import {
  SafeUser,
  DepositItem,
  WithdrawalItem,
  TransactionItem,
  InquiryItem,
  SystemSettings,
} from '../types';
import { api } from '../lib/api';
import {
  ShieldAlert,
  Users,
  ArrowDownCircle,
  ArrowUpCircle,
  Settings,
  MessageSquare,
  FileText,
  Search,
  CheckCircle2,
  XCircle,
  Send,
  Download,
  AlertTriangle,
  RefreshCw,
  Sliders,
  DollarSign,
  History,
  Lock,
  Unlock,
  ExternalLink,
} from 'lucide-react';

interface Props {
  currentUser: SafeUser;
}

export function AdminDashboard({ currentUser }: Props) {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'deposits' | 'withdrawals' | 'inquiries' | 'settings' | 'audit' | 'transactions'>('overview');

  // Overview stats
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [deposits, setDeposits] = useState<DepositItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & filters
  const [userSearch, setUserSearch] = useState('');
  const [txSearch, setTxSearch] = useState('');

  // Modals / Action states
  const [selectedUserForAdjust, setSelectedUserForAdjust] = useState<SafeUser | null>(null);
  const [balanceAdjustment, setBalanceAdjustment] = useState('');
  const [principalAdjustment, setPrincipalAdjustment] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  // Inquiry Reply in Admin
  const [replyInquiryId, setReplyInquiryId] = useState<string | null>(null);
  const [adminReplyText, setAdminReplyText] = useState('');

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SystemSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const fetchAllAdminData = async () => {
    setLoading(true);
    try {
      const [ov, u, d, w, inq, tx, st, aud] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminUsers(),
        api.getAdminDeposits(),
        api.getAdminWithdrawals(),
        api.getAdminInquiries(),
        api.getAdminTransactions(),
        api.getAdminSettings(),
        api.getAdminAuditLogs(),
      ]);

      setOverview(ov);
      setUsers(u.users);
      setDeposits(d.deposits);
      setWithdrawals(w.withdrawals);
      setInquiries(inq.inquiries);
      setTransactions(tx.transactions);
      setSettings(st.settings);
      setSettingsForm(st.settings);
      setAuditLogs(aud.auditLogs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllAdminData();
  }, []);

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await api.setAdminUserStatus(userId, nextStatus as any);
      fetchAllAdminData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForAdjust) return;

    setAdjusting(true);
    try {
      await api.adjustUserBalance(selectedUserForAdjust.id, {
        balanceAdjustment: Number(balanceAdjustment) || 0,
        principalAdjustment: Number(principalAdjustment) || 0,
        reason: adjustmentReason || 'Administrative Balance Correction',
      });

      setSelectedUserForAdjust(null);
      setBalanceAdjustment('');
      setPrincipalAdjustment('');
      setAdjustmentReason('');
      fetchAllAdminData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAdjusting(false);
    }
  };

  const handleWithdrawalAction = async (withdrawalId: string, action: 'approve' | 'reject' | 'complete') => {
    const note = prompt(`Enter administrator note for ${action.toUpperCase()}:`, `Manual ${action} by Admin`);
    if (note === null) return;

    try {
      await api.processAdminWithdrawal(withdrawalId, action, note);
      fetchAllAdminData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAdminReply = async (inquiryId: string) => {
    if (!adminReplyText.trim()) return;
    try {
      await api.replyInquiry(inquiryId, adminReplyText.trim());
      setAdminReplyText('');
      setReplyInquiryId(null);
      fetchAllAdminData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;

    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const res = await api.updateAdminSettings(settingsForm);
      setSettings(res.settings);
      setSettingsMsg('System parameters updated and broadcast to all services.');
      fetchAllAdminData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportData = (type: 'users' | 'transactions' | 'deposits' | 'withdrawals') => {
    let headers: string[] = [];
    let rows: any[][] = [];

    if (type === 'users') {
      headers = ['ID', 'Username', 'FullName', 'Email', 'Balance', 'Principal', 'TotalEarnings', 'Status', 'JoinedDate'];
      rows = users.map(u => [u.id, u.username, u.fullName, u.email, u.balance, u.principalBalance, u.totalEarnings, u.status, u.createdAt]);
    } else if (type === 'transactions') {
      headers = ['ID', 'Username', 'Type', 'Amount', 'Status', 'Description', 'TxHash', 'Timestamp'];
      rows = transactions.map(t => [t.id, t.username, t.type, t.amount, t.status, `"${t.description.replace(/"/g, '""')}"`, t.txHash || '', t.timestamp]);
    } else if (type === 'deposits') {
      headers = ['ID', 'Username', 'Amount', 'Network', 'TxHash', 'Status', 'CreatedAt'];
      rows = deposits.map(d => [d.id, d.username, d.amount, d.network, d.txHash, d.status, d.createdAt]);
    } else {
      headers = ['ID', 'Username', 'Amount', 'Net', 'Destination', 'Status', 'RequestedAt'];
      rows = withdrawals.map(w => [w.id, w.username, w.amount, w.netAmount, w.walletAddress, w.status, w.requestedAt]);
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `usdt_earn_admin_${type}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Admin Top Header */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-[#F0B90B]/40 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#F0B90B]/10 border border-[#F0B90B]/30 text-[#F0B90B] text-xs font-semibold mb-2 font-mono">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>MASTER ADMINISTRATOR SUITE • FULL CONTROL</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Admin System</h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-1 max-w-xl">
              Real-time platform governance: user ledger modifications, BEP-20 deposit verification, withdrawal queue authorization, and system parameter controls.
            </p>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={fetchAllAdminData}
              className="px-3.5 py-2 bg-[#0B0E11] hover:bg-gray-800 text-gray-200 border border-gray-700 rounded-xl text-xs font-mono flex items-center space-x-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync All</span>
            </button>
            <button
              onClick={() => handleExportData('transactions')}
              className="px-3.5 py-2 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] rounded-xl text-xs font-mono font-bold flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Admin Tabs Navigation */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-mono no-scrollbar">
        {[
          { id: 'overview', label: 'Platform Overview', icon: Sliders },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'deposits', label: `Deposits (${deposits.length})`, icon: ArrowDownCircle },
          { id: 'withdrawals', label: `Withdrawals (${withdrawals.filter(w => w.status === 'pending').length} Pending)`, icon: ArrowUpCircle },
          { id: 'inquiries', label: `Support Tickets (${inquiries.filter(i => i.status !== 'resolved').length} Open)`, icon: MessageSquare },
          { id: 'transactions', label: 'Global Ledger', icon: FileText },
          { id: 'settings', label: 'System Settings', icon: Settings },
          { id: 'audit', label: 'Audit Trail', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl font-bold whitespace-nowrap flex items-center space-x-2 transition-all ${
                activeTab === tab.id
                  ? 'bg-[#F0B90B] text-[#0B0E11] shadow-lg'
                  : 'bg-[#161A1E] text-gray-400 hover:text-white border border-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PLATFORM OVERVIEW */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-6 font-mono">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#161A1E] rounded-xl p-5 border border-gray-800 shadow-lg">
              <span className="text-xs text-gray-400 block mb-1">Total Users</span>
              <div className="text-2xl font-bold text-white">{overview.totalUsers}</div>
              <span className="text-[10px] text-[#00C076] mt-1 block">{overview.activeUsers} Active Accounts</span>
            </div>

            <div className="bg-[#161A1E] rounded-xl p-5 border border-gray-800 shadow-lg">
              <span className="text-xs text-gray-400 block mb-1">Total Confirmed Deposits</span>
              <div className="text-2xl font-bold text-[#00C076]">${overview.totalDeposits.toFixed(2)} USDT</div>
              <span className="text-[10px] text-gray-500 mt-1 block">BEP-20 Capital Verified</span>
            </div>

            <div className="bg-[#161A1E] rounded-xl p-5 border border-gray-800 shadow-lg">
              <span className="text-xs text-gray-400 block mb-1">Total Withdrawn</span>
              <div className="text-2xl font-bold text-[#F0B90B]">${overview.totalWithdrawals.toFixed(2)} USDT</div>
              <span className="text-[10px] text-[#F0B90B] mt-1 block">${overview.pendingWithdrawalsAmount.toFixed(2)} Pending</span>
            </div>

            <div className="bg-[#161A1E] rounded-xl p-5 border border-gray-800 shadow-lg">
              <span className="text-xs text-gray-400 block mb-1">Yield Distributed</span>
              <div className="text-2xl font-bold text-white">${overview.totalEarningsDistributed.toFixed(2)} USDT</div>
              <span className="text-[10px] text-gray-500 mt-1 block">Historical Mining Returns</span>
            </div>
          </div>

          {/* Quick Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Pending Withdrawal Queue</h3>
              {withdrawals.filter(w => w.status === 'pending').length === 0 ? (
                <p className="text-xs text-gray-500">All withdrawal requests have been processed.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {withdrawals.filter(w => w.status === 'pending').slice(0, 4).map(w => (
                    <div key={w.id} className="flex justify-between items-center bg-[#0B0E11] p-3 rounded-xl border border-gray-800">
                      <div>
                        <span className="font-bold text-white">@{w.username}</span>
                        <span className="text-gray-400 block text-[11px]">${w.amount.toFixed(2)} USDT to {w.walletAddress.slice(0, 6)}...</span>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleWithdrawalAction(w.id, 'approve')}
                          className="px-2.5 py-1 bg-[#00C076]/20 text-[#00C076] hover:bg-[#00C076]/30 rounded text-[11px] font-bold"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleWithdrawalAction(w.id, 'reject')}
                          className="px-2.5 py-1 bg-[#CF304A]/20 text-[#CF304A] hover:bg-[#CF304A]/30 rounded text-[11px] font-bold"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Support Inquiries Needing Reply</h3>
              {inquiries.filter(i => i.status !== 'resolved').length === 0 ? (
                <p className="text-xs text-gray-500">No open customer tickets.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {inquiries.filter(i => i.status !== 'resolved').slice(0, 4).map(i => (
                    <div key={i.id} className="flex justify-between items-center bg-[#0B0E11] p-3 rounded-xl border border-gray-800">
                      <div>
                        <span className="font-bold text-white">@{i.username}: {i.subject}</span>
                        <span className="text-gray-400 block text-[11px]">{i.category} • {new Date(i.createdAt).toLocaleDateString()}</span>
                      </div>
                      <button
                        onClick={() => { setActiveTab('inquiries'); setReplyInquiryId(i.id); }}
                        className="px-2.5 py-1 bg-[#F0B90B]/20 text-[#F0B90B] hover:bg-[#F0B90B]/30 rounded text-[11px] font-bold"
                      >
                        Reply
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-4 font-mono">
          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by username, email, name..."
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-[#F0B90B]"
              />
            </div>
            <button
              onClick={() => handleExportData('users')}
              className="px-3 py-2 bg-[#161A1E] border border-gray-800 rounded-xl text-xs text-gray-300 flex items-center space-x-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Users</span>
            </button>
          </div>

          <div className="bg-[#161A1E] rounded-xl border border-gray-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Available</th>
                  <th className="py-3 px-4">Principal</th>
                  <th className="py-3 px-4">Ref Earnings</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {users
                  .filter(u => !userSearch || u.username.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase()))
                  .map((u) => (
                    <tr key={u.id} className="hover:bg-[#1E2329]">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">@{u.username}</div>
                        <div className="text-[10px] text-gray-400">{u.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${u.role === 'admin' ? 'bg-[#F0B90B]/20 text-[#F0B90B]' : 'bg-gray-800 text-gray-300'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#00C076]">${u.balance.toFixed(2)}</td>
                      <td className="py-3 px-4 font-bold text-white">${u.principalBalance.toFixed(2)}</td>
                      <td className="py-3 px-4 text-[#F0B90B]">${u.referralEarnings.toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${u.status === 'active' ? 'bg-[#00C076]/10 text-[#00C076]' : 'bg-[#CF304A]/10 text-[#CF304A]'}`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => setSelectedUserForAdjust(u)}
                          className="px-2 py-1 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded text-[11px]"
                        >
                          Adjust Balance
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleUserStatus(u.id, u.status)}
                            className={`px-2 py-1 rounded text-[11px] font-bold ${u.status === 'active' ? 'bg-[#CF304A]/10 text-[#CF304A] hover:bg-[#CF304A]/20' : 'bg-[#00C076]/10 text-[#00C076] hover:bg-[#00C076]/20'}`}
                          >
                            {u.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DEPOSITS MANAGEMENT */}
      {activeTab === 'deposits' && (
        <div className="space-y-4 font-mono">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white">All BEP-20 USDT Deposits</h3>
            <button
              onClick={() => handleExportData('deposits')}
              className="px-3 py-1.5 bg-[#161A1E] border border-gray-800 rounded-lg text-xs text-gray-300"
            >
              Export Deposits
            </button>
          </div>

          <div className="bg-[#161A1E] rounded-xl border border-gray-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Tx Hash</th>
                  <th className="py-3 px-4">Block / Conf</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {deposits.map((d) => (
                  <tr key={d.id} className="hover:bg-[#1E2329]">
                    <td className="py-3 px-4 text-gray-400">{new Date(d.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-white">@{d.username}</td>
                    <td className="py-3 px-4 font-bold text-[#00C076]">+${d.amount.toFixed(2)} USDT</td>
                    <td className="py-3 px-4">
                      <a href={`https://bscscan.com/tx/${d.txHash}`} target="_blank" rel="noreferrer" className="text-[#F0B90B] hover:underline flex items-center space-x-1">
                        <span>{d.txHash.slice(0, 8)}...</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-3 px-4 text-gray-400">#{d.blockNumber} ({d.confirmations} conf)</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${d.status === 'confirmed' ? 'bg-[#00C076]/10 text-[#00C076]' : 'bg-[#F0B90B]/10 text-[#F0B90B]'}`}>
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: WITHDRAWALS APPROVAL QUEUE */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-4 font-mono">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white">Withdrawal Approval & Processing Queue</h3>
            <button
              onClick={() => handleExportData('withdrawals')}
              className="px-3 py-1.5 bg-[#161A1E] border border-gray-800 rounded-lg text-xs text-gray-300"
            >
              Export Withdrawals
            </button>
          </div>

          <div className="bg-[#161A1E] rounded-xl border border-gray-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Net Payout</th>
                  <th className="py-3 px-4">Destination (BEP-20)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Approval Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {withdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-[#1E2329]">
                    <td className="py-3 px-4 text-gray-400">{new Date(w.requestedAt).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-white">@{w.username}</td>
                    <td className="py-3 px-4 font-bold text-gray-200">${w.amount.toFixed(2)} USDT</td>
                    <td className="py-3 px-4 font-bold text-[#00C076]">${w.netAmount.toFixed(2)} USDT</td>
                    <td className="py-3 px-4 text-gray-300 font-mono text-[11px]">
                      {w.walletAddress.slice(0, 6)}...{w.walletAddress.slice(-4)}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${w.status === 'completed' || w.status === 'sent' ? 'bg-[#00C076]/10 text-[#00C076]' : w.status === 'approved' ? 'bg-white/10 text-white' : w.status === 'pending' ? 'bg-[#F0B90B]/10 text-[#F0B90B]' : 'bg-[#CF304A]/10 text-[#CF304A]'}`}>
                        {w.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      {w.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleWithdrawalAction(w.id, 'approve')}
                            className="px-2.5 py-1 bg-[#00C076]/20 text-[#00C076] hover:bg-[#00C076]/30 rounded text-[11px] font-bold"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleWithdrawalAction(w.id, 'reject')}
                            className="px-2.5 py-1 bg-[#CF304A]/20 text-[#CF304A] hover:bg-[#CF304A]/30 rounded text-[11px] font-bold"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {w.status === 'approved' && (
                        <button
                          onClick={() => handleWithdrawalAction(w.id, 'complete')}
                          className="px-2.5 py-1 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] rounded text-[11px] font-bold"
                        >
                          Mark Sent & Generate BSC Tx
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: SUPPORT INQUIRIES & TICKETS */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4 font-mono">
          <h3 className="text-sm font-bold text-white">All User Inquiries & Support Tickets</h3>
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <div key={inq.id} className="bg-[#161A1E] p-5 rounded-xl border border-gray-800 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#0B0E11] text-[#F0B90B] mr-2">
                      {inq.category}
                    </span>
                    <span className="font-bold text-white text-sm">{inq.subject}</span>
                    <span className="text-xs text-gray-400 block mt-1">From: @{inq.username} ({inq.email}) • {new Date(inq.createdAt).toLocaleString()}</span>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${inq.status === 'resolved' ? 'bg-[#00C076]/10 text-[#00C076]' : 'bg-[#F0B90B]/10 text-[#F0B90B]'}`}>
                    {inq.status}
                  </span>
                </div>

                <div className="bg-[#0B0E11] p-3 rounded-xl border border-gray-800 text-xs text-gray-300 font-sans">
                  {inq.message}
                </div>

                {/* Replies Thread */}
                {inq.replies.length > 0 && (
                  <div className="space-y-2 pl-4 border-l-2 border-gray-800 text-xs font-sans">
                    {inq.replies.map((rep) => (
                      <div key={rep.id} className={`p-2.5 rounded-lg ${rep.sender === 'admin' ? 'bg-[#1E2329] text-[#F0B90B]' : 'bg-[#0B0E11] text-gray-300'}`}>
                        <div className="font-bold text-[11px] mb-0.5 font-mono">{rep.senderName} ({rep.sender}):</div>
                        <div>{rep.message}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Composer */}
                {replyInquiryId === inq.id ? (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={adminReplyText}
                      onChange={(e) => setAdminReplyText(e.target.value)}
                      placeholder="Type administrator reply..."
                      className="flex-1 bg-[#0B0E11] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F0B90B]"
                    />
                    <button
                      onClick={() => handleAdminReply(inq.id)}
                      className="px-4 py-2 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl text-xs"
                    >
                      Send
                    </button>
                    <button
                      onClick={() => setReplyInquiryId(null)}
                      className="px-3 py-2 bg-gray-800 text-gray-300 rounded-xl text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => { setReplyInquiryId(inq.id); setAdminReplyText(''); }}
                    className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg text-xs font-bold"
                  >
                    Reply to Ticket
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: SYSTEM SETTINGS */}
      {activeTab === 'settings' && settingsForm && (
        <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-6 font-mono max-w-2xl">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Settings className="w-5 h-5 text-[#F0B90B]" />
            <span>Configurable System Parameters</span>
          </h3>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 mb-1">Daily Yield Rate (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settingsForm.dailyEarningRate}
                  onChange={(e) => setSettingsForm({ ...settingsForm, dailyEarningRate: Number(e.target.value) })}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Daily Withdrawal Limit (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settingsForm.dailyWithdrawalLimit}
                  onChange={(e) => setSettingsForm({ ...settingsForm, dailyWithdrawalLimit: Number(e.target.value) })}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Referral Reward ($ USDT)</label>
                <input
                  type="number"
                  step="0.05"
                  value={settingsForm.referralReward}
                  onChange={(e) => setSettingsForm({ ...settingsForm, referralReward: Number(e.target.value) })}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Minimum Deposit (USDT)</label>
                <input
                  type="number"
                  step="1"
                  value={settingsForm.minDeposit}
                  onChange={(e) => setSettingsForm({ ...settingsForm, minDeposit: Number(e.target.value) })}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Minimum Withdrawal (USDT)</label>
                <input
                  type="number"
                  step="1"
                  value={settingsForm.minWithdrawal}
                  onChange={(e) => setSettingsForm({ ...settingsForm, minWithdrawal: Number(e.target.value) })}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Withdrawal Fee (USDT)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settingsForm.withdrawalFee}
                  onChange={(e) => setSettingsForm({ ...settingsForm, withdrawalFee: Number(e.target.value) })}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 mb-1">BEP-20 Receiving Address</label>
              <input
                type="text"
                value={settingsForm.receivingAddress}
                onChange={(e) => setSettingsForm({ ...settingsForm, receivingAddress: e.target.value })}
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
              />
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <input
                type="checkbox"
                id="maintMode"
                checked={settingsForm.maintenanceMode}
                onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })}
                className="rounded accent-[#F0B90B]"
              />
              <label htmlFor="maintMode" className="text-gray-300">
                Enable Global Maintenance Mode
              </label>
            </div>

            {settingsMsg && (
              <div className="p-3 bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl text-[#00C076] text-xs">
                {settingsMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-3 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl uppercase tracking-wide"
            >
              {savingSettings ? 'Saving...' : 'Save & Deploy Parameters'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 7: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="space-y-4 font-mono">
          <h3 className="text-sm font-bold text-white">Administrative Actions Audit Trail</h3>
          <div className="bg-[#161A1E] rounded-xl border border-gray-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#1E2329]">
                    <td className="py-3 px-4 text-gray-400">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-[#F0B90B]">@{log.adminUsername}</td>
                    <td className="py-3 px-4 font-bold text-white">{log.action}</td>
                    <td className="py-3 px-4 text-gray-300">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: GLOBAL TRANSACTIONS LEDGER */}
      {activeTab === 'transactions' && (
        <div className="space-y-4 font-mono">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white">All Platform Transactions ({transactions.length})</h3>
            <button
              onClick={() => handleExportData('transactions')}
              className="px-3 py-1.5 bg-[#161A1E] border border-gray-800 rounded-lg text-xs text-gray-300"
            >
              Export Transactions
            </button>
          </div>

          <div className="bg-[#161A1E] rounded-xl border border-gray-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#1E2329]">
                    <td className="py-3 px-4 text-gray-400">{new Date(tx.timestamp).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-white">@{tx.username}</td>
                    <td className="py-3 px-4 uppercase text-[#F0B90B]">{tx.type}</td>
                    <td className="py-3 px-4 font-bold text-[#00C076]">${tx.amount.toFixed(2)} USDT</td>
                    <td className="py-3 px-4 text-gray-300">{tx.description}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#00C076]/10 text-[#00C076]">
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Balance Adjustment Modal */}
      {selectedUserForAdjust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#161A1E] border border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-4 font-mono shadow-2xl">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="font-bold text-white">Adjust Balance: @{selectedUserForAdjust.username}</h3>
              <button onClick={() => setSelectedUserForAdjust(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAdjustBalance} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 mb-1">Available Balance Delta (+ / - USDT)</label>
                <input
                  type="number"
                  step="0.01"
                  value={balanceAdjustment}
                  onChange={(e) => setBalanceAdjustment(e.target.value)}
                  placeholder="e.g. 50 or -20"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Principal Balance Delta (+ / - USDT)</label>
                <input
                  type="number"
                  step="0.01"
                  value={principalAdjustment}
                  onChange={(e) => setPrincipalAdjustment(e.target.value)}
                  placeholder="e.g. 100 or -50"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1">Reason for Audit Log</label>
                <input
                  type="text"
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="e.g. Legitimate correction for manual deposit verification"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUserForAdjust(null)}
                  className="px-4 py-2 bg-gray-800 text-gray-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-4 py-2 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl"
                >
                  {adjusting ? 'Adjusting...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
