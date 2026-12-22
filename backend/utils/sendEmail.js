const nodemailer = require("nodemailer");

const port = Number(process.env.SMTP_PORT) || 465;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port,
  secure: port === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const escapeHtml = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

const buildHtml = ({ title, text, buttonText, url }) => `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e5e5;border-radius:8px">
    <h2>${escapeHtml(title)}</h2>

    <p style="color:#444;line-height:1.5">
      ${escapeHtml(text)}
    </p>

    <a href="${escapeHtml(url)}"
      style="display:inline-block;margin:16px 0;padding:12px 20px;background:#3676B5;color:#fff;text-decoration:none;border-radius:6px">
      ${escapeHtml(buttonText)}
    </a>

    <p style="color:#888;font-size:12px">
      If the button does not work, copy this link:<br>
      ${escapeHtml(url)}
    </p>
  </div>
`;

async function sendEmail({ to, subject, title, text, buttonText, url }) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("SMTP credentials are not configured");
  }

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text: `${text}\n\n${url}`,
    html: buildHtml({ title, text, buttonText, url }),
  });
}

module.exports = { sendEmail, transporter };
