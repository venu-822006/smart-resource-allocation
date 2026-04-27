// ── helpers.js ────────────────────────────────────────────────────────────
const haversineDistance = (lat1, lng1, lat2, lng2) => {
  const R   = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a   = Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const paginate = (query = {}, page = 1, limit = 20) => ({
  skip:  (parseInt(page) - 1) * parseInt(limit),
  limit: Math.min(parseInt(limit), 100),
});

const slugify = (str) =>
  str.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const capitalize = (str) => str?.charAt(0).toUpperCase() + str?.slice(1).toLowerCase();

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const buildApiResponse = (success, data, message, meta = {}) => ({
  success,
  ...(message && { message }),
  ...(data    && { data }),
  ...meta,
  timestamp: new Date().toISOString(),
});

const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

module.exports = { haversineDistance, paginate, slugify, capitalize, randomBetween, buildApiResponse, daysAgo };