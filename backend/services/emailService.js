const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const logger = require('../utils/logger');

const OAuth2 = google.auth.OAuth2;

const createTransporter = async () => {
  const oauth2Client = new OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'https://developers.google.com/oauthplayground'
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN
  });

  const accessToken = await new Promise((resolve, reject) => {
    oauth2Client.getAccessToken((err, token) => {
      if (err) reject(new Error('Failed to generate Gmail access token'));
      else resolve(token);
    });
  });

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user: process.env.SMTP_USER,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
      accessToken
    }
  });
};

exports.sendCriticalNeedAlert = async (need, coordinators = []) => {
  try {
    if (!coordinators.length) return;
    const transporter = await createTransporter();

    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;">
        <h2 style="color:#dc2626;margin-top:0">🚨 Critical Need Alert</h2>
        <p style="font-size:16px"><strong>${need.title}</strong> has been flagged as <strong>CRITICAL</strong>.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">
          <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9"><strong>Location</strong></td><td style="text-align:right">${need.location?.area || '-'}, ${need.location?.city || '-'}</td></tr>
          <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9"><strong>Category</strong></td><td style="text-align:right">${need.category}</td></tr>
          <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9"><strong>People Affected</strong></td><td style="text-align:right">${need.affectedCount || 'Unknown'}</td></tr>
          <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9"><strong>Volunteers Required</strong></td><td style="text-align:right">${need.volunteersRequired || 1}</td></tr>
        </table>
        <p style="color:#475569;line-height:1.5">${need.description}</p>
        <a href="${process.env.CLIENT_URL}/needs/${need._id}" 
           style="display:inline-block;margin-top:16px;padding:10px 20px;background:#0f4dd8;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">
           Open in Dashboard →
        </a>
      </div>
    `;

    await transporter.sendMail({
      from: `"SmartVCS Command" <${process.env.SMTP_USER}>`,
      to: coordinators.map(c => c.email).join(', '),
      subject: `[CRITICAL] ${need.title} — Immediate Action Required`,
      html
    });

    logger.info(`Critical need email dispatched to ${coordinators.length} coordinators`);
  } catch (err) {
    logger.error('Email dispatch failed:', err.message);
  }
};