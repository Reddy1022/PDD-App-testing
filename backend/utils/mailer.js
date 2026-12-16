const nodemailer = require('nodemailer');

const isSmtpConfigured = () => {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  return Boolean(
    user &&
      pass &&
      user !== 'your_gmail@gmail.com' &&
      pass !== 'your_gmail_app_password'
  );
};

const createTransporter = () => {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS.trim(),
    },
  });
};

const sendRoomInviteEmail = async ({
  toEmail,
  inviterName,
  roomName,
  roomId,
  inviteUrl,
}) => {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      configured: false,
      reason: 'SMTP_NOT_CONFIGURED',
    };
  }

  const transporter = createTransporter();
  const fromAddress = (process.env.SMTP_FROM || process.env.SMTP_USER).trim();

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; background: #0b1021; color: #f1f5f9; padding: 32px; border-radius: 12px; max-width: 560px; margin: auto;">
      <h2 style="color: #a78bfa; margin-top: 0;">CodeConnect Room Invitation</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1;">
        <strong>${inviterName}</strong> invited you to collaborate in real time on <strong>${roomName}</strong>.
      </p>
      <div style="background: #131c36; border: 1px solid #27355e; padding: 14px 18px; border-radius: 10px; margin: 20px 0;">
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">Room ID</p>
        <p style="margin: 4px 0 0; font-size: 18px; font-family: monospace; font-weight: bold; color: #c4b5fd;">${roomId}</p>
      </div>
      <a href="${inviteUrl}" style="display: inline-block; background: #7c3aed; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 22px; border-radius: 10px;">
        Join Coding Room
      </a>
      <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
        Or copy this link into your browser: <br />
        <span style="color: #a78bfa;">${inviteUrl}</span>
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"CodeConnect" <${fromAddress}>`,
    to: toEmail,
    subject: `${inviterName} invited you to CodeConnect Room: ${roomName} (${roomId})`,
    text: `${inviterName} invited you to collaborate in "${roomName}" (Room ID: ${roomId}).\n\nJoin here: ${inviteUrl}`,
    html,
  });

  return { sent: true, configured: true };
};

module.exports = {
  isSmtpConfigured,
  sendRoomInviteEmail,
};
