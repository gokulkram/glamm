import nodemailer from "nodemailer";

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

function getTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

/**
 * Sends an email if SMTP is configured; otherwise logs and no-ops. Never
 * throws — a failed/unconfigured email must never break the calling flow
 * (e.g. registration), same posture as the reward-points granting helpers.
 */
export async function sendMail(opts: { to: string; subject: string; text: string; html: string }): Promise<void> {
  if (!isEmailConfigured()) {
    console.log(`[mailer] SMTP not configured — skipped email "${opts.subject}" to ${opts.to}.`);
    return;
  }
  try {
    await getTransport().sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });
  } catch (error) {
    console.error(`[mailer] Failed to send "${opts.subject}" to ${opts.to}:`, error);
  }
}

export async function sendWelcomeEmail(opts: {
  to: string;
  name: string;
  memberId: string;
  password: string;
}): Promise<void> {
  const loginUrl = `${process.env.NEXTAUTH_URL ?? ""}/login`;
  const subject = "Welcome to Digital Product Hub — your login details";
  const text = [
    `Hi ${opts.name},`,
    ``,
    `Your registration is complete. Here are your login details:`,
    ``,
    `Login link: ${loginUrl}`,
    `Username / Member ID: ${opts.memberId}`,
    `Email: ${opts.to}`,
    `Password: ${opts.password}`,
    ``,
    `Please log in and change your password from your profile.`,
  ].join("\n");
  const html = `
    <p>Hi ${opts.name},</p>
    <p>Your registration is complete. Here are your login details:</p>
    <table cellpadding="6" style="border-collapse:collapse">
      <tr><td><strong>Login link</strong></td><td><a href="${loginUrl}">${loginUrl}</a></td></tr>
      <tr><td><strong>Username / Member ID</strong></td><td>${opts.memberId}</td></tr>
      <tr><td><strong>Email</strong></td><td>${opts.to}</td></tr>
      <tr><td><strong>Password</strong></td><td>${opts.password}</td></tr>
    </table>
    <p>Please log in and change your password from your profile.</p>
  `;
  await sendMail({ to: opts.to, subject, text, html });
}

export async function sendTicketReplyEmail(opts: {
  to: string;
  name: string;
  ticketSubject: string;
  replyMessage: string;
}): Promise<void> {
  const subject = `Re: ${opts.ticketSubject}`;
  const dashboardUrl = `${process.env.NEXTAUTH_URL ?? ""}/dashboard/contact`;
  const text = [
    `Hi ${opts.name},`,
    ``,
    `You have a new reply to your message "${opts.ticketSubject}":`,
    ``,
    opts.replyMessage,
    ``,
    `View and reply from your Mailbox: ${dashboardUrl}`,
  ].join("\n");
  const html = `
    <p>Hi ${opts.name},</p>
    <p>You have a new reply to your message "<strong>${opts.ticketSubject}</strong>":</p>
    <blockquote style="margin:0;padding:12px;border-left:3px solid #ccc;white-space:pre-wrap">${opts.replyMessage}</blockquote>
    <p><a href="${dashboardUrl}">View and reply from your Mailbox</a></p>
  `;
  await sendMail({ to: opts.to, subject, text, html });
}
