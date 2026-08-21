import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { SafeUser } from '../types';
import {
  Lock,
  Mail,
  User,
  Shield,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
  Flame,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: SafeUser) => void;
  initialMode?: 'login' | 'register';
  initialRefCode?: string;
}

export function AuthModal({
  isOpen,
  onClose,
  onAuthSuccess,
  initialMode = 'login',
  initialRefCode = '',
}: Props) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);

  // Form states
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialRefCode);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialRefCode) {
      setReferralCode(initialRefCode);
      setMode('register');
    }
  }, [initialRefCode]);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessMsg(null);
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  // Calculate password strength
  const getPasswordStrength = () => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 6) score += 25;
    if (password.length >= 10) score += 25;
    if (/[0-9]/.test(password)) score += 25;
    if (/[^a-zA-Z0-9]/.test(password)) score += 25;
    return score;
  };

  const strength = getPasswordStrength();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(username, password);
        onAuthSuccess(res.user);
        onClose();
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }

        const res = await api.register({
          fullName,
          username,
          email,
          password,
          referralCode: referralCode.trim() || undefined,
        });

        onAuthSuccess(res.user);
        onClose();
      } else {
        // Forgot password simulation
        setSuccessMsg(`If an account exists for ${email || username}, password reset instructions have been dispatched.`);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Fast-Login helpers
  const handleQuickDemoLogin = async (role: 'user' | 'admin') => {
    setLoading(true);
    setError(null);
    try {
      const u = role === 'admin' ? 'nacount884@gmail.com' : 'cryptovance';
      const p = role === 'admin' ? 'Qwerty@#$4545' : 'trader123';
      const res = await api.login(u, p);
      onAuthSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#161A1E] border border-gray-800 rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6 relative font-mono overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0B90B] flex items-center justify-center text-[#0B0E11] font-bold text-lg">
              $
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wider">USDT_EARN</h2>
              <span className="text-[10px] text-gray-400 block font-sans">Institutional BEP-20 Staking</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center transition-colors text-sm"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-2 bg-[#0B0E11] p-1 rounded-xl border border-gray-800 text-xs">
            <button
              onClick={() => { setMode('login'); setError(null); }}
              className={`py-2 rounded-lg font-bold transition-all ${
                mode === 'login'
                  ? 'bg-[#F0B90B] text-[#0B0E11] shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode('register'); setError(null); }}
              className={`py-2 rounded-lg font-bold transition-all ${
                mode === 'register'
                  ? 'bg-[#F0B90B] text-[#0B0E11] shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Quick Demo Logins */}
        {mode === 'login' && (
          <div className="bg-[#0B0E11] p-3 rounded-xl border border-gray-800 space-y-2">
            <span className="text-[10px] text-gray-400 uppercase tracking-wider block text-center font-bold">
              ⚡ Instant Demo Credentials
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('user')}
                className="px-2.5 py-1.5 bg-[#00C076]/10 hover:bg-[#00C076]/20 text-[#00C076] border border-[#00C076]/30 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                <span>Demo Trader</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('admin')}
                className="px-2.5 py-1.5 bg-[#F0B90B]/10 hover:bg-[#F0B90B]/20 text-[#F0B90B] border border-[#F0B90B]/30 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors"
              >
                <Shield className="w-3 h-3" />
                <span>Master Admin</span>
              </button>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {mode === 'register' && (
            <div>
              <label className="block text-gray-300 mb-1">Full Legal Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Satoshi Nakamoto"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white pl-9 focus:outline-none focus:border-[#F0B90B]"
                  required
                />
                <User className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-gray-300 mb-1">
                {mode === 'register' ? 'Choose Username' : 'Username or Email'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={mode === 'register' ? 'trader_pro' : 'username or email'}
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white pl-9 focus:outline-none focus:border-[#F0B90B]"
                  required
                />
                <User className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-gray-300 mb-1">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@crypto.com"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white pl-9 focus:outline-none focus:border-[#F0B90B]"
                  required
                />
                <Mail className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          {mode === 'forgot' && (
            <div>
              <label className="block text-gray-300 mb-1">Account Email / Username</label>
              <div className="relative">
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered email or username"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white pl-9 focus:outline-none focus:border-[#F0B90B]"
                  required
                />
                <Mail className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-gray-300">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(null); }}
                    className="text-[11px] text-gray-400 hover:text-[#F0B90B]"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white pl-9 pr-9 focus:outline-none focus:border-[#F0B90B]"
                  required
                />
                <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-500 hover:text-gray-300 absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {mode === 'register' && password && (
                <div className="mt-2 space-y-1">
                  <div className="w-full bg-[#0B0E11] h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        strength <= 25
                          ? 'bg-[#CF304A] w-1/4'
                          : strength <= 50
                          ? 'bg-[#F0B90B] w-2/4'
                          : strength <= 70
                          ? 'bg-blue-400 w-3/4'
                          : 'bg-[#00C076] w-full'
                      }`}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-gray-500">
                    <span>Strength: {strength >= 75 ? 'Strong' : strength >= 50 ? 'Medium' : 'Weak'}</span>
                    <span>Min 6 chars</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-gray-300 mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white pl-9 focus:outline-none focus:border-[#F0B90B]"
                  required
                />
                <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-gray-300 mb-1">
                Referral Code <span className="text-gray-500">(Optional)</span>
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="e.g. REF-123456"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-bold text-[#F0B90B] focus:outline-none focus:border-[#F0B90B]"
              />
            </div>
          )}

          {error && (
            <div className="bg-[#CF304A]/10 border border-[#CF304A]/30 rounded-xl p-3 text-[#CF304A] text-[11px] flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-[#CF304A] flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl p-3 text-[#00C076] text-[11px] flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 text-[#00C076] flex-shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl uppercase tracking-wider text-xs shadow-lg transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <span>
              {loading
                ? 'Validating Gateway...'
                : mode === 'login'
                ? 'Sign In to Dashboard'
                : mode === 'register'
                ? 'Complete Registration'
                : 'Send Reset Link'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className="w-full text-center text-xs text-gray-400 hover:text-white pt-2 block"
            >
              ← Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
