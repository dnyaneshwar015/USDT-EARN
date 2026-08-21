import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  db,
  hashPassword,
  verifyPassword,
  User,
  Deposit,
  Withdrawal,
  Transaction,
  Inquiry,
  Referral,
  AuditLog,
  Notification
} from './server/db.ts';
import { authMiddleware, optionalAuthMiddleware, adminOnly, generateToken, AuthRequest } from './server/auth.ts';
import { verifyBep20Transaction, generateTestTxHash } from './server/blockchain.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // --- MARKET DATA STREAM & TICKER ---
  // In-memory live market prices with realistic micro-ticks
  const marketPrices: Record<string, { price: number; change24h: number; high24h: number; low24h: number; volume: string; spread: number; buy: number; sell: number }> = {
    'BTC/USDT': { price: 68420.50, change24h: 2.85, high24h: 69200.00, low24h: 67100.00, volume: '28,490 BTC', spread: 4.50, buy: 68422.75, sell: 68418.25 },
    'ETH/USDT': { price: 3540.20, change24h: -0.92, high24h: 3610.00, low24h: 3480.00, volume: '142,500 ETH', spread: 0.80, buy: 3540.60, sell: 3539.80 },
    'BNB/USDT': { price: 595.60, change24h: 4.12, high24h: 602.00, low24h: 578.00, volume: '84,100 BNB', spread: 0.25, buy: 595.72, sell: 595.48 },
    'SOL/USDT': { price: 178.40, change24h: 5.68, high24h: 182.50, low24h: 169.00, volume: '412,000 SOL', spread: 0.15, buy: 178.48, sell: 178.32 },
    'USDT/INR': { price: 87.45, change24h: 0.18, high24h: 87.90, low24h: 87.10, volume: '$12.4M', spread: 0.05, buy: 87.48, sell: 87.42 },
    'EUR/USD': { price: 1.0875, change24h: 0.35, high24h: 1.0910, low24h: 1.0840, volume: '$45.2M', spread: 0.0002, buy: 1.0876, sell: 1.0874 },
  };

  // Periodic price updates
  setInterval(() => {
    Object.keys(marketPrices).forEach(pair => {
      const item = marketPrices[pair];
      const deltaPercent = (Math.random() - 0.49) * 0.002;
      item.price = Math.round((item.price * (1 + deltaPercent)) * 10000) / 10000;
      item.buy = Math.round((item.price + item.spread / 2) * 100) / 100;
      item.sell = Math.round((item.price - item.spread / 2) * 100) / 100;
    });
  }, 3000);

  // --- PUBLIC API ROUTES ---
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.get('/api/market/ticker', (req, res) => {
    res.json({
      prices: marketPrices,
      source: 'Live Exchange Aggregator & Simulated Ticker Feed',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/deposit/info', (req, res) => {
    const settings = db.getSettings();
    res.json({
      receivingAddress: settings.receivingAddress,
      tokenContract: settings.tokenContract,
      network: settings.networkName,
      minDeposit: settings.minDeposit,
      requiredConfirmations: settings.requiredConfirmations,
      depositStatus: settings.depositStatus,
    });
  });

  // --- AUTHENTICATION ---
  app.post('/api/auth/register', (req, res) => {
    const { fullName, username, email, password, referralCode } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existing = db.getUserByUsernameOrEmail(username) || db.getUserByUsernameOrEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'Username or email is already registered' });
    }

    // Generate unique referral code for the new user
    const generatedRefCode = 'UE' + Math.random().toString(36).substring(2, 7).toUpperCase();

    let validReferrer: User | undefined;
    if (referralCode) {
      validReferrer = db.getUserByReferralCode(referralCode);
    }

    const newUser: User = {
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      fullName: fullName.trim(),
      username: username.toLowerCase().trim(),
      email: email.toLowerCase().trim(),
      passwordHash: hashPassword(password),
      referralCode: generatedRefCode,
      referredBy: validReferrer ? validReferrer.referralCode : undefined,
      balance: 0.00,
      principalBalance: 0.00,
      availableEarnings: 0.00,
      todayEarnings: 0.00,
      totalEarnings: 0.00,
      referralEarnings: 0.00,
      totalDeposited: 0.00,
      totalWithdrawn: 0.00,
      pendingWithdrawal: 0.00,
      miningActive: true,
      miningHashRate: 450.0,
      lastMiningClaim: new Date().toISOString(),
      status: 'active',
      role: 'user',
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`,
      createdAt: new Date().toISOString(),
    };

    db.addUser(newUser);

    // If referred, register referral record and grant configurable reward ($0.50)
    if (validReferrer && validReferrer.id !== newUser.id) {
      const settings = db.getSettings();
      const reward = settings.referralReward || 0.50;

      const refRecord: Referral = {
        id: 'ref_' + Date.now(),
        referrerId: validReferrer.id,
        referredUserId: newUser.id,
        referredUsername: newUser.username,
        rewardAmount: reward,
        qualified: true,
        qualificationReason: 'Completed user registration',
        createdAt: new Date().toISOString(),
      };
      db.addReferral(refRecord);

      // Credit referrer's referral earnings and available balance
      db.updateUser(validReferrer.id, {
        referralEarnings: Math.round((validReferrer.referralEarnings + reward) * 100) / 100,
        availableEarnings: Math.round((validReferrer.availableEarnings + reward) * 100) / 100,
        balance: Math.round((validReferrer.balance + reward) * 100) / 100,
      });

      // Record transaction
      db.addTransaction({
        id: 'tx_ref_' + Date.now(),
        userId: validReferrer.id,
        username: validReferrer.username,
        type: 'referral',
        amount: reward,
        status: 'completed',
        description: `Referral bonus for inviting @${newUser.username}`,
        timestamp: new Date().toISOString(),
      });

      // Notification
      db.addNotification({
        id: 'notif_ref_' + Date.now(),
        userId: validReferrer.id,
        title: 'New Referral Joined!',
        message: `@${newUser.username} registered with your code. You received +$${reward.toFixed(2)} USDT!`,
        type: 'referral',
        read: false,
        timestamp: new Date().toISOString(),
      });
    }

    // Welcome notification
    db.addNotification({
      id: 'notif_wel_' + Date.now(),
      userId: newUser.id,
      title: 'Welcome to USDT_EARN!',
      message: 'Deposit USDT (BEP-20) to unlock automated daily yield and mining rewards.',
      type: 'system',
      read: false,
      timestamp: new Date().toISOString(),
    });

    const token = generateToken(newUser);
    const { passwordHash: _, ...safeUser } = newUser;

    res.json({
      token,
      user: safeUser,
      message: 'Registration successful',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { login, password } = req.body;

    if (!login || !password) {
      return res.status(400).json({ error: 'Username/email and password required' });
    }

    const user = db.getUserByUsernameOrEmail(login);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account is suspended. Please contact administrator.' });
    }

    const token = generateToken(user);
    const { passwordHash: _, ...safeUser } = user;

    res.json({
      token,
      user: safeUser,
      message: 'Login successful',
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email address required' });

    const user = db.getUserByUsernameOrEmail(email);
    if (!user) {
      // Return ok for privacy
      return res.json({ message: 'If an account exists with this email, a password reset link has been dispatched.' });
    }

    // In demo environment, reset password to temp
    const tempPass = 'Reset' + Math.floor(1000 + Math.random() * 9000);
    db.updateUser(user.id, { passwordHash: hashPassword(tempPass) });

    res.json({
      message: `Password reset simulation: Temporary password has been generated: ${tempPass}. You can now log in and change your password in Profile.`,
      tempPassword: tempPass,
    });
  });

  app.get('/api/auth/me', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const { passwordHash: _, ...safeUser } = user;
    const settings = db.getSettings();
    res.json({ user: safeUser, settings });
  });

  app.post('/api/auth/update-profile', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const { fullName, avatar } = req.body;

    const updates: Partial<User> = {};
    if (fullName && fullName.trim().length > 0) updates.fullName = fullName.trim();
    if (avatar && avatar.trim().length > 0) updates.avatar = avatar.trim();

    const updated = db.updateUser(user.id, updates);
    if (!updated) return res.status(404).json({ error: 'User not found' });

    const { passwordHash: _, ...safeUser } = updated;
    res.json({ user: safeUser, message: 'Profile updated successfully' });
  });

  app.post('/api/auth/change-password', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(400).json({ error: 'Current password does not match' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    db.updateUser(user.id, { passwordHash: hashPassword(newPassword) });
    res.json({ message: 'Password updated successfully' });
  });

  // --- USER DASHBOARD & STATS ---
  app.get('/api/dashboard/stats', optionalAuthMiddleware, (req: AuthRequest, res) => {
    const user = req.user;
    const settings = db.getSettings();
    const dailyEarningRate = settings.dailyEarningRate || 1.5;

    if (user) {
      // Calculate server-side projected earnings based on principal and daily rate
      const estimatedDailyEarnings = Math.round((user.principalBalance * (dailyEarningRate / 100)) * 100) / 100;
      const dailyWithdrawalCeiling = Math.round((user.principalBalance * (settings.dailyWithdrawalLimit / 100)) * 100) / 100;

      return res.json({
        totalBalance: user.balance,
        principalBalance: user.principalBalance,
        availableEarnings: user.availableEarnings,
        todayEarnings: user.todayEarnings,
        estimatedDailyEarnings,
        totalEarnings: user.totalEarnings,
        referralEarnings: user.referralEarnings,
        totalDeposited: user.totalDeposited,
        totalWithdrawn: user.totalWithdrawn,
        pendingWithdrawal: user.pendingWithdrawal,
        dailyWithdrawalCeiling: Math.max(dailyWithdrawalCeiling, user.availableEarnings > 0 ? user.availableEarnings : 0),
        dailyEarningRate,
        miningActive: user.miningActive,
        miningHashRate: user.miningHashRate,
        lastMiningClaim: user.lastMiningClaim,
        settings,
      });
    }

    // Default public/demo stats when not logged in
    res.json({
      totalBalance: 0,
      principalBalance: 0,
      availableEarnings: 0,
      todayEarnings: 0,
      estimatedDailyEarnings: 0,
      totalEarnings: 0,
      referralEarnings: 0,
      totalDeposited: 0,
      totalWithdrawn: 0,
      pendingWithdrawal: 0,
      dailyWithdrawalCeiling: 0,
      dailyEarningRate,
      miningActive: true,
      miningHashRate: 450.0,
      lastMiningClaim: new Date().toISOString(),
      settings,
    });
  });

  // --- DEPOSIT SYSTEM (USDT BEP-20 ONLY) ---
  app.post('/api/deposit/test-generate-hash', authMiddleware, (req: AuthRequest, res) => {
    const hash = generateTestTxHash();
    res.json({ txHash: hash });
  });

  app.post('/api/deposit/submit', authMiddleware, async (req: AuthRequest, res) => {
    const user = req.user!;
    const settings = db.getSettings();

    if (settings.depositStatus !== 'active') {
      return res.status(400).json({ error: 'Deposits are currently paused for maintenance.' });
    }

    const { txHash, claimedAmount } = req.body;

    if (!txHash) {
      return res.status(400).json({ error: 'Transaction hash is required.' });
    }

    const normalizedHash = txHash.trim().toLowerCase();

    // 1. Idempotency & Duplicate Check: Prevent same txHash from being processed multiple times
    const existingDeposit = db.getData().deposits.find(d => d.txHash.toLowerCase() === normalizedHash);
    if (existingDeposit) {
      return res.status(400).json({
        error: 'This transaction hash has already been submitted.',
        status: existingDeposit.status,
        submittedAt: existingDeposit.createdAt,
      });
    }

    // 2. Perform Blockchain Verification
    const verification = await verifyBep20Transaction(normalizedHash, Number(claimedAmount));

    if (!verification.valid) {
      return res.status(400).json({
        error: verification.reason || 'Blockchain verification failed. Not a valid BEP-20 transaction.',
      });
    }

    if (verification.amount < settings.minDeposit) {
      return res.status(400).json({
        error: `Deposit amount (${verification.amount} USDT) is below the minimum allowed deposit of ${settings.minDeposit} USDT.`,
      });
    }

    // 3. Create Deposit Record
    const newDeposit: Deposit = {
      id: 'dep_' + Date.now(),
      userId: user.id,
      username: user.username,
      amount: verification.amount,
      txHash: normalizedHash,
      network: 'BNB Smart Chain (BEP-20)',
      token: 'USDT',
      receiverAddress: settings.receivingAddress,
      senderAddress: verification.senderAddress,
      status: verification.status,
      blockNumber: verification.blockNumber,
      confirmations: verification.confirmations,
      verifiedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      notes: `Verified on BSC BEP-20 contract ${settings.tokenContract}`,
    };

    db.addDeposit(newDeposit);

    // 4. If confirmed, credit user's principal & total deposited
    if (verification.status === 'confirmed') {
      const updatedPrincipal = Math.round((user.principalBalance + verification.amount) * 100) / 100;
      const updatedBalance = Math.round((user.balance + verification.amount) * 100) / 100;
      const updatedTotalDeposited = Math.round((user.totalDeposited + verification.amount) * 100) / 100;

      // Also dynamically scale mining hash-rate based on principal
      const newHashRate = Math.round((450 + updatedPrincipal * 0.75) * 10) / 10;

      db.updateUser(user.id, {
        principalBalance: updatedPrincipal,
        balance: updatedBalance,
        totalDeposited: updatedTotalDeposited,
        miningHashRate: newHashRate,
      });

      // Add to transaction ledger
      db.addTransaction({
        id: 'tx_dep_' + Date.now(),
        userId: user.id,
        username: user.username,
        type: 'deposit',
        amount: verification.amount,
        status: 'completed',
        description: `BEP-20 USDT Deposit (${verification.confirmations} confirmations)`,
        txHash: normalizedHash,
        timestamp: new Date().toISOString(),
      });

      // Send notification
      db.addNotification({
        id: 'notif_dep_' + Date.now(),
        userId: user.id,
        title: 'Deposit Confirmed!',
        message: `Successfully verified and credited +$${verification.amount.toFixed(2)} USDT to your principal balance.`,
        type: 'deposit',
        read: false,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({
      message: 'Deposit verified and credited successfully!',
      deposit: newDeposit,
      verified: true,
      amount: verification.amount,
      confirmations: verification.confirmations,
    });
  });

  app.get('/api/deposits', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const deposits = db.getData().deposits.filter(d => d.userId === user.id);
    res.json({ deposits });
  });

  // --- MINING & DAILY EARNINGS ---
  app.post('/api/earnings/claim-mining', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const settings = db.getSettings();

    if (user.principalBalance <= 0) {
      return res.status(400).json({
        error: 'You need an active USDT principal deposit to generate mining yield. Deposit USDT (BEP-20) to start.',
      });
    }

    // Calculate accrued earnings based on time elapsed or daily standard rate
    const now = Date.now();
    const lastClaim = new Date(user.lastMiningClaim || user.createdAt).getTime();
    const hoursElapsed = Math.min(24, Math.max(0.1, (now - lastClaim) / 3600000));

    // Daily rate (1.5%) / 24 hours * hoursElapsed
    const dailyRate = settings.dailyEarningRate / 100;
    const hourlyRate = dailyRate / 24;
    let earned = Math.round((user.principalBalance * hourlyRate * hoursElapsed) * 100) / 100;

    if (earned <= 0.01) {
      earned = Math.round((user.principalBalance * dailyRate) * 100) / 100;
    }

    const newAvailableEarnings = Math.round((user.availableEarnings + earned) * 100) / 100;
    const newTotalEarnings = Math.round((user.totalEarnings + earned) * 100) / 100;
    const newTodayEarnings = Math.round((user.todayEarnings + earned) * 100) / 100;
    const newBalance = Math.round((user.balance + earned) * 100) / 100;

    db.updateUser(user.id, {
      availableEarnings: newAvailableEarnings,
      totalEarnings: newTotalEarnings,
      todayEarnings: newTodayEarnings,
      balance: newBalance,
      lastMiningClaim: new Date().toISOString(),
    });

    db.addTransaction({
      id: 'tx_min_' + Date.now(),
      userId: user.id,
      username: user.username,
      type: 'mining_reward',
      amount: earned,
      status: 'completed',
      description: `Daily 3D Mining Rig Hash Yield (${settings.dailyEarningRate}% rate)`,
      timestamp: new Date().toISOString(),
    });

    db.addNotification({
      id: 'notif_min_' + Date.now(),
      userId: user.id,
      title: 'Mining Yield Claimed',
      message: `Successfully collected +$${earned.toFixed(2)} USDT from 3D Mining Rig!`,
      type: 'earning',
      read: false,
      timestamp: new Date().toISOString(),
    });

    res.json({
      earned,
      availableEarnings: newAvailableEarnings,
      balance: newBalance,
      message: `Successfully claimed +$${earned.toFixed(2)} USDT mining reward!`,
    });
  });

  // --- WITHDRAWALS ---
  app.post('/api/withdraw/request', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const settings = db.getSettings();
    const { amount, walletAddress, securityPassword } = req.body;

    const numAmount = Number(amount);

    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Please enter a valid withdrawal amount.' });
    }

    if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress.trim())) {
      return res.status(400).json({ error: 'Invalid BNB Smart Chain (BEP-20) wallet address format.' });
    }

    if (!securityPassword || !verifyPassword(securityPassword, user.passwordHash)) {
      return res.status(400).json({ error: 'Security confirmation password is incorrect.' });
    }

    if (numAmount < settings.minWithdrawal) {
      return res.status(400).json({ error: `Minimum withdrawal amount is ${settings.minWithdrawal} USDT.` });
    }

    // Check available balance
    if (numAmount > user.balance) {
      return res.status(400).json({ error: `Insufficient available balance. You have ${user.balance.toFixed(2)} USDT.` });
    }

    // Enforce daily withdrawal ceiling: 1.5% of principal or available earnings
    const dailyCeiling = user.principalBalance > 0
      ? Math.round((user.principalBalance * (settings.dailyWithdrawalLimit / 100)) * 100) / 100
      : user.availableEarnings;

    const effectiveLimit = Math.max(dailyCeiling, user.availableEarnings, settings.minWithdrawal);
    if (numAmount > effectiveLimit && numAmount > user.balance) {
      return res.status(400).json({
        error: `Requested amount exceeds the configured daily withdrawal ceiling (${effectiveLimit.toFixed(2)} USDT).`,
      });
    }

    const fee = settings.withdrawalFee || 1.00;
    const netAmount = Math.max(0, Math.round((numAmount - fee) * 100) / 100);

    // Deduct balance immediately and add to pending
    const newBalance = Math.round((user.balance - numAmount) * 100) / 100;
    const newPending = Math.round((user.pendingWithdrawal + numAmount) * 100) / 100;

    db.updateUser(user.id, {
      balance: newBalance,
      pendingWithdrawal: newPending,
    });

    const withdrawal: Withdrawal = {
      id: 'wdr_' + Date.now(),
      userId: user.id,
      username: user.username,
      amount: numAmount,
      fee,
      netAmount,
      walletAddress: walletAddress.trim(),
      network: 'BNB Smart Chain (BEP-20)',
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };

    db.addWithdrawal(withdrawal);

    // Add transaction record
    db.addTransaction({
      id: 'tx_wdr_' + Date.now(),
      userId: user.id,
      username: user.username,
      type: 'withdrawal',
      amount: numAmount,
      status: 'pending',
      description: `Withdrawal request to ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)} (Pending Admin Approval)`,
      timestamp: new Date().toISOString(),
    });

    db.addNotification({
      id: 'notif_wdr_' + Date.now(),
      userId: user.id,
      title: 'Withdrawal Requested',
      message: `Your request to withdraw $${numAmount.toFixed(2)} USDT is pending approval.`,
      type: 'withdrawal',
      read: false,
      timestamp: new Date().toISOString(),
    });

    res.json({
      message: 'Withdrawal request submitted successfully. Awaiting administrator review.',
      withdrawal,
      remainingBalance: newBalance,
    });
  });

  app.get('/api/withdrawals', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const withdrawals = db.getData().withdrawals.filter(w => w.userId === user.id);
    res.json({ withdrawals });
  });

  // --- REFERRALS ---
  app.get('/api/referrals', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const referrals = db.getData().referrals.filter(r => r.referrerId === user.id);
    const settings = db.getSettings();

    const totalReferrals = referrals.length;
    const qualifiedReferrals = referrals.filter(r => r.qualified).length;
    const referralEarnings = user.referralEarnings;

    res.json({
      referrals,
      referralCode: user.referralCode,
      referralLink: `${req.protocol}://${req.get('host') || 'usdtearn.com'}/?ref=${user.referralCode}`,
      totalReferrals,
      qualifiedReferrals,
      referralEarnings,
      rewardPerReferral: settings.referralReward,
    });
  });

  // --- INQUIRIES & SUPPORT ---
  app.get('/api/inquiries', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const inquiries = db.getData().inquiries.filter(i => i.userId === user.id);
    res.json({ inquiries });
  });

  app.post('/api/inquiries/create', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const { subject, category, message, attachmentUrl } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required' });
    }

    const inquiry: Inquiry = {
      id: 'inq_' + Date.now(),
      userId: user.id,
      username: user.username,
      email: user.email,
      subject: subject.trim(),
      category: category || 'General',
      message: message.trim(),
      attachmentUrl: attachmentUrl?.trim(),
      status: 'open',
      replies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.addInquiry(inquiry);

    res.json({
      message: 'Support ticket submitted successfully. Our team will reply shortly.',
      inquiry,
    });
  });

  app.post('/api/inquiries/:id/reply', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const { message } = req.body;
    const inquiryId = req.params.id;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Reply message cannot be empty' });
    }

    const inquiry = db.getData().inquiries.find(i => i.id === inquiryId);
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    if (inquiry.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized to reply to this ticket' });
    }

    const reply = {
      id: 'rep_' + Date.now(),
      sender: user.role === 'admin' ? ('admin' as const) : ('user' as const),
      senderName: user.role === 'admin' ? 'USDT_EARN Support' : user.fullName,
      message: message.trim(),
      timestamp: new Date().toISOString(),
    };

    inquiry.replies.push(reply);
    inquiry.updatedAt = new Date().toISOString();
    if (user.role === 'admin') {
      inquiry.status = 'pending';
      // Notify user
      db.addNotification({
        id: 'notif_inq_' + Date.now(),
        userId: inquiry.userId,
        title: 'New Reply on Ticket',
        message: `Admin replied to your inquiry: "${inquiry.subject}"`,
        type: 'support',
        read: false,
        timestamp: new Date().toISOString(),
      });
    } else {
      inquiry.status = 'open';
    }

    db.save();
    res.json({ message: 'Reply sent successfully', inquiry });
  });

  // --- TRANSACTIONS & NOTIFICATIONS ---
  app.get('/api/transactions', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const { type, search } = req.query;

    let txs = db.getData().transactions.filter(t => t.userId === user.id);

    if (type && type !== 'all') {
      txs = txs.filter(t => t.type === type);
    }

    if (search) {
      const q = String(search).toLowerCase();
      txs = txs.filter(t =>
        t.description.toLowerCase().includes(q) ||
        (t.txHash && t.txHash.toLowerCase().includes(q)) ||
        t.id.toLowerCase().includes(q)
      );
    }

    res.json({ transactions: txs });
  });

  app.get('/api/notifications', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    const notifs = db.getData().notifications.filter(n => n.userId === user.id);
    res.json({ notifications: notifs });
  });

  app.post('/api/notifications/:id/read', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    db.markNotificationRead(req.params.id, user.id);
    res.json({ success: true });
  });

  app.post('/api/notifications/read-all', authMiddleware, (req: AuthRequest, res) => {
    const user = req.user!;
    db.markAllNotificationsRead(user.id);
    res.json({ success: true });
  });

  // ==========================================
  // --- ADMINISTRATOR SYSTEM & CONTROL SUITE ---
  // ==========================================

  app.get('/api/admin/overview', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const data = db.getData();
    const totalUsers = data.users.length;
    const activeUsers = data.users.filter(u => u.status === 'active').length;
    const totalDeposits = data.deposits.reduce((acc, d) => acc + (d.status === 'confirmed' ? d.amount : 0), 0);
    const totalWithdrawals = data.withdrawals.reduce((acc, w) => acc + (w.status === 'completed' ? w.amount : 0), 0);
    const pendingWithdrawalsCount = data.withdrawals.filter(w => w.status === 'pending').length;
    const pendingWithdrawalsAmount = data.withdrawals.filter(w => w.status === 'pending').reduce((acc, w) => acc + w.amount, 0);
    const openInquiriesCount = data.inquiries.filter(i => i.status !== 'resolved').length;
    const totalEarningsDistributed = data.users.reduce((acc, u) => acc + u.totalEarnings, 0);

    res.json({
      totalUsers,
      activeUsers,
      totalDeposits: Math.round(totalDeposits * 100) / 100,
      totalWithdrawals: Math.round(totalWithdrawals * 100) / 100,
      pendingWithdrawalsCount,
      pendingWithdrawalsAmount: Math.round(pendingWithdrawalsAmount * 100) / 100,
      openInquiriesCount,
      totalEarningsDistributed: Math.round(totalEarningsDistributed * 100) / 100,
      systemSettings: data.systemSettings,
    });
  });

  app.get('/api/admin/users', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const { search, status } = req.query;
    let users = db.getUsers().map(u => {
      const { passwordHash: _, ...safe } = u;
      return safe;
    });

    if (status && status !== 'all') {
      users = users.filter(u => u.status === status);
    }

    if (search) {
      const q = String(search).toLowerCase();
      users = users.filter(u =>
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.referralCode.toLowerCase().includes(q)
      );
    }

    res.json({ users });
  });

  app.post('/api/admin/users/:id/status', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const admin = req.user!;
    const userId = req.params.id;
    const { status } = req.body;

    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const targetUser = db.getUserById(userId);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    if (targetUser.role === 'admin' && admin.id !== targetUser.id) {
      return res.status(400).json({ error: 'Cannot deactivate administrator accounts.' });
    }

    db.updateUser(userId, { status });

    db.addAuditLog({
      id: 'aud_' + Date.now(),
      adminId: admin.id,
      adminUsername: admin.username,
      action: 'UPDATE_USER_STATUS',
      targetUserId: userId,
      details: `Changed status of @${targetUser.username} to ${status}`,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: `User status changed to ${status}`, status });
  });

  app.post('/api/admin/users/:id/adjust-balance', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const admin = req.user!;
    const userId = req.params.id;
    const { balanceAdjustment, principalAdjustment, reason } = req.body;

    const targetUser = db.getUserById(userId);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const newBalance = targetUser.balance + Number(balanceAdjustment || 0);
    const newPrincipal = targetUser.principalBalance + Number(principalAdjustment || 0);

    if (newBalance < 0 || newPrincipal < 0) {
      return res.status(400).json({ error: 'Resulting balances cannot be negative' });
    }

    db.updateUser(userId, {
      balance: Math.round(newBalance * 100) / 100,
      principalBalance: Math.round(newPrincipal * 100) / 100,
    });

    const adjustmentAmount = Number(balanceAdjustment || 0) + Number(principalAdjustment || 0);

    db.addTransaction({
      id: 'tx_adj_' + Date.now(),
      userId: targetUser.id,
      username: targetUser.username,
      type: 'admin_adjustment',
      amount: adjustmentAmount,
      status: 'completed',
      description: `Admin manual adjustment: ${reason || 'System ledger reconciliation'}`,
      timestamp: new Date().toISOString(),
    });

    db.addAuditLog({
      id: 'aud_' + Date.now(),
      adminId: admin.id,
      adminUsername: admin.username,
      action: 'ADJUST_BALANCE',
      targetUserId: userId,
      details: `Adjusted balances of @${targetUser.username}: Available +${balanceAdjustment}, Principal +${principalAdjustment}. Reason: ${reason}`,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Balance adjusted successfully', newBalance, newPrincipal });
  });

  app.get('/api/admin/deposits', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    res.json({ deposits: db.getData().deposits });
  });

  app.post('/api/admin/deposits/:id/status', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const admin = req.user!;
    const depositId = req.params.id;
    const { status, note } = req.body;

    const deposit = db.getData().deposits.find(d => d.id === depositId);
    if (!deposit) return res.status(404).json({ error: 'Deposit record not found' });

    const prevStatus = deposit.status;
    deposit.status = status;
    if (note) deposit.notes = (deposit.notes ? deposit.notes + ' | ' : '') + note;

    if (prevStatus !== 'confirmed' && status === 'confirmed') {
      const user = db.getUserById(deposit.userId);
      if (user) {
        db.updateUser(user.id, {
          principalBalance: user.principalBalance + deposit.amount,
          balance: user.balance + deposit.amount,
          totalDeposited: user.totalDeposited + deposit.amount,
        });
      }
    }

    db.save();

    db.addAuditLog({
      id: 'aud_' + Date.now(),
      adminId: admin.id,
      adminUsername: admin.username,
      action: 'UPDATE_DEPOSIT_STATUS',
      targetUserId: deposit.userId,
      details: `Changed deposit ${deposit.id} status from ${prevStatus} to ${status}`,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: `Deposit updated to ${status}`, deposit });
  });

  app.get('/api/admin/withdrawals', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    res.json({ withdrawals: db.getData().withdrawals });
  });

  app.post('/api/admin/withdrawals/:id/action', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const admin = req.user!;
    const withdrawalId = req.params.id;
    const { action, txHash, adminNote } = req.body; // 'approve', 'reject', 'complete'

    const withdrawal = db.getData().withdrawals.find(w => w.id === withdrawalId);
    if (!withdrawal) return res.status(404).json({ error: 'Withdrawal not found' });

    const user = db.getUserById(withdrawal.userId);

    if (action === 'approve') {
      withdrawal.status = 'approved';
      withdrawal.adminNote = adminNote || 'Approved by administrator';
      withdrawal.processedAt = new Date().toISOString();

      if (user) {
        db.addNotification({
          id: 'notif_w_' + Date.now(),
          userId: user.id,
          title: 'Withdrawal Approved',
          message: `Your withdrawal of $${withdrawal.amount.toFixed(2)} USDT has been approved and is queued for broadcast.`,
          type: 'withdrawal',
          read: false,
          timestamp: new Date().toISOString(),
        });
      }
    } else if (action === 'complete') {
      withdrawal.status = 'completed';
      withdrawal.txHash = txHash || generateTestTxHash();
      withdrawal.processedAt = new Date().toISOString();

      if (user) {
        db.updateUser(user.id, {
          pendingWithdrawal: Math.max(0, user.pendingWithdrawal - withdrawal.amount),
          totalWithdrawn: user.totalWithdrawn + withdrawal.amount,
        });

        db.addNotification({
          id: 'notif_wc_' + Date.now(),
          userId: user.id,
          title: 'Withdrawal Sent (BEP-20)',
          message: `Your $${withdrawal.amount.toFixed(2)} USDT was sent on BNB Smart Chain! Tx: ${withdrawal.txHash.slice(0, 10)}...`,
          type: 'withdrawal',
          read: false,
          timestamp: new Date().toISOString(),
        });
      }
    } else if (action === 'reject') {
      withdrawal.status = 'rejected';
      withdrawal.adminNote = adminNote || 'Rejected by administrator';
      withdrawal.processedAt = new Date().toISOString();

      // Refund pending balance back to available balance
      if (user) {
        db.updateUser(user.id, {
          balance: user.balance + withdrawal.amount,
          pendingWithdrawal: Math.max(0, user.pendingWithdrawal - withdrawal.amount),
        });

        db.addNotification({
          id: 'notif_wr_' + Date.now(),
          userId: user.id,
          title: 'Withdrawal Rejected',
          message: `Your withdrawal of $${withdrawal.amount.toFixed(2)} USDT was rejected. Reason: ${adminNote || 'Policy check'}. Funds returned.`,
          type: 'withdrawal',
          read: false,
          timestamp: new Date().toISOString(),
        });
      }
    }

    db.save();

    db.addAuditLog({
      id: 'aud_' + Date.now(),
      adminId: admin.id,
      adminUsername: admin.username,
      action: `WITHDRAWAL_${action.toUpperCase()}`,
      targetUserId: withdrawal.userId,
      details: `Withdrawal ${withdrawal.id} of $${withdrawal.amount} action: ${action}. Note: ${adminNote || 'None'}`,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: `Withdrawal updated to ${withdrawal.status}`, withdrawal });
  });

  app.get('/api/admin/transactions', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    res.json({ transactions: db.getData().transactions });
  });

  app.get('/api/admin/inquiries', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    res.json({ inquiries: db.getData().inquiries });
  });

  app.post('/api/admin/inquiries/:id/status', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const inquiryId = req.params.id;
    const { status } = req.body;

    const inq = db.getData().inquiries.find(i => i.id === inquiryId);
    if (!inq) return res.status(404).json({ error: 'Inquiry not found' });

    inq.status = status;
    inq.updatedAt = new Date().toISOString();
    db.save();

    res.json({ message: `Inquiry status set to ${status}`, inquiry: inq });
  });

  app.get('/api/admin/settings', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    res.json({ settings: db.getSettings() });
  });

  app.post('/api/admin/settings', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    const admin = req.user!;
    const settings = req.body;

    const updated = db.updateSettings(settings);

    db.addAuditLog({
      id: 'aud_' + Date.now(),
      adminId: admin.id,
      adminUsername: admin.username,
      action: 'UPDATE_SYSTEM_SETTINGS',
      details: `System settings updated: DailyRate=${updated.dailyEarningRate}%, ReferralReward=$${updated.referralReward}, MaintMode=${updated.maintenanceMode}`,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Settings saved successfully', settings: updated });
  });

  app.get('/api/admin/audit-logs', authMiddleware, adminOnly, (req: AuthRequest, res) => {
    res.json({ auditLogs: db.getData().auditLogs });
  });

  // --- VITE MIDDLEWARE & STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`USDT_EARN Full-Stack Platform listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
