import fs from 'fs';
import path from 'path';

export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  passwordHash: string;
  referralCode: string;
  referredBy?: string;
  balance: number; // available USDT balance
  principalBalance: number; // active staked/deposited principal
  availableEarnings: number; // accumulated earnings ready to claim or withdraw
  todayEarnings: number; // earnings accrued today
  totalEarnings: number; // historical total earnings
  referralEarnings: number; // earned from referrals
  totalDeposited: number;
  totalWithdrawn: number;
  pendingWithdrawal: number;
  miningActive: boolean;
  miningHashRate: number; // in MH/s
  lastMiningClaim: string; // ISO string
  status: 'active' | 'suspended';
  role: 'user' | 'admin';
  avatar: string;
  createdAt: string;
}

export interface Deposit {
  id: string;
  userId: string;
  username: string;
  amount: number;
  txHash: string;
  network: string; // 'BEP-20 (BNB Smart Chain)'
  token: string; // 'USDT'
  receiverAddress: string;
  senderAddress: string;
  status: 'pending' | 'confirmed' | 'failed' | 'rejected';
  blockNumber: number;
  confirmations: number;
  verifiedAt?: string;
  createdAt: string;
  notes?: string;
}

export interface Withdrawal {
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

export interface Transaction {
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

export interface InquiryMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  message: string;
  timestamp: string;
}

export interface Inquiry {
  id: string;
  userId: string;
  username: string;
  email: string;
  subject: string;
  category: 'Deposit' | 'Withdrawal' | 'Mining' | 'Earnings' | 'Referral' | 'Security' | 'General';
  message: string;
  attachmentUrl?: string;
  status: 'open' | 'pending' | 'resolved';
  replies: InquiryMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface Referral {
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
  referralReward: number; // $0.50
  dailyEarningRate: number; // 1.5%
  dailyWithdrawalLimit: number; // 1.5% of principal
  minDeposit: number; // 10 USDT
  minWithdrawal: number; // 10 USDT
  withdrawalFee: number; // 1 USDT
  requiredConfirmations: number; // 15
  depositStatus: 'active' | 'paused';
  maintenanceMode: boolean;
  receivingAddress: string;
  tokenContract: string;
  networkName: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminUsername: string;
  action: string;
  targetUserId?: string;
  details: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'deposit' | 'earning' | 'withdrawal' | 'support' | 'system' | 'referral';
  read: boolean;
  timestamp: string;
}

export interface DatabaseData {
  users: User[];
  deposits: Deposit[];
  withdrawals: Withdrawal[];
  transactions: Transaction[];
  inquiries: Inquiry[];
  referrals: Referral[];
  systemSettings: SystemSettings;
  auditLogs: AuditLog[];
  notifications: Notification[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'usdtearn_db.json');

const DEFAULT_SETTINGS: SystemSettings = {
  referralReward: 0.50,
  dailyEarningRate: 1.5,
  dailyWithdrawalLimit: 1.5,
  minDeposit: 10.00,
  minWithdrawal: 10.00,
  withdrawalFee: 1.00,
  requiredConfirmations: 15,
  depositStatus: 'active',
  maintenanceMode: false,
  receivingAddress: '0x5B2E036ECF16Bd698CBbc5Da820099868280CcAc',
  tokenContract: '0x55d398326f99059fF775485246999027B3197955',
  networkName: 'BNB Smart Chain (BEP-20)',
};

export const FIXED_ADMIN_EMAIL = 'nacount884@gmail.com';
export const FIXED_ADMIN_PASSWORD = 'Qwerty@#$4545';

// Simple password hash (bcryptjs compatible fallback / sha-like)
export function hashPassword(password: string): string {
  // Simple deterministic salt+hash for lightweight reliability
  let hash = 0;
  const str = 'USDT_SALT_2026_' + password;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(16) + '_' + Buffer.from(password).toString('base64');
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

class Database {
  private data: DatabaseData;

  constructor() {
    this.data = this.loadData();
    this.ensureAdminUser();
    this.ensureDemoData();
  }

  private loadData(): DatabaseData {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(fileContent);
      }
    } catch (e) {
      console.error('Error loading database, initializing fresh state', e);
    }

    return {
      users: [],
      deposits: [],
      withdrawals: [],
      transactions: [],
      inquiries: [],
      referrals: [],
      systemSettings: { ...DEFAULT_SETTINGS },
      auditLogs: [],
      notifications: [],
    };
  }

  public save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save database to disk', e);
    }
  }

  private ensureAdminUser() {
    const fixedHash = hashPassword(FIXED_ADMIN_PASSWORD);
    let adminUser = this.data.users.find(
      u => u.email.toLowerCase() === FIXED_ADMIN_EMAIL.toLowerCase() || u.role === 'admin' || u.id === 'usr_admin_master'
    );

    if (adminUser) {
      // Synchronize and lock the fixed admin credentials
      adminUser.email = FIXED_ADMIN_EMAIL;
      adminUser.username = 'admin';
      adminUser.fullName = 'Master Administrator';
      adminUser.passwordHash = fixedHash;
      adminUser.role = 'admin';
      adminUser.status = 'active';
      this.save();
    } else {
      const admin: User = {
        id: 'usr_admin_master',
        fullName: 'Master Administrator',
        username: 'admin',
        email: FIXED_ADMIN_EMAIL,
        passwordHash: fixedHash,
        referralCode: 'ADMINVIP',
        balance: 5000.00,
        principalBalance: 10000.00,
        availableEarnings: 450.00,
        todayEarnings: 150.00,
        totalEarnings: 3200.00,
        referralEarnings: 250.00,
        totalDeposited: 10000.00,
        totalWithdrawn: 1500.00,
        pendingWithdrawal: 0,
        miningActive: true,
        miningHashRate: 950.4,
        lastMiningClaim: new Date().toISOString(),
        status: 'active',
        role: 'admin',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
      };
      this.data.users.push(admin);
      this.save();
    }
  }

  private ensureDemoData() {
    if (this.data.users.length <= 1) {
      // Create a demo investor user
      const demoUser: User = {
        id: 'usr_demo_trader',
        fullName: 'Alex Vance',
        username: 'cryptovance',
        email: 'trader@usdtearn.com',
        passwordHash: hashPassword('trader123'),
        referralCode: 'USDT998',
        referredBy: 'ADMINVIP',
        balance: 245.50,
        principalBalance: 1000.00,
        availableEarnings: 35.80,
        todayEarnings: 15.00,
        totalEarnings: 215.40,
        referralEarnings: 6.00,
        totalDeposited: 1000.00,
        totalWithdrawn: 100.00,
        pendingWithdrawal: 0,
        miningActive: true,
        miningHashRate: 485.2,
        lastMiningClaim: new Date(Date.now() - 12 * 3600000).toISOString(),
        status: 'active',
        role: 'user',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      };
      this.data.users.push(demoUser);

      // Add a confirmed demo deposit
      this.data.deposits.push({
        id: 'dep_demo_1000',
        userId: demoUser.id,
        username: demoUser.username,
        amount: 1000.00,
        txHash: '0x8f2d659a8c13b194d3e8e19c3b88939c3e9811568280ccac89ef6340248c8b12',
        network: 'BNB Smart Chain (BEP-20)',
        token: 'USDT',
        receiverAddress: '0x5B2E036ECF16Bd698CBbc5Da820099868280CcAc',
        senderAddress: '0x37a89b41829e1c278912c9842a19b8849c991823',
        status: 'confirmed',
        blockNumber: 39824192,
        confirmations: 45,
        verifiedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
        createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
        notes: 'Initial principal deposit via BEP-20',
      });

      this.data.transactions.push(
        {
          id: 'tx_dep_1',
          userId: demoUser.id,
          username: demoUser.username,
          type: 'deposit',
          amount: 1000.00,
          status: 'completed',
          description: 'USDT BEP-20 Principal Deposit',
          txHash: '0x8f2d659a8c13b194d3e8e19c3b88939c3e9811568280ccac89ef6340248c8b12',
          timestamp: new Date(Date.now() - 14 * 86400000).toISOString(),
        },
        {
          id: 'tx_earn_1',
          userId: demoUser.id,
          username: demoUser.username,
          type: 'earning',
          amount: 15.00,
          status: 'completed',
          description: 'Daily Yield Allocation (1.5% of $1,000)',
          timestamp: new Date(Date.now() - 1 * 86400000).toISOString(),
        },
        {
          id: 'tx_ref_1',
          userId: demoUser.id,
          username: demoUser.username,
          type: 'referral',
          amount: 0.50,
          status: 'completed',
          description: 'Referral reward: User signup under USDT998',
          timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
        }
      );

      // Add sample referrals
      this.data.referrals.push(
        {
          id: 'ref_1',
          referrerId: demoUser.id,
          referredUserId: 'usr_sub_1',
          referredUsername: 'cryptonewbie',
          rewardAmount: 0.50,
          qualified: true,
          qualificationReason: 'Completed email verification & active mining',
          createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        },
        {
          id: 'ref_2',
          referrerId: demoUser.id,
          referredUserId: 'usr_sub_2',
          referredUsername: 'forexking',
          rewardAmount: 0.50,
          qualified: true,
          qualificationReason: 'Active account with valid deposit activity',
          createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
        }
      );

      // Add sample inquiry
      this.data.inquiries.push({
        id: 'inq_1',
        userId: demoUser.id,
        username: demoUser.username,
        email: demoUser.email,
        subject: 'Inquiry regarding BEP-20 block confirmations',
        category: 'Deposit',
        message: 'Hello, how many network confirmations are needed on BNB Smart Chain before the USDT reflects in my principal balance?',
        status: 'resolved',
        replies: [
          {
            id: 'rep_1',
            sender: 'admin',
            senderName: 'USDT_EARN Support',
            message: 'Hello Alex! Deposits require 15 network confirmations on the BNB Smart Chain (BEP-20). Once confirmed, your balance is updated automatically within seconds.',
            timestamp: new Date(Date.now() - 13 * 86400000).toISOString(),
          }
        ],
        createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 13 * 86400000).toISOString(),
      });

      this.data.notifications.push({
        id: 'notif_1',
        userId: demoUser.id,
        title: 'Welcome to USDT_EARN',
        message: 'Your account is active. Deposit USDT (BEP-20) to start daily yield mining.',
        type: 'system',
        read: true,
        timestamp: new Date(Date.now() - 14 * 86400000).toISOString(),
      });

      this.save();
    }
  }

  // Getters & mutators
  public getData(): DatabaseData {
    return this.data;
  }

  public getUsers(): User[] {
    return this.data.users;
  }

  public getUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public getUserByUsernameOrEmail(identifier: string): User | undefined {
    const idLower = identifier.toLowerCase().trim();
    return this.data.users.find(
      u => u.username.toLowerCase() === idLower || u.email.toLowerCase() === idLower
    );
  }

  public getUserByReferralCode(code: string): User | undefined {
    return this.data.users.find(u => u.referralCode.toUpperCase() === code.toUpperCase().trim());
  }

  public addUser(user: User) {
    this.data.users.push(user);
    this.save();
  }

  public updateUser(id: string, updates: Partial<User>): User | null {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    this.data.users[idx] = { ...this.data.users[idx], ...updates };
    this.save();
    return this.data.users[idx];
  }

  public getSettings(): SystemSettings {
    return this.data.systemSettings;
  }

  public updateSettings(settings: Partial<SystemSettings>): SystemSettings {
    this.data.systemSettings = { ...this.data.systemSettings, ...settings };
    this.save();
    return this.data.systemSettings;
  }

  public addDeposit(deposit: Deposit) {
    this.data.deposits.unshift(deposit);
    this.save();
  }

  public updateDeposit(id: string, updates: Partial<Deposit>): Deposit | null {
    const idx = this.data.deposits.findIndex(d => d.id === id);
    if (idx === -1) return null;
    this.data.deposits[idx] = { ...this.data.deposits[idx], ...updates };
    this.save();
    return this.data.deposits[idx];
  }

  public addWithdrawal(withdrawal: Withdrawal) {
    this.data.withdrawals.unshift(withdrawal);
    this.save();
  }

  public updateWithdrawal(id: string, updates: Partial<Withdrawal>): Withdrawal | null {
    const idx = this.data.withdrawals.findIndex(w => w.id === id);
    if (idx === -1) return null;
    this.data.withdrawals[idx] = { ...this.data.withdrawals[idx], ...updates };
    this.save();
    return this.data.withdrawals[idx];
  }

  public addTransaction(tx: Transaction) {
    this.data.transactions.unshift(tx);
    this.save();
  }

  public addInquiry(inquiry: Inquiry) {
    this.data.inquiries.unshift(inquiry);
    this.save();
  }

  public updateInquiry(id: string, updates: Partial<Inquiry>): Inquiry | null {
    const idx = this.data.inquiries.findIndex(i => i.id === id);
    if (idx === -1) return null;
    this.data.inquiries[idx] = { ...this.data.inquiries[idx], ...updates };
    this.save();
    return this.data.inquiries[idx];
  }

  public addReferral(referral: Referral) {
    this.data.referrals.unshift(referral);
    this.save();
  }

  public addAuditLog(log: AuditLog) {
    this.data.auditLogs.unshift(log);
    this.save();
  }

  public addNotification(notif: Notification) {
    this.data.notifications.unshift(notif);
    this.save();
  }

  public markNotificationRead(id: string, userId: string) {
    const notif = this.data.notifications.find(n => n.id === id && n.userId === userId);
    if (notif) {
      notif.read = true;
      this.save();
    }
  }

  public markAllNotificationsRead(userId: string) {
    this.data.notifications.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    this.save();
  }
}

export const db = new Database();
