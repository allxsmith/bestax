import { Content, Icon, Media } from '@allxsmith/bestax-bulma';
import { AuthLayout, BackLink } from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';

// The pages the sign-up form's terms box links to. They describe this demo
// as it is, and a template with real users replaces them with its own.

export function Terms() {
  return (
    <AuthLayout
      icon="file-lines"
      title="Terms of service"
      intro={`${authConfig.appName} is a demo. Its accounts, messages and data live only in this browser, and nothing you enter leaves it.`}
      footer={<BackLink to="/sign-up">Back to sign up</BackLink>}
    >
      {[
        'Use it to try the sign-up and sign-in flows.',
        "Don't enter a password you use anywhere else, since the demo is not a place to keep one.",
        "Resetting the demo, or clearing this site's data in your browser, deletes every account here.",
      ].map(term => (
        <Media key={term} mb="3">
          <Media.Left>
            <Icon name="circle-check" textColor="primary" />
          </Media.Left>
          <Media.Content>{term}</Media.Content>
        </Media>
      ))}
    </AuthLayout>
  );
}

export function Privacy() {
  return (
    <AuthLayout
      icon="user-shield"
      title="Privacy policy"
      footer={<BackLink to="/sign-up">Back to sign up</BackLink>}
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
