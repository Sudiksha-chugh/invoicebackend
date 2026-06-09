import nodemailer from 'nodemailer';
import { env, isEmailConfigured } from '../config/env.js';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!isEmailConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT),
      secure: Number(env.SMTP_PORT) === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export async function sendInvoiceEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const mailer = getTransporter();
  if (!mailer || !env.EMAIL_FROM) return false;

  await mailer.sendMail({
    from: env.EMAIL_FROM,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });

  return true;
}
