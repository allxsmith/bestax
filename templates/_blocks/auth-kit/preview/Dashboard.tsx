import {
  Box,
  Container,
  DescriptionList,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from './blocks/auth-kit';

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
    <Section>
      <Container>
        <Title as="h1" data-testid="welcome">
          Welcome, {session.user.name}
        </Title>
        <Box>
          <DescriptionList>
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
        </Box>
      </Container>
    </Section>
  );
}
