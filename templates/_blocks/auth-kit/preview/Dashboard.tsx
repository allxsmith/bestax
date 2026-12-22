import { useState } from 'react';
import {
  Form,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Button,
  Card,
  Code,
  DescriptionList,
  Group,
  Icon,
  Paragraph,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  FormError,
  PageHeading,
  post,
  StepUpDialog,
  useSession,
  withStepUp,
} from './blocks/auth-kit';

// The export key sits behind a fresh check: the mock answers `step_up`
// until the session has confirmed it's the owner (preview/mocks.ts), and
// withStepUp turns that into the dialog's question, then asks again.
export const dashboardAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, () => post<{ key: string }>('/api/workspace/export-key'));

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
  const result = useActionData<typeof dashboardAction>();
  const busy = useNavigation().state === 'submitting';
  // The check's dialog shows until it's put away; the next answer opens it
  // anew.
  const [closed, setClosed] = useState<typeof result>(undefined);
  const stepUp =
    result && result !== closed && 'stepUp' in result ? result : undefined;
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
      <Card
        mt="5"
        header={
          <Group gap="2" alignItems="center">
            <Icon name="file-export" textColor="grey" />
            <span>Export key</span>
          </Group>
        }
      >
        <Paragraph textColor="grey" mb="4">
          An app's own page behind a fresh check: showing the key asks you to
          confirm it's you, unless you did in the last five minutes.
        </Paragraph>
        <FormError
          error={
            result && !('stepUp' in result) && 'error' in result
              ? result.error
              : undefined
          }
        />
        {result && 'done' in result ? (
          <Code data-testid="export-key">{result.done.key}</Code>
        ) : (
          <Form method="post" preventScrollReset>
            <Button type="submit" isLoading={busy && !stepUp}>
              <Icon name="eye" />
              <span>Show the export key</span>
            </Button>
          </Form>
        )}
      </Card>
      {stepUp && (
        <StepUpDialog
          {...stepUp.stepUp}
          what="Showing the export key"
          error={stepUp.error}
          onClose={() => setClosed(result)}
        />
      )}
    </>
  );
}
