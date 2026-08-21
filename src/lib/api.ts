import {
  SafeUser,
  DashboardStats,
  DepositItem,
  WithdrawalItem,
  TransactionItem,
  InquiryItem,
  ReferralItem,
  NotificationItem,
  SystemSettings,
  MarketPrice,
} from '../types';

const TOKEN_KEY = 'usdt_earn_jwt_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const api = {
  getToken,
  setToken,
  clearToken,
  logout: clearToken,
  request,

  // Auth
  async login(login: string, password: string) {
    const res = await request<{ token: string; user: SafeUser; message: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    });
    setToken(res.token);
    return res;
  },

  async register(data: { fullName: string; username: string; email: string; password: string; referralCode?: string }) {
    const res = await request<{ token: string; user: SafeUser; message: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setToken(res.token);
    return res;
  },

  async forgotPassword(email: string) {
    return request<{ message: string; tempPassword?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async getMe(): Promise<{ user: SafeUser | null; settings?: SystemSettings }> {
    const token = getToken();
    if (!token) {
      return { user: null };
    }
    try {
      return await request<{ user: SafeUser; settings: SystemSettings }>('/api/auth/me');
    } catch {
      clearToken();
      return { user: null };
    }
  },

  async updateProfile(data: { fullName?: string; avatar?: string }) {
    return request<{ user: SafeUser; message: string }>('/api/auth/update-profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // Dashboard & Stats
  async getDashboardStats(): Promise<DashboardStats> {
    return request<DashboardStats>('/api/dashboard/stats');
  },

  async getStats(): Promise<{ stats: DashboardStats }> {
    const res = await request<DashboardStats>('/api/dashboard/stats');
    return { stats: res };
  },

  // Deposits
  async getDepositInfo() {
    return request<{
      receivingAddress: string;
      tokenContract: string;
      network: string;
      minDeposit: number;
      requiredConfirmations: number;
      depositStatus: string;
    }>('/api/deposit/info');
  },

  async submitDeposit(txHash: string, claimedAmount?: number) {
    return request<{ message: string; deposit: DepositItem; verified: boolean; amount: number; confirmations: number }>(
      '/api/deposit/submit',
      {
        method: 'POST',
        body: JSON.stringify({ txHash, claimedAmount }),
      }
    );
  },

  async generateTestTxHash() {
    return request<{ txHash: string }>('/api/deposit/test-generate-hash', {
      method: 'POST',
    });
  },

  async getDeposits() {
    return request<{ deposits: DepositItem[] }>('/api/deposits');
  },

  // Mining & Earnings
  async claimMining() {
    return request<{ earned: number; availableEarnings: number; balance: number; message: string }>(
      '/api/earnings/claim-mining',
      { method: 'POST' }
    );
  },

  // Withdrawals
  async requestWithdrawal(data: { amount: number; walletAddress: string; securityPassword: string }) {
    return request<{ message: string; withdrawal: WithdrawalItem; remainingBalance: number }>(
      '/api/withdraw/request',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  },

  async getWithdrawals() {
    return request<{ withdrawals: WithdrawalItem[] }>('/api/withdrawals');
  },

  // Referrals
  async getReferrals() {
    return request<{
      referrals: ReferralItem[];
      referralCode: string;
      referralLink: string;
      totalReferrals: number;
      qualifiedReferrals: number;
      referralEarnings: number;
      rewardPerReferral: number;
    }>('/api/referrals');
  },

  // Inquiries & Support
  async getInquiries() {
    return request<{ inquiries: InquiryItem[] }>('/api/inquiries');
  },

  async createInquiry(data: { subject: string; category: string; message: string; attachmentUrl?: string }) {
    return request<{ message: string; inquiry: InquiryItem }>('/api/inquiries/create', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async replyInquiry(inquiryId: string, message: string) {
    return request<{ message: string; inquiry: InquiryItem }>(`/api/inquiries/${inquiryId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  // Transactions
  async getTransactions(params?: { type?: string; search?: string }) {
    const query = new URLSearchParams();
    if (params?.type) query.append('type', params.type);
    if (params?.search) query.append('search', params.search);
    return request<{ transactions: TransactionItem[] }>(`/api/transactions?${query.toString()}`);
  },

  // Notifications
  async getNotifications() {
    return request<{ notifications: NotificationItem[] }>('/api/notifications');
  },

  async markNotificationRead(id: string) {
    return request<{ success: boolean }>(`/api/notifications/${id}/read`, { method: 'POST' });
  },

  async markAllNotificationsRead() {
    return request<{ success: boolean }>('/api/notifications/read-all', { method: 'POST' });
  },

  // Market Ticker
  async getMarketPrices() {
    return request<{ prices: Record<string, MarketPrice>; source: string; timestamp: string }>('/api/market/ticker');
  },

  // Admin APIs
  async getAdminOverview() {
    return request<{
      totalUsers: number;
      activeUsers: number;
      totalDeposits: number;
      totalWithdrawals: number;
      pendingWithdrawalsCount: number;
      pendingWithdrawalsAmount: number;
      openInquiriesCount: number;
      totalEarningsDistributed: number;
      systemSettings: SystemSettings;
    }>('/api/admin/overview');
  },

  async getAdminUsers(params?: { search?: string; status?: string }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    return request<{ users: SafeUser[] }>(`/api/admin/users?${query.toString()}`);
  },

  async setAdminUserStatus(userId: string, status: 'active' | 'suspended') {
    return request<{ message: string; status: string }>(`/api/admin/users/${userId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async adjustUserBalance(userId: string, data: { balanceAdjustment: number; principalAdjustment: number; reason: string }) {
    return request<{ message: string; newBalance: number; newPrincipal: number }>(`/api/admin/users/${userId}/adjust-balance`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAdminDeposits() {
    return request<{ deposits: DepositItem[] }>('/api/admin/deposits');
  },

  async updateAdminDepositStatus(depositId: string, status: string, note?: string) {
    return request<{ message: string; deposit: DepositItem }>(`/api/admin/deposits/${depositId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, note }),
    });
  },

  async getAdminWithdrawals() {
    return request<{ withdrawals: WithdrawalItem[] }>('/api/admin/withdrawals');
  },

  async processAdminWithdrawal(withdrawalId: string, action: 'approve' | 'reject' | 'complete', adminNote?: string, txHash?: string) {
    return request<{ message: string; withdrawal: WithdrawalItem }>(`/api/admin/withdrawals/${withdrawalId}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, adminNote, txHash }),
    });
  },

  async getAdminTransactions() {
    return request<{ transactions: TransactionItem[] }>('/api/admin/transactions');
  },

  async getAdminInquiries() {
    return request<{ inquiries: InquiryItem[] }>('/api/admin/inquiries');
  },

  async updateAdminInquiryStatus(inquiryId: string, status: string) {
    return request<{ message: string; inquiry: InquiryItem }>(`/api/admin/inquiries/${inquiryId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async getAdminSettings() {
    return request<{ settings: SystemSettings }>('/api/admin/settings');
  },

  async updateAdminSettings(settings: Partial<SystemSettings>) {
    return request<{ message: string; settings: SystemSettings }>('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  },

  async getAdminAuditLogs() {
    return request<{ auditLogs: Array<{ id: string; adminId: string; adminUsername: string; action: string; targetUserId?: string; details: string; timestamp: string }> }>('/api/admin/audit-logs');
  },
};
