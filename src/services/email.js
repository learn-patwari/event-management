const nodemailer = require('nodemailer');

let cachedTransporterPromise = null;

async function getTransporter() {
  if (cachedTransporterPromise) return cachedTransporterPromise;

  cachedTransporterPromise = (async () => {
    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && port && user && pass) {
      return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    }

    // Fallback: Ethereal test account (no real email delivery)
    const testAccount = await nodemailer.createTestAccount();
    return nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  })();

  return cachedTransporterPromise;
}

async function sendMail({ to, subject, text }) {
  const transporter = await getTransporter();

  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || 'no-reply@event-management.local',
    to,
    subject,
    text,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    // eslint-disable-next-line no-console
    console.log(`Email preview URL: ${previewUrl}`);
  }

  return info;
}

async function sendEventRegistrationEmail({ userEmail, userName, eventTitle, eventDate, eventTime }) {
  return sendMail({
    to: userEmail,
    subject: `Registration confirmed: ${eventTitle}`,
    text: `Hi ${userName},\n\nYou are registered for: ${eventTitle}\nWhen: ${eventDate} ${eventTime}\n\nThanks,\nEvent Management Platform`,
  });
}

module.exports = {
  sendMail,
  sendEventRegistrationEmail,
};
