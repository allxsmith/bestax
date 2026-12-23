import { authConfig } from './blocks/auth-kit';
import { saveFile } from './blocks/file-save';
import { day, money, type Customer, type Invoice } from './api';

const STATUS: Record<Invoice['status'], string> = {
  Paid: 'Paid in full',
  Open: 'Open, not paid yet',
  Refunded: 'Refunded in full',
};

/** An invoice as plain text, which opens anywhere. */
function invoiceText(invoice: Invoice, customer: Customer) {
  const facts = [
    ['Invoice', invoice.id],
    ['Date', day(invoice.date)],
    ['Status', STATUS[invoice.status]],
    ['Billed to', customer.name],
    ['', customer.owner],
    ['', customer.email],
    ['For', 'Workspace subscription, one month'],
    ['Amount', money(invoice.amount)],
  ];
  return [
    authConfig.appName,
    '',
    ...facts.map(([label, value]) => `${label.padEnd(12)}${value}`),
    '',
    'A made-up invoice from a demo. Nothing is owed.',
    '',
  ].join('\n');
}

/** Saves an invoice to the visitor's machine, named after its number. */
export function saveInvoice(invoice: Invoice, customer: Customer) {
  saveFile(`${invoice.id}.txt`, invoiceText(invoice, customer), 'text/plain');
}
