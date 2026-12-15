import {
  Card,
  DescriptionList,
  Group,
  Icon,
  Tag,
} from '@allxsmith/bestax-bulma';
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

// A row's label, with its icon.
function Labelled({ icon, children }: { icon: string; children: string }) {
  return (
    <Group gap="2" alignItems="center">
      <Icon name={icon} size="small" textColor="grey" />
      <span>{children}</span>
    </Group>
  );
}

// The guard on /app has run, so there's a session.
export function Dashboard() {
  const session = useSession()!;
  return (
    <>
      <PageHeading
        icon="table-columns"
        title={`Welcome, ${session.user.name}`}
        data-testid="welcome"
      >
        Your account, as the session the API gave this browser sees it.
      </PageHeading>
      <Card
        header={
          <Group gap="2" alignItems="center">
            <Icon name="key" textColor="grey" />
            <span>This session</span>
          </Group>
        }
      >
        <DescriptionList hasDividers>
          <DescriptionList.Item
            label={<Labelled icon="envelope">Email</Labelled>}
            value={session.user.email}
          />
          <DescriptionList.Item
            label={<Labelled icon="user-gear">Role</Labelled>}
            value={<Tag isRounded>{session.user.role}</Tag>}
          />
          <DescriptionList.Item
            label={<Labelled icon="fingerprint">Signed in with</Labelled>}
            value={
              <span data-testid="method">
                {METHODS[session.session.method] ?? session.session.method}
              </span>
            }
          />
          <DescriptionList.Item
            label={<Labelled icon="clock">Session started</Labelled>}
            value={new Date(session.session.createdAt).toLocaleString()}
          />
        </DescriptionList>
      </Card>
    </>
  );
}
