const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const store = require('../data/store');
const { signToken, requireAuth } = require('../middleware/auth');
const { enqueueJob } = require('../jobs/queue');

const router = express.Router();

function sanitizeUser(user) {
  const { passwordHash, resetToken, ...safe } = user;
  return safe;
}

router.post('/register', async (req, res) => {
  const { name, email, password, role = 'Buyer' } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (!['Buyer', 'Vendor', 'Admin'].includes(role)) {
    return res.status(400).json({ error: 'Role must be Buyer, Vendor, or Admin' });
  }

  const db = store.get();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: `usr_${uuidv4().slice(0, 8)}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=0ea5e9`,
    ...(role === 'Vendor'
      ? {
          kyc: {
            status: 'UNSUBMITTED',
            businessName: '',
            taxId: '',
            bankAccount: '',
            stripeAccountId: '',
          },
        }
      : {}),
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  store.save();

  await enqueueJob('SEND_EMAIL', {
    to: newUser.email,
    subject: 'Welcome to EscrowNexus Marketplace',
    body: `Hi ${newUser.name}, your ${newUser.role} account is ready.`,
  });

  const token = signToken(newUser);
  return res.status(201).json({ token, user: sanitizeUser(newUser) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = store.get();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signToken(user);
  return res.json({ token, user: sanitizeUser(user) });
});

router.post('/forgot-password', async (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const db = store.get();
  const user = db.users.find((u) => u.email === String(email).trim().toLowerCase());
  if (user) {
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetToken = resetCode;
    store.save();

    await enqueueJob('SEND_EMAIL', {
      to: user.email,
      subject: 'EscrowNexus Password Reset Code',
      body: `Your password reset verification code is: ${resetCode}`,
    });
  }

  return res.json({
    message: 'If that email exists, a password reset code has been queued via email.',
  });
});

router.post('/reset-password', async (req, res) => {
  const { email, code, newPassword } = req.body || {};
  if (!email || !code || !newPassword) {
    return res.status(400).json({ error: 'Email, reset code, and new password are required' });
  }

  const db = store.get();
  const user = db.users.find((u) => u.email === String(email).trim().toLowerCase());
  if (!user || user.resetToken !== String(code).trim()) {
    return res.status(400).json({ error: 'Invalid reset code or email' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  delete user.resetToken;
  store.save();

  return res.json({ message: 'Password updated successfully. You can now sign in.' });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

router.put('/profile', requireAuth, (req, res) => {
  const { name, avatar } = req.body || {};
  if (name) req.user.name = String(name).trim();
  if (avatar) req.user.avatar = String(avatar).trim();
  store.save();
  return res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
