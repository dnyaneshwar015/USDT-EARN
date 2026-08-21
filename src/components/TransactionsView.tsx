import { useState, useEffect, useMemo } from 'react';
import { TransactionItem } from '../types';
import { api } from '../lib/api';
import {
  FileText,
  Search,
  Download,
  ExternalLink,
  RefreshCw,
  TrendingDown,
  Gift,
  Flame,
  ShieldAlert,
  ArrowDownLeft,
} from 'lucide-react';

export function TransactionsView() {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  const fetchTransactions = async () => {
    try {
      const res = await api.getTransactions({
        type: filterType !== 'all' ? filterType : undefined,
        search: searchQuery || undefined,
      });
      setTransactions(res.transactions);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [filterType, searchQuery]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          t.description.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          (t.txHash && t.txHash.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [transactions, filterType, searchQuery]);

  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) return;
    const headers = ['ID', 'Date', 'Type', 'Amount', 'Status', 'Description', 'TxHash'];
    const rows = filteredTransactions.map((t) => [
      t.id,
      new Date(t.timestamp).toISOString(),
      t.type,
      t.amount,
      t.status,
      `"${t.description.replace(/"/g, '""')}"`,
      t.txHash || '',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `usdt_earn_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return <ArrowDownLeft className="w-4 h-4 text-[#00C076]" />;
      case 'withdrawal':
        return <TrendingDown className="w-4 h-4 text-[#CF304A]" />;
      case 'earning':
      case 'mining_reward':
        return <Flame className="w-4 h-4 text-[#F0B90B]" />;
      case 'referral':
        return <Gift className="w-4 h-4 text-[#00C076]" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center space-x-2">
            <FileText className="w-6 h-6 text-[#F0B90B]" />
            <span>Transaction Ledger</span>
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm mt-1">
            Complete, immutable audit trail of all deposits, mining yields, referral bonuses, and withdrawals.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-[#1E2329] hover:bg-gray-800 text-gray-200 border border-gray-800 rounded-xl font-mono text-xs font-semibold flex items-center space-x-2 transition-colors self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-[#F0B90B]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#161A1E] rounded-xl p-4 border border-gray-800 shadow-xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, hash, or description..."
            className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#F0B90B]"
          />
        </div>

        {/* Type Filter Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto text-xs font-mono">
          {[
            { id: 'all', label: 'All' },
            { id: 'deposit', label: 'Deposits' },
            { id: 'mining_reward', label: 'Mining Yield' },
            { id: 'earning', label: 'Earnings' },
            { id: 'referral', label: 'Referral' },
            { id: 'withdrawal', label: 'Withdrawals' },
            { id: 'admin_adjustment', label: 'Adjustments' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                filterType === tab.id
                  ? 'bg-[#F0B90B] text-[#0B0E11] font-bold shadow'
                  : 'bg-[#0B0E11] text-gray-400 hover:text-white border border-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-[#161A1E] rounded-xl border border-gray-800 shadow-xl overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-gray-500 font-mono text-xs flex justify-center items-center space-x-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Loading transactions...</span>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-12 text-center text-gray-500 font-mono text-xs">
            No transactions found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0B0E11] text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Tx Hash</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {filteredTransactions.map((tx) => {
                  const isPositive = ['deposit', 'earning', 'mining_reward', 'referral'].includes(tx.type) || (tx.type === 'admin_adjustment' && tx.amount >= 0);
                  return (
                    <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-2">
                          <div className="p-1.5 rounded-lg bg-[#0B0E11] border border-gray-800">
                            {getTypeIcon(tx.type)}
                          </div>
                          <span className="capitalize text-white font-medium">{tx.type.replace('_', ' ')}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-400">
                        {new Date(tx.timestamp).toLocaleDateString()} {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3.5 px-4 text-gray-200 max-w-xs truncate">
                        {tx.description}
                      </td>
                      <td className={`py-3.5 px-4 font-bold text-sm ${isPositive ? 'text-[#00C076]' : 'text-[#CF304A]'}`}>
                        {isPositive ? '+' : '-'}${Math.abs(tx.amount).toFixed(2)} USDT
                      </td>
                      <td className="py-3.5 px-4">
                        {tx.txHash ? (
                          <a
                            href={`https://bscscan.com/tx/${tx.txHash}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#F0B90B] hover:underline flex items-center space-x-1"
                          >
                            <span>{tx.txHash.slice(0, 6)}...{tx.txHash.slice(-4)}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            tx.status === 'completed'
                              ? 'bg-[#00C076]/10 text-[#00C076] border border-[#00C076]/30'
                              : tx.status === 'pending'
                              ? 'bg-[#F0B90B]/10 text-[#F0B90B] border border-[#F0B90B]/30'
                              : 'bg-[#CF304A]/10 text-[#CF304A] border border-[#CF304A]/30'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedTx(tx)}
                          className="px-2.5 py-1 rounded bg-[#0B0E11] hover:bg-gray-800 border border-gray-800 text-[11px] text-gray-300 transition-colors"
                        >
                          Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Detail Receipt Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#161A1E] border border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-5 font-mono shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <FileText className="w-4 h-4 text-[#F0B90B]" />
                <span>Transaction Receipt</span>
              </h3>
              <button
                onClick={() => setSelectedTx(null)}
                className="text-gray-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-gray-400">
                <span>Transaction ID:</span>
                <span className="text-white font-bold">{selectedTx.id}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Timestamp:</span>
                <span className="text-white">{new Date(selectedTx.timestamp).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Category:</span>
                <span className="text-[#F0B90B] uppercase">{selectedTx.type}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Amount:</span>
                <span className="text-[#00C076] font-bold text-sm">${selectedTx.amount.toFixed(2)} USDT</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Status:</span>
                <span className="text-[#00C076] uppercase font-bold">{selectedTx.status}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Description:</span>
                <span className="text-gray-200 text-right">{selectedTx.description}</span>
              </div>

              {selectedTx.txHash && (
                <div className="border-t border-gray-800 pt-3 space-y-1">
                  <span className="text-gray-400 block">Blockchain Transaction Hash:</span>
                  <div className="bg-[#0B0E11] p-2 rounded text-[11px] break-all text-[#F0B90B]">
                    {selectedTx.txHash}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedTx(null)}
              className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
