// The site's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does. Each call asks the server to send one email.
import { post } from './blocks/auth-kit';

interface Mail {
  to: string;
  subject: string;
  text: string;
  link?: string;
}

export const api = {
  /** Sends an application, and its copy to the applicant. */
  apply: (mail: Mail) => post('/api/applications', mail),
  /** Saves a search's alert, and confirms it by email. */
  saveAlert: (mail: Mail) => post('/api/alerts', mail),
  /** Posts a job, and sends the employer a receipt. */
  postJob: (mail: Mail) => post('/api/posts', mail),
};
