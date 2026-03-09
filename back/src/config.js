import dotenv from 'dotenv';

dotenv.config();

const required = ['JWT_SECRET', 'VOTE_QUESTION', 'QR1_LABEL', 'QR2_LABEL', 'QR3_LABEL', 'QR_STORAGE_PATH', 'DB_URL'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const now = new Date();
const expiryFromDate = process.env.VOTE_EXPIRY_DATE ? new Date(process.env.VOTE_EXPIRY_DATE) : null;
const durationHours = process.env.VOTE_DURATION_HOURS ? Number(process.env.VOTE_DURATION_HOURS) : null;

let voteEndsAt = expiryFromDate;
if (!voteEndsAt) {
  const hours = Number.isFinite(durationHours) ? durationHours : 24;
  voteEndsAt = new Date(now.getTime() + (hours * 60 * 60 * 1000));
}

if (Number.isNaN(voteEndsAt.getTime())) {
  throw new Error('Invalid vote expiry configuration');
}

const choices = [
  { id: 1, label: process.env.QR1_LABEL },
  { id: 2, label: process.env.QR2_LABEL },
  { id: 3, label: process.env.QR3_LABEL }
];

export default {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET,
  question: process.env.VOTE_QUESTION,
  qrStoragePath: process.env.QR_STORAGE_PATH,
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:8080',
  voteEndsAt,
  dbUrl: process.env.DB_URL,
  dbRetryIntervalMs: Number(process.env.DB_RETRY_INTERVAL_MS || 3000),
  dbMaxRetries: Number(process.env.DB_MAX_RETRIES || 20),
  choices
};
