const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (nodeEnv === 'test') {
    return 'repairproof_jest_test_only_secret_key_32chars';
  }
  throw new Error(
    'Missing or too-short JWT_SECRET in server/.env (must be at least 16 characters).'
  );
};

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: getJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
