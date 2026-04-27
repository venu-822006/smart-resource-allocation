const nodemailer = require('nodemailer');
const { google } = require('googleapis');

// 1. Setup the OAuth2 client
const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "https://developers.google.com/oauthplayground"
);

// 2. Set the Refresh Token we just generated
oAuth2Client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });

async function sendEmail(options) {
  try {
    // 3. Generate a fresh Access Token automatically
    const accessToken = await oAuth2Client.getAccessToken();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.SMTP_USER,
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
        accessToken: accessToken.token,
      },
    });

    const mailOptions = {
      from: `SmartVCS <${process.env.SMTP_USER}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      // html: options.html (if you have HTML templates)
    };

    await transporter.sendMail(mailOptions);
    console.log('📧 Email sent successfully');
  } catch (error) {
    console.error('❌ Email send failed:', error);
  }
}

module.exports = sendEmail;