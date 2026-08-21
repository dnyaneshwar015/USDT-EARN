import React, { useState } from 'react';
import { SafeUser } from '../types';
import { api } from '../lib/api';
import {
  User,
  Shield,
  Key,
  Copy,
  CheckCircle2,
  Calendar,
  Mail,
  AtSign,
  AlertTriangle,
  Lock,
  Sparkles,
} from 'lucide-react';

interface Props {
  user: SafeUser;
  onProfileUpdated: (updatedUser: SafeUser) => void;
}

export function ProfileView({ user, onProfileUpdated }: Props) {
  const [fullName, setFullName] = useState(user.fullName);
  const [avatar, setAvatar] = useState(user.avatar);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const referralLink = `${window.location.origin}/?ref=${user.referralCode}`;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileSuccess(null);

    try {
      const res = await api.updateProfile({ fullName, avatar });
      setProfileSuccess('Profile details updated successfully.');
      onProfileUpdated(res.user);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setPasswordSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const copyRefLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const avatarPresets = [
    `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.username)}`,
    `https://api.dicebear.com/7.x/bottts/svg?seed=CryptoBull`,
    `https://api.dicebear.com/7.x/bottts/svg?seed=MiningMaster`,
    `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
    `https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80`,
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
          <div className="relative">
            <img
              src={avatar || user.avatar}
              alt={user.fullName}
              className="w-20 h-20 rounded-2xl border-2 border-[#F0B90B] object-cover bg-[#0B0E11] shadow-xl"
            />
            <span className="absolute -bottom-1 -right-1 p-1 bg-[#F0B90B] rounded-full text-[#0B0E11]">
              <Shield className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="text-center sm:text-left space-y-1">
            <div className="flex items-center justify-center sm:justify-start space-x-2">
              <h1 className="text-2xl font-bold text-white">{user.fullName}</h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-[#F0B90B]/10 text-[#F0B90B] border border-[#F0B90B]/30">
                {user.role === 'admin' ? 'Master Admin' : 'Verified Trader'}
              </span>
            </div>
            <p className="text-gray-400 text-xs font-mono">@{user.username} • {user.email}</p>
            <p className="text-[11px] text-gray-500 font-mono">
              Member since {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono">
        {/* Profile Details Edit */}
        <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-5">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <User className="w-4 h-4 text-[#F0B90B]" />
            <span>Profile Information</span>
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-300 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-1">Username (Immutable)</label>
              <div className="relative">
                <input
                  type="text"
                  value={user.username}
                  disabled
                  className="w-full bg-[#0B0E11]/60 border border-gray-800/60 rounded-xl px-3.5 py-2.5 text-gray-500 cursor-not-allowed"
                />
                <AtSign className="w-3.5 h-3.5 text-gray-600 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 mb-1">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full bg-[#0B0E11]/60 border border-gray-800/60 rounded-xl px-3.5 py-2.5 text-gray-500 cursor-not-allowed"
                />
                <Mail className="w-3.5 h-3.5 text-gray-600 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Avatar Selection</label>
              <div className="flex items-center space-x-2">
                {avatarPresets.map((preset, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setAvatar(preset)}
                    className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition-all ${
                      avatar === preset ? 'border-[#F0B90B] scale-105' : 'border-gray-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={preset} alt="Preset" className="w-full h-full object-cover bg-[#0B0E11]" />
                  </button>
                ))}
              </div>
            </div>

            {profileSuccess && (
              <div className="bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl p-3 text-[#00C076] text-[11px] flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#00C076]" />
                <span>{profileSuccess}</span>
              </div>
            )}

            {profileError && (
              <div className="bg-[#CF304A]/10 border border-[#CF304A]/30 rounded-xl p-3 text-[#CF304A] text-[11px] flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-[#CF304A]" />
                <span>{profileError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl text-xs uppercase tracking-wide transition-colors"
            >
              {savingProfile ? 'Saving Changes...' : 'Save Profile Details'}
            </button>
          </form>
        </div>

        {/* Security & Password Change */}
        <div className="bg-[#161A1E] rounded-xl p-6 border border-gray-800 shadow-xl space-y-5">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Key className="w-4 h-4 text-[#F0B90B]" />
            <span>Security & Password</span>
          </h3>

          <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-300 mb-1">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full bg-[#0B0E11] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#F0B90B]"
                required
              />
            </div>

            {passwordSuccess && (
              <div className="bg-[#00C076]/10 border border-[#00C076]/30 rounded-xl p-3 text-[#00C076] text-[11px] flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#00C076]" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div className="bg-[#CF304A]/10 border border-[#CF304A]/30 rounded-xl p-3 text-[#CF304A] text-[11px] flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-[#CF304A]" />
                <span>{passwordError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full py-2.5 bg-[#F0B90B] hover:bg-[#e0ac08] text-[#0B0E11] font-bold rounded-xl text-xs uppercase tracking-wide transition-colors"
            >
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>

          {/* Quick Partner Card */}
          <div className="bg-[#0B0E11] p-4 rounded-xl border border-gray-800 space-y-2 text-xs">
            <div className="flex justify-between items-center text-gray-400">
              <span>Your Referral Link:</span>
              <button
                onClick={copyRefLink}
                className="text-[#F0B90B] hover:underline flex items-center space-x-1 text-[11px]"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="text-[11px] text-gray-300 truncate bg-[#161A1E] p-2 rounded border border-gray-800">
              {referralLink}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
