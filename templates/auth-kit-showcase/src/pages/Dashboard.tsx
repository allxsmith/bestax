import {
  Card,
  DescriptionList,
  Group,
  Icon,
  Tag,
} from '@allxsmith/bestax-bulma';
import { PageHeading, useSession } from '../blocks/auth-kit';
import { roleOf } from '../content';

/** How the session began, as a person would say it. */
const METHODS: Record<string, string> = {
  password: 'A password',
  passkey: 'A passkey',
  'magic-link': 'An emailed link',
  sso: 'Single sign-on',
  'sign-up': 'Signing up',
  demo: 'The demo account button',
};

/** A row's label, with its icon. */
function Labelled({ icon, children }: { icon: string; children: string }) {
  return (
    <Group gap="2" alignItems="center">
      <Icon name={icon} size="small" textColor="grey" />
      <span>{children}</span>
    </Group>
  );
}

/** The app's first page: the account, as the session sees it. */
export function Dashboard() {
  // The guard on /app has run, so there's a session.
  const session = useSession()!;
  return (
    <>
      <PageHeading icon="table-columns" title={`Welcome, ${session.user.name}`}>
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
            value={<Tag isRounded>{roleOf(session.user.role).label}</Tag>}
          />
          <DescriptionList.Item
            label={<Labelled icon="fingerprint">Signed in with</Labelled>}
            value={METHODS[session.session.method] ?? session.session.method}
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
