const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TRACKING_REGEX = /^RP-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

const randomSegment = (length) => {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return out;
};

const generateTrackingCode = () => `RP-${randomSegment(4)}-${randomSegment(4)}`;

const generateUniqueTrackingCode = async (RepairJob) => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = generateTrackingCode();
    const exists = await RepairJob.exists({ trackingCode: code });
    if (!exists) return code;
  }
  throw new Error('Unable to generate a unique tracking code. Please retry.');
};

const generateUniqueQuoteNumber = async (Quotation) => {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const quoteNumber = `QT-${year}-${randomSegment(6)}`;
    const exists = await Quotation.exists({ quoteNumber });
    if (!exists) return quoteNumber;
  }
  throw new Error('Unable to generate a unique quotation number. Please retry.');
};

const normalizeTrackingCode = (code) => String(code || '').trim().toUpperCase();

const isValidTrackingCode = (code) => TRACKING_REGEX.test(normalizeTrackingCode(code));

module.exports = {
  generateTrackingCode,
  generateUniqueTrackingCode,
  generateUniqueQuoteNumber,
  normalizeTrackingCode,
  isValidTrackingCode,
  TRACKING_REGEX,
};
