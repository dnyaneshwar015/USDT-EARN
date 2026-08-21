export interface SafeUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  referralCode: string;
  referredBy?: string;
  balance: number;
  principalBalance: number;
  availableEarnings: number;
  todayEarnings: number;
  totalEarnings: number;
  referralEarnings: number;
  totalDeposited: number;
  totalWithdrawn: number;
  pendingWithdrawal: number;
  miningActive: boolean;
  miningHashRate: number;
  lastMiningClaim: string;
  status: 'active' | 'suspended';
  role: 'user' | 'admin';
  avatar: string;
  createdAt: string;
}

export interface DepositItem {
  id: string;
  userId: string;
  username: string;
  amount: number;
  txHash: string;
  network: string;
  token: string;
  receiverAddress: string;
  senderAddress: string;
  status: 'pending' | 'confirmed' | 'failed' | 'rejected';
  blockNumber: number;
  confirmations: number;
  verifiedAt?: string;
  createdAt: string;
  notes?: string;
}

export interface WithdrawalItem {
  id: string;
  userId: string;
  username: string;
  amount: number;
  fee: number;
  netAmount: number;
  walletAddress: string;
  network: string;
  status: 'pending' | 'processing' | 'approved' | 'sent' | 'completed' | 'rejected';
  txHash?: string;
  adminNote?: string;
  requestedAt: string;
  processedAt?: string;
}

export interface TransactionItem {
  id: string;
  userId: string;
  username: string;
  type: 'deposit' | 'earning' | 'referral' | 'withdrawal' | 'withdrawal_reversal' | 'admin_adjustment' | 'mining_reward';
  amount: number;
  status: 'completed' | 'pending' | 'rejected' | 'processing';
  description: string;
  txHash?: string;
  timestamp: string;
}

export interface InquiryMessageItem {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  message: string;
  timestamp: string;
}

export interface InquiryItem {
  id: string;
  userId: string;
  username: string;
  email: string;
  subject: string;
  category: 'Deposit' | 'Withdrawal' | 'Mining' | 'Earnings' | 'Referral' | 'Security' | 'General';
  message: string;
  attachmentUrl?: string;
  status: 'open' | 'pending' | 'resolved';
  replies: InquiryMessageItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ReferralItem {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredUsername: string;
  rewardAmount: number;
  qualified: boolean;
  qualificationReason: string;
  createdAt: string;
}

export interface SystemSettings {
  referralReward: number;
  dailyEarningRate: number;
  dailyWithdrawalLimit: number;
  minDeposit: number;
  minWithdrawal: number;
  withdrawalFee: number;
  requiredConfirmations: number;
  depositStatus: 'active' | 'paused';
  maintenanceMode: boolean;
  receivingAddress: string;
  tokenContract: string;
  networkName: string;
}

export interface DashboardStats {
  totalBalance: number;
  principalBalance: number;
  availableEarnings: number;
  todayEarnings: number;
  estimatedDailyEarnings: number;
  totalEarnings: number;
  referralEarnings: number;
  totalDeposited: number;
  totalWithdrawn: number;
  pendingWithdrawal: number;
  dailyWithdrawalCeiling: number;
  dailyEarningRate: number;
  miningActive: boolean;
  miningHashRate: number;
  lastMiningClaim: string;
  settings: SystemSettings;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'deposit' | 'earning' | 'withdrawal' | 'support' | 'system' | 'referral';
  read: boolean;
  timestamp: string;
}

export interface MarketPrice {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume: string;
  spread: number;
  buy: number;
  sell: number;
}
