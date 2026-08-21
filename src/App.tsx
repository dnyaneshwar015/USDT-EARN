import { useState, useEffect } from 'react';
import { SafeUser, DashboardStats } from './types';
import { api } from './lib/api';

// Components
import { TickerBar } from './components/TickerBar';
import { MarketCards } from './components/MarketCards';
import { TradingChart } from './components/TradingChart';
import { Mining3DScene } from './components/Mining3DScene';
import { DepositView } from './components/DepositView';
import { MiningView } from './components/MiningView';
import { WithdrawView } from './components/WithdrawView';
import { EarningsView } from './components/EarningsView';
import { ReferralView } from './components/ReferralView';
import { TransactionsView } from './components/TransactionsView';
import { InquiryView } from './components/InquiryView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';

// Icons
import {
  Shield,
  Layers,
  TrendingUp,
  ArrowDownCircle,
  ArrowUpCircle,
  Cpu,
  Users,
  FileText,
  MessageSquare,
  User as UserIcon,
  LogOut,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Menu,
  X,
  Activity,
  AlertTriangle,
  Zap,
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Active View Navigation
  const [currentTab, setCurrentTab] = useState<
    'home' | 'deposit' | 'mining' | 'earnings' | 'withdraw' | 'referrals' | 'transactions' | 'inquiry' | 'profile' | 'admin'
  >('home');

  // Auth Modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [refCodeParam, setRefCodeParam] = useState('');

  // Mobile menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Check URL params on initial mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      setRefCodeParam(ref);
      setAuthMode('register');
      setAuthModalOpen(true);
    }
  }, []);

  // Fetch initial profile & stats
  const refreshUserData = async () => {
    try {
      const userRes = await api.getMe();
      if (userRes && userRes.user) {
        setCurrentUser(userRes.user);
      } else {
        setCurrentUser(null);
      }
    } catch {
      setCurrentUser(null);
    } finally {
      setLoadingUser(false);
    }

    try {
      const statsRes = await api.getDashboardStats();
      if (statsRes) {
        setStats(statsRes);
      }
    } catch {
      // Graceful fallback for initial stats load
    }
  };

  useEffect(() => {
    refreshUserData();
  }, []);

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setCurrentTab('home');
    setProfileDropdownOpen(false);
  };

  const navigateTo = (tab: typeof currentTab) => {
    setCurrentTab(tab);
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0E11] text-gray-300 flex flex-col selection:bg-[#F0B90B] selection:text-[#0B0E11] font-sans">
      {/* 1. Live Market Ticker Bar */}
      <TickerBar />

      {/* 2. Primary Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#161A1E] border-b border-gray-800 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center space-x-6">
            <button
              onClick={() => navigateTo('home')}
              className="flex items-center space-x-2.5 group text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-[#F0B90B] flex items-center justify-center text-[#0B0E11] font-black text-sm shadow-md font-mono group-hover:scale-105 transition-transform">
                $
              </div>
              <div>
                <span className="font-black text-lg text-white tracking-tighter flex items-center">
                  USDT<span className="text-[#F0B90B]">_EARN</span>
                </span>
                <span className="text-[9px] text-gray-500 font-mono block -mt-1 uppercase tracking-widest font-bold">
                  BEP-20 Staking Protocol
                </span>
              </div>
            </button>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center space-x-1 font-mono text-xs">
              <button
                onClick={() => navigateTo('home')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'home'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'home' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => navigateTo('deposit')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'deposit'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'deposit' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Deposit Funds</span>
              </button>
              <button
                onClick={() => navigateTo('mining')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'mining'
                    ? 'bg-white/5 text-[#00C076] font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'mining' && <div className="w-1.5 h-1.5 bg-[#00C076] rounded-full"></div>}
                <Cpu className="w-3.5 h-3.5" />
                <span>Daily Mining</span>
              </button>
              <button
                onClick={() => navigateTo('earnings')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'earnings'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'earnings' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Yield (1.5%)</span>
              </button>
              <button
                onClick={() => navigateTo('withdraw')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'withdraw'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'withdraw' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Withdrawals</span>
              </button>
              <button
                onClick={() => navigateTo('referrals')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'referrals'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'referrals' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Referral System</span>
              </button>
              <button
                onClick={() => navigateTo('transactions')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'transactions'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'transactions' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Ledger</span>
              </button>
              <button
                onClick={() => navigateTo('inquiry')}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  currentTab === 'inquiry'
                    ? 'bg-white/5 text-white font-bold'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {currentTab === 'inquiry' && <div className="w-1.5 h-1.5 bg-[#F0B90B] rounded-full"></div>}
                <span>Support</span>
              </button>
              {currentUser?.role === 'admin' && (
                <button
                  onClick={() => navigateTo('admin')}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                    currentTab === 'admin'
                      ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/40'
                      : 'text-purple-400 hover:bg-purple-500/10 hover:text-purple-300 font-bold'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              )}
            </nav>
          </div>

          {/* Right Header: Balances / Profile / Auth Controls */}
          <div className="flex items-center space-x-3 font-mono">
            {/* Live Network Pill */}
            <div className="hidden lg:flex items-center space-x-1.5 px-3 py-1 bg-[#0B0E11] border border-gray-800 rounded-full text-[11px] text-gray-300">
              <span className="w-2 h-2 rounded-full bg-[#00C076] animate-pulse"></span>
              <span className="text-gray-500">BSC</span>
              <span className="text-[#00C076] font-bold">BEP-20</span>
            </div>

            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center space-x-2.5 p-1.5 pl-3 bg-[#0B0E11] hover:bg-[#1E2329] border border-gray-800 rounded-xl transition-all"
                >
                  <div className="text-right hidden sm:block">
                    <div className="text-xs font-bold text-white">${currentUser.balance.toFixed(2)} USDT</div>
                    <div className="text-[10px] text-[#00C076]">Principal: ${currentUser.principalBalance.toFixed(2)}</div>
                  </div>
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.username}
                    className="w-8 h-8 rounded-lg object-cover bg-[#1E2329] border border-gray-700"
                  />
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {/* Dropdown Menu */}
                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#161A1E] border border-gray-800 rounded-xl shadow-2xl p-2 z-50 text-xs space-y-1">
                    <div className="px-3 py-2 border-b border-gray-800 mb-1">
                      <div className="font-bold text-white">@{currentUser.username}</div>
                      <div className="text-[10px] text-gray-500 truncate">{currentUser.email}</div>
                    </div>
                    <button
                      onClick={() => navigateTo('profile')}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center space-x-2 text-gray-300"
                    >
                      <UserIcon className="w-4 h-4 text-[#F0B90B]" />
                      <span>Profile & Security</span>
                    </button>
                    <button
                      onClick={() => navigateTo('transactions')}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 flex items-center space-x-2 text-gray-300"
                    >
                      <FileText className="w-4 h-4 text-gray-400" />
                      <span>Ledger & History</span>
                    </button>
                    {currentUser.role === 'admin' && (
                      <button
                        onClick={() => navigateTo('admin')}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-purple-950/40 flex items-center space-x-2 text-purple-400 font-bold"
                      >
                        <Shield className="w-4 h-4" />
                        <span>Master Admin Suite</span>
                      </button>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#CF304A]/20 flex items-center space-x-2 text-[#CF304A] border-t border-gray-800 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2 text-xs">
                <button
                  onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                  className="px-3.5 py-2 text-gray-300 hover:text-white font-bold transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => { setAuthMode('register'); setAuthModalOpen(true); }}
                  className="px-4 py-2 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-lg shadow-md uppercase tracking-wide transition-all"
                >
                  Get Started
                </button>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 md:hidden text-gray-400 hover:text-white rounded-lg bg-[#0B0E11] border border-gray-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#161A1E] border-b border-gray-800 px-4 py-4 space-y-2 font-mono text-xs">
            <button
              onClick={() => navigateTo('home')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Dashboard
            </button>
            <button
              onClick={() => navigateTo('deposit')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Deposit Funds
            </button>
            <button
              onClick={() => navigateTo('mining')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 flex items-center justify-between"
            >
              <span>Daily Mining</span>
              <span className="px-1.5 py-0.5 rounded bg-[#00C076]/10 text-[#00C076] text-[10px]">Active</span>
            </button>
            <button
              onClick={() => navigateTo('earnings')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Yield & Projections
            </button>
            <button
              onClick={() => navigateTo('withdraw')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Withdrawals
            </button>
            <button
              onClick={() => navigateTo('referrals')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Referral System
            </button>
            <button
              onClick={() => navigateTo('transactions')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Transaction Ledger
            </button>
            <button
              onClick={() => navigateTo('inquiry')}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5"
            >
              Support Tickets
            </button>
            {currentUser?.role === 'admin' && (
              <button
                onClick={() => navigateTo('admin')}
                className="w-full text-left px-3 py-2 rounded-lg text-purple-400 font-bold hover:bg-white/5"
              >
                Admin Suite
              </button>
            )}
          </div>
        )}
      </header>

      {/* 3. Main Body Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* VIEW ROUTING */}
        {currentTab === 'home' && (
          <div className="space-y-6">
            {/* 4-Column Sleek Metrics Grid matching Theme Design */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
              {/* Card 1: Total Available Balance */}
              <div className="bg-[#1E2329] border border-gray-800 p-4 sm:p-5 rounded-xl shadow-lg relative overflow-hidden">
                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Total Balance</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  {(currentUser?.balance || 0).toFixed(2)} <span className="text-xs text-gray-500 font-normal ml-1">USDT</span>
                </h2>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <div className="flex items-center text-[#00C076]">
                    <span className="mr-1 font-bold">+2.4%</span>
                    <span className="text-gray-500">from yesterday</span>
                  </div>
                  <button
                    onClick={() => navigateTo('withdraw')}
                    className="text-[#F0B90B] hover:text-[#f8d33a] font-bold"
                  >
                    Withdraw →
                  </button>
                </div>
              </div>

              {/* Card 2: Today's Earnings */}
              <div className="bg-[#1E2329] border border-gray-800 p-4 sm:p-5 rounded-xl shadow-lg relative overflow-hidden">
                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Today's Earnings</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#00C076] mt-1">
                  +{(((currentUser?.principalBalance || 0) * (stats?.dailyEarningRate || 1.5)) / 100).toFixed(2)}{' '}
                  <span className="text-xs text-gray-500 font-normal ml-1">USDT</span>
                </h2>
                <div className="mt-2 flex items-center justify-between text-[10px] text-gray-400">
                  <div>
                    <span className="mr-1 text-gray-500">Mining Rate:</span>
                    <span className="text-white font-bold">{stats?.dailyEarningRate || 1.5}%</span>
                  </div>
                  <span className="text-gray-500">Staked: ${(currentUser?.principalBalance || 0).toFixed(0)}</span>
                </div>
              </div>

              {/* Card 3: Referral Bonus */}
              <div className="bg-[#1E2329] border border-gray-800 p-4 sm:p-5 rounded-xl shadow-lg relative overflow-hidden">
                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Referral Bonus</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  {(currentUser?.referralEarnings || 0).toFixed(2)} <span className="text-xs text-gray-500 font-normal ml-1">USDT</span>
                </h2>
                <div className="mt-2 flex items-center justify-between text-[10px] text-gray-400">
                  <div>
                    <span className="mr-1 text-gray-500">Harvested:</span>
                    <span className="text-[#00C076] font-bold">${(currentUser?.totalEarnings || 0).toFixed(2)}</span>
                  </div>
                  <button
                    onClick={() => navigateTo('referrals')}
                    className="text-[#F0B90B] hover:text-[#f8d33a] font-bold"
                  >
                    View Ref →
                  </button>
                </div>
              </div>

              {/* Card 4: Fast Deposit Gold Banner matching Theme */}
              <div
                onClick={() => navigateTo('deposit')}
                className="bg-[#F0B90B] p-4 sm:p-5 rounded-xl flex flex-col justify-between cursor-pointer group shadow-lg hover:bg-[#e0ac08] transition-all"
              >
                <p className="text-[10px] text-[#0B0E11] uppercase font-bold tracking-widest">Fast Deposit</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-lg font-bold text-[#0B0E11]">BEP-20 (USDT)</span>
                  <div className="w-8 h-8 bg-black/10 rounded-full flex items-center justify-center text-[#0B0E11] font-bold text-sm group-hover:translate-x-1 transition-transform">
                    →
                  </div>
                </div>
                <p className="text-[10px] text-[#0B0E11]/80 mt-1 font-semibold">15 Block Instant Verification</p>
              </div>
            </div>

            {/* Quick Action Bar */}
            <div className="bg-[#161A1E] rounded-xl p-4 sm:p-5 border border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
              <div className="flex items-center space-x-3 text-xs">
                <div className="w-10 h-10 rounded-lg bg-[#00C076]/10 border border-[#00C076]/30 flex items-center justify-center text-[#00C076] flex-shrink-0">
                  <Activity className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Automated Yield Protocol Online</div>
                  <div className="text-gray-500 text-[11px]">Next epoch distributions compile directly on BNB Smart Chain.</div>
                </div>
              </div>

              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <button
                  onClick={() => navigateTo('deposit')}
                  className="flex-1 sm:flex-none px-5 py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-lg text-xs uppercase tracking-wider transition-all shadow flex items-center justify-center space-x-1.5"
                >
                  <ArrowDownCircle className="w-4 h-4" />
                  <span>Deposit USDT</span>
                </button>
                <button
                  onClick={() => navigateTo('mining')}
                  className="flex-1 sm:flex-none px-5 py-2.5 bg-[#1E2329] hover:bg-[#2B313A] text-white border border-gray-700 font-bold rounded-lg text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5"
                >
                  <Cpu className="w-4 h-4 text-[#00C076]" />
                  <span>3D Mining Rig</span>
                </button>
              </div>
            </div>

            {/* Interactive Trading Chart */}
            <TradingChart />

            {/* Live Buy/Sell Margin Cards & Order Book Simulation */}
            <MarketCards />

            {/* 3D Mining Rig Teaser Section */}
            <div className="bg-[#161A1E] rounded-xl p-6 sm:p-8 border border-gray-800 shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#00C076]/10 border border-[#00C076]/30 text-[#00C076] text-xs font-semibold mb-2 font-mono">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>3D WEBGL MINING MATRIX</span>
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Daily ASIC Rig Simulation</h3>
                  <p className="text-gray-400 text-xs sm:text-sm mt-1">
                    Visual telemetry monitor rendering real-time ASIC node performance and yield accumulation.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('mining')}
                  className="px-6 py-3 bg-[#00C076] hover:bg-[#00ab69] text-white font-bold font-mono rounded-lg text-xs uppercase tracking-wide transition-all shadow-lg self-start sm:self-auto"
                >
                  Open Full Mining Suite →
                </button>
              </div>

              <Mining3DScene miningActive={true} hashRate={currentUser?.miningHashRate || 485.2} />
            </div>
          </div>
        )}

        {currentTab === 'deposit' && (
          currentUser ? (
            <DepositView user={currentUser} stats={stats} onDepositSuccess={refreshUserData} />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <AlertTriangle className="w-12 h-12 text-[#F0B90B] mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Please sign in to access your unique BEP-20 deposit address.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#F0B90B] text-[#0B0E11] font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'mining' && (
          currentUser ? (
            <MiningView user={currentUser} stats={stats} onClaimSuccess={refreshUserData} />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <Cpu className="w-12 h-12 text-[#00C076] mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Sign in to initialize and claim daily 3D mining rig rewards.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#00C076] text-white font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'earnings' && (
          currentUser ? (
            <EarningsView
              user={currentUser}
              stats={stats}
              onNavigateToDeposit={() => navigateTo('deposit')}
              onNavigateToMining={() => navigateTo('mining')}
            />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <TrendingUp className="w-12 h-12 text-[#00C076] mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Sign in to view your personalized yield projections.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#00C076] text-white font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'withdraw' && (
          currentUser ? (
            <WithdrawView user={currentUser} stats={stats} onWithdrawSuccess={refreshUserData} />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <ArrowUpCircle className="w-12 h-12 text-[#CF304A] mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Sign in to submit secure BEP-20 withdrawal requests.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#CF304A] text-white font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'referrals' && (
          currentUser ? (
            <ReferralView user={currentUser} />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <Users className="w-12 h-12 text-[#F0B90B] mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Sign in to generate your unique referral partner code.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#F0B90B] text-[#0B0E11] font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'transactions' && (
          currentUser ? (
            <TransactionsView />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <FileText className="w-12 h-12 text-gray-400 mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Sign in to view your complete transaction ledger.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#F0B90B] text-[#0B0E11] font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'inquiry' && (
          currentUser ? (
            <InquiryView user={currentUser} />
          ) : (
            <div className="text-center py-16 space-y-4 font-mono bg-[#161A1E] border border-gray-800 rounded-xl p-8">
              <MessageSquare className="w-12 h-12 text-[#00C076] mx-auto" />
              <h2 className="text-lg font-bold text-white">Authentication Required</h2>
              <p className="text-gray-400 text-xs">Sign in to communicate with our customer support administrators.</p>
              <button
                onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                className="px-6 py-2.5 bg-[#00C076] text-white font-bold rounded-lg text-xs uppercase"
              >
                Sign In Now
              </button>
            </div>
          )
        )}

        {currentTab === 'profile' && currentUser && (
          <ProfileView user={currentUser} onProfileUpdated={(u) => setCurrentUser(u)} />
        )}

        {currentTab === 'admin' && currentUser?.role === 'admin' && (
          <AdminDashboard currentUser={currentUser} />
        )}
      </main>

      {/* 4. Global Compliance & Infrastructure Footer */}
      <footer className="bg-[#161A1E] border-t border-gray-800 text-xs font-mono text-gray-500 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#F0B90B] text-[#0B0E11] font-black flex items-center justify-center text-xs">
                $
              </div>
              <span className="font-bold text-white text-sm">USDT_EARN PROTOCOL</span>
            </div>

            <div className="flex flex-wrap gap-4 text-[11px] text-gray-400">
              <span className="flex items-center space-x-1">
                <Shield className="w-3.5 h-3.5 text-[#00C076]" />
                <span>SSL Encrypted</span>
              </span>
              <span className="flex items-center space-x-1">
                <Activity className="w-3.5 h-3.5 text-[#F0B90B]" />
                <span>BSC Mainnet Relayer</span>
              </span>
              <span className="flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-[#00C076]" />
                <span>Server-Authoritative Ledger</span>
              </span>
            </div>
          </div>

          <div className="border-t border-gray-800/80 pt-4 text-[10px] leading-relaxed space-y-2 text-gray-500">
            <p>
              <strong>Financial & Risk Disclosure:</strong> USDT_EARN operates exclusively with USDT (BEP-20) on BNB Smart Chain. 
              Cryptocurrency token values and blockchain transactions carry inherent digital asset risks. Platform yield calculations 
              and 3D mining visual scenes are algorithmic representations governed by platform parameters. Transactions submitted to the blockchain cannot be reversed once finalized.
            </p>
            <div className="flex flex-col sm:flex-row justify-between text-gray-600 pt-2 border-t border-gray-800/60">
              <span>© 2026 USDT_EARN. All rights reserved.</span>
              <span>BNB Smart Chain Network: Chain ID 56 • USDT Contract: 0x55d398326f99059ff775485246999027b3197955</span>
            </div>
          </div>
        </div>
      </footer>

      {/* 5. Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          refreshUserData();
        }}
        initialMode={authMode}
        initialRefCode={refCodeParam}
      />
    </div>
  );
}
