import { Card, DescriptionList } from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';
import { PageHeading } from './PageHeading.tsx';

const METHODS: Record<string, string> = {
  password: 'A password',
  passkey: 'A passkey',
  'magic-link': 'An emailed link',
  sso: 'Single sign-on',
  'sign-up': 'Signing up',
  demo: 'The demo account button',
};

// The guard on /app has run, so there's a session.
export function Dashboard() {
  const session = useSession()!;
  return (
    <>
      <PageHeading
        icon="gauge"
        title={`Welcome, ${session.user.name}`}
        data-testid="welcome"
      >
        Your account, as the session the API gave this browser sees it.
      </PageHeading>
      <Card header="This session">
        <DescriptionList hasDividers>
          <DescriptionList.Item label="Email" value={session.user.email} />
          <DescriptionList.Item label="Role" value={session.user.role} />
          <DescriptionList.Item
            label="Signed in with"
            value={
              <span data-testid="method">
                {METHODS[session.session.method] ?? session.session.method}
              </span>
            }
          />
          <DescriptionList.Item
            label="Session started"
            value={new Date(session.session.createdAt).toLocaleString()}
          />
        </DescriptionList>
      </Card>
    </>
  );
}
