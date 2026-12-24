// Hemlark's mock API: the things the shop emails about. Each lands in
// the auth kit's demo outbox, which the page viewer shows, so a visitor sees
// the message a real backend would have sent.
import { http, HttpResponse } from 'msw/http';
import { send } from '../blocks/auth-kit/mocks/http.ts';
import type { Mail } from '../api';

async function mail(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Partial<Mail>;
  if (!body.to || !body.subject || !body.text) {
    return HttpResponse.json(
      { error: { code: 'invalid', message: 'Nothing to send.' } },
      { status: 400 }
    );
  }
  await send({
    channel: 'email',
    to: body.to,
    subject: body.subject,
    text: body.text,
    link: body.link,
  });
  return HttpResponse.json({ sent: true }, { status: 201 });
}

export const hemlarkHandlers = [
  http.post('/api/receipts', ({ request }) => mail(request)),
  http.post('/api/letters', ({ request }) => mail(request)),
  http.post('/api/gift-cards', ({ request }) => mail(request)),
  http.post('/api/stock-alerts', ({ request }) => mail(request)),
  http.post('/api/questions', ({ request }) => mail(request)),
];
