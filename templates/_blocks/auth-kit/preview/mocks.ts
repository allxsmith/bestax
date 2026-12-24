// The preview's own mock API, beside the kit's: one endpoint behind a fresh
// check, the way an app's own handlers ask for one.
import { http, HttpResponse } from 'msw/http';
import { requireFreshCheck } from './blocks/auth-kit/mocks/freshCheck.ts';

export const previewHandlers = [
  // The workspace's export key, invented, and shown only to a session that
  // confirmed it's the owner in the last five minutes.
  http.post('/api/workspace/export-key', async ({ cookies }) => {
    const asking = await requireFreshCheck(cookies);
    if ('refused' in asking) return asking.refused;
    return HttpResponse.json({
      key: `lark_demo_${asking.user.id.replaceAll('-', '').slice(0, 20)}`,
    });
  }),
];
