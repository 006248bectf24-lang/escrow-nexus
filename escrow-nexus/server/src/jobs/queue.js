const nodemailer = require('nodemailer');
const store = require('../data/store');

let bullQueue = null;
let bullWorker = null;

/**
 * Job handlers for:
 * - SEND_EMAIL
 * - PROCESS_WEBHOOK
 * - SCHEDULE_PAYOUT
 * - SYNC_SEARCH_INDEX
 */
async function executeJob(name, payload) {
  const db = store.get();
  const timestamp = new Date().toISOString();

  if (name === 'SEND_EMAIL') {
    const { to, subject, body } = payload;
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to,
        subject,
        text: body,
      });
    }
    db.jobLogs.unshift({
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      status: 'COMPLETED',
      summary: `Email queued to ${to}: "${subject}"`,
      timestamp,
    });
    db.jobLogs = db.jobLogs.slice(0, 50);
    store.save();
    return { sent: true, to, subject };
  }

  if (name === 'SYNC_SEARCH_INDEX') {
    db.searchIndex = db.products
      .filter((p) => p.status === 'ACTIVE' && !p.flagged)
      .map((p) => ({
        id: p.id,
        text: `${p.name} ${p.description} ${p.category}`.toLowerCase(),
        updatedAt: timestamp,
      }));
    db.jobLogs.unshift({
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      status: 'COMPLETED',
      summary: `Rebuilt search index (${db.searchIndex.length} active products)`,
      timestamp,
    });
    db.jobLogs = db.jobLogs.slice(0, 50);
    store.save();
    return { indexedCount: db.searchIndex.length };
  }

  if (name === 'SCHEDULE_PAYOUT') {
    const { orderId, vendorId, amountMinor, platformFeeMinor } = payload;
    const existing = db.payouts.find((p) => p.orderId === orderId);
    if (!existing) {
      const vendor = db.users.find((u) => u.id === vendorId);
      db.payouts.unshift({
        id: `pay_${Date.now().toString().slice(-6)}`,
        orderId,
        vendorId,
        amountMinor,
        platformFeeMinor,
        status: 'PENDING_ADMIN_APPROVAL',
        destinationAccount: vendor?.kyc?.stripeAccountId || 'acct_sandbox_pending',
        createdAt: timestamp,
        processedAt: null,
      });
      db.jobLogs.unshift({
        id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        status: 'COMPLETED',
        summary: `Scheduled vendor payout for Order #${orderId}`,
        timestamp,
      });
      db.jobLogs = db.jobLogs.slice(0, 50);
      store.save();
    }
    return { scheduled: true, orderId };
  }

  if (name === 'PROCESS_WEBHOOK') {
    db.jobLogs.unshift({
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      status: 'COMPLETED',
      summary: `Processed webhook event ${payload.eventId} (${payload.type})`,
      timestamp,
    });
    db.jobLogs = db.jobLogs.slice(0, 50);
    store.save();
    return { processed: true };
  }

  return { ok: true };
}

function initQueue() {
  if (process.env.REDIS_URL && !bullQueue) {
    try {
      const { Queue, Worker } = require('bullmq');
      const IORedis = require('ioredis');
      const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
      bullQueue = new Queue('escrow-nexus-jobs', { connection });
      bullWorker = new Worker(
        'escrow-nexus-jobs',
        async (job) => executeJob(job.name, job.data),
        { connection }
      );
      console.log('[JobQueue] Connected to BullMQ + Redis');
    } catch (err) {
      console.warn('[JobQueue] Redis/BullMQ unavailable, using in-process async worker:', err.message);
      bullQueue = null;
    }
  }
}

async function enqueueJob(name, payload) {
  if (bullQueue) {
    await bullQueue.add(name, payload, { attempts: 3, backoff: { type: 'exponential', delay: 500 } });
    return { mode: 'bullmq', name };
  }
  // In-process asynchronous fallback (non-blocking)
  setImmediate(() => {
    executeJob(name, payload).catch((err) => {
      console.error(`[JobQueue] Fallback job ${name} failed:`, err);
    });
  });
  return { mode: 'in-memory', name };
}

module.exports = {
  initQueue,
  enqueueJob,
  executeJob,
};
