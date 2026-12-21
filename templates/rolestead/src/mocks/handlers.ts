// Rolestead's mock API: the three things the site would email about. Each
// lands in the auth kit's demo outbox, which the page viewer shows, so a
// visitor sees the message a real backend would have sent.
import { http, HttpResponse } from 'msw/http';
import { send } from '../blocks/auth-kit/mocks/http.ts';

interface Mail {
  to: string;
  subject: string;
  text: string;
  link?: string;
}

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

export const rolesteadHandlers = [
  http.post('/api/applications', ({ request }) => mail(request)),
  http.post('/api/alerts', ({ request }) => mail(request)),
  http.post('/api/posts', ({ request }) => mail(request)),
];
