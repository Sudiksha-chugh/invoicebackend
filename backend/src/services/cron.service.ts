import cron from 'node-cron';
import { markOverdueInvoices } from '../modules/invoices/invoice.service.js';
import { env } from '../config/env.js';

export function startCronJobs(): void {
  if (env.NODE_ENV === 'test') return;

  // Run daily at 1:00 AM — mark sent invoices past due date as overdue
  cron.schedule('0 1 * * *', async () => {
    try {
      const count = await markOverdueInvoices();
      if (count > 0) {
        console.log(`Marked ${count} invoice(s) as overdue`);
      }
    } catch (err) {
      console.error('Overdue invoice cron failed:', err);
    }
  });
}
