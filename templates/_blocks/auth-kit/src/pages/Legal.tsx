import { Link } from 'react-router';
import { Content } from '@allxsmith/bestax-bulma';
import { AuthLayout } from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';

// The pages the sign-up form's terms box links to. They describe this demo
// as it is, and a template with real users replaces them with its own.

export function Terms() {
  return (
    <AuthLayout
      title="Terms of service"
      footer={<Link to="/sign-up">Back to sign up</Link>}
    >
      <Content>
        <p>
          {authConfig.appName} is a demo. Its accounts, messages and data live
          only in this browser, and nothing you enter leaves it.
        </p>
        <ul>
          <li>Use it to try the sign-up and sign-in flows.</li>
          <li>
            Don't enter a password you use anywhere else, since the demo is not
            a place to keep one.
          </li>
          <li>
            Resetting the demo, or clearing this site's data in your browser,
            deletes every account here.
          </li>
        </ul>
      </Content>
    </AuthLayout>
  );
}

export function Privacy() {
  return (
    <AuthLayout
      title="Privacy policy"
      footer={<Link to="/sign-up">Back to sign up</Link>}
    >
      <Content>
        <p>
          {authConfig.appName} keeps what you enter in your browser's own
          storage. No server receives it, and the demo sends no email or text
          message: the demo inbox shows what it would have sent.
        </p>
        <p>
          A passkey you make here is saved by your device or password manager
          under this site's address, like any passkey. You can delete it there
          at any time.
        </p>
      </Content>
    </AuthLayout>
  );
}
