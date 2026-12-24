import { useId, useState } from 'react';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Card,
  Cell,
  Column,
  Columns,
  CopyButton,
  Flex,
  Grid,
  Group,
  Icon,
  IconText,
  Modal,
  Paragraph,
  Span,
  Stack,
  Strong,
  Tag,
  Title,
  Tooltip,
} from '@allxsmith/bestax-bulma';
import { type DemoAccount } from '../blocks/auth-kit';
import { SoftTag } from '../blocks/marketing-kit';
import { roleOf } from '../content';
import { Address } from './Address';
import { useDemoAction } from './useDemoAction';

/** A detail to copy into a form, with its label over it. */
function CopyRow({
  label,
  value,
  code,
}: {
  label: string;
  value: string;
  code?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Flex alignItems="flex-end" gap="2">
      <Block mb="0" flexGrow="1">
        <Paragraph textSize="7" textColor="grey">
          {label}
        </Paragraph>
        {/* An address may wrap; a password or a code stays one piece. */}
        <Paragraph fontFamily={code ? 'code' : undefined}>
          {code ? value : <Address>{value}</Address>}
        </Paragraph>
      </Block>
      {/* The bubble only says it worked; the button tells a screen reader. */}
      <Tooltip label="Copied" active={copied} disabled describesTrigger={false}>
        <CopyButton
          value={value}
          showLabel={false}
          size="small"
          color={copied ? 'success' : undefined}
          labels={{ copy: `Copy the ${label.toLowerCase()}` }}
          onCopiedChange={setCopied}
        />
      </Tooltip>
    </Flex>
  );
}

/** What the demo changed, in place of a detail it no longer offers. */
function Changed({ children }: { children: string }) {
  return (
    <Paragraph textSize="7" textColor="grey" data-testid="changed">
      <Icon name="circle-info" /> {children}
    </Paragraph>
  );
}

function AccountCard({
  account,
  signedIn,
}: {
  account: DemoAccount;
  signedIn: boolean;
}) {
  const demo = useDemoAction();
  const role = roleOf(account.role);
  const first = account.name.split(' ')[0];
  return (
    <Card
      fullHeight
      display="flex"
      flexDirection="column"
      data-testid="account"
    >
      <Card.Content flexGrow="1" display="flex" flexDirection="column">
        <Flex alignItems="flex-start" gap="3">
          <Avatar
            name={account.name}
            size="48x48"
            color="primary"
            aria-hidden
          />
          <Block mb="0">
            <Title as="h3" textSize="5" textWeight="semibold" mb="1">
              {account.name}
            </Title>
            <Group gap="2">
              {role.color === 'grey' ? (
                <Tag isRounded>{role.label}</Tag>
              ) : (
                <Tag
                  isRounded
                  backgroundColor={role.color}
                  backgroundColorShade="soft"
                >
                  <Span textColor={role.color} colorShade="on-scheme">
                    {role.label}
                  </Span>
                </Tag>
              )}
              {signedIn && (
                <SoftTag icon="circle-check" isRounded>
                  Signed in
                </SoftTag>
              )}
            </Group>
          </Block>
        </Flex>
        <Paragraph mt="4" flexGrow="1">
          {account.about}
        </Paragraph>
        <Box shadow="shadowless" bgColor="scheme-main-bis" p="3" mt="4" mb="0">
          <Stack gap="3">
            <CopyRow label="Email" value={account.email} />
            {account.password ? (
              <CopyRow label="Password" value={account.password} code />
            ) : (
              <Changed>
                Its password changed in this demo. A reset puts it back.
              </Changed>
            )}
            {account.recoveryCode && (
              <CopyRow
                label="Recovery code"
                value={account.recoveryCode}
                code
              />
            )}
          </Stack>
        </Box>
        <Block mt="5" mb="0">
          {signedIn ? (
            <Button
              isFullwidth
              isLoading={demo.isRunning('sign-out')}
              isDisabled={demo.busy}
              onClick={() => demo.run('sign-out')}
            >
              <Icon name="right-from-bracket" />
              <span>Sign out</span>
            </Button>
          ) : (
            <Button
              isFullwidth
              color="primary"
              isLoading={demo.isRunning('sign-in-as', account.email)}
              isDisabled={demo.busy}
              onClick={() => demo.run('sign-in-as', account.email)}
            >
              <Icon name="right-to-bracket" />
              <span>Sign in as {first}</span>
            </Button>
          )}
        </Block>
      </Card.Content>
    </Card>
  );
}

/** First names in a list: "Casey, Rosa and Mateo". */
function namesOf(accounts: DemoAccount[]) {
  const names = accounts.map(account => account.name.split(' ')[0]);
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : names.join('');
}

/** What a reset does: [icon, line]. */
const resets = (accounts: DemoAccount[]): [string, string][] => [
  [
    'users',
    `${namesOf(accounts)} as they were, and any account you made removed`,
  ],
  ['right-from-bracket', "You're signed out, here and in every other tab"],
  ['inbox', 'The demo inbox emptied'],
];

/**
 * The demo accounts, as the mock API gives them, with the inbox and the
 * reset under them. The page viewer lists the same accounts from the same
 * API, so the two always agree.
 */
export function DemoAccounts({
  accounts,
  signedInAs,
}: {
  accounts: DemoAccount[];
  /** The email signed in now, if any. */
  signedInAs?: string;
}) {
  const demo = useDemoAction();
  const [asking, setAsking] = useState(false);
  const resetId = useId();
  return (
    <>
      <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={5}>
        {accounts.map(account => (
          <Cell key={account.email}>
            <AccountCard
              account={account}
              signedIn={account.email === signedInAs}
            />
          </Cell>
        ))}
      </Grid>
      <Box
        shadow="shadowless"
        bgColor="primary"
        backgroundColorShade="soft"
        mt="5"
      >
        <Columns isVCentered>
          <Column isNarrow>
            {/* The tile is a plain Box, on the page's own background. */}
            <Box shadow="shadowless" p="2" mb="0" display="inline-flex">
              <Icon
                name="inbox"
                size="medium"
                textSize="4"
                textColor="primary"
                colorShade="on-scheme"
              />
            </Box>
          </Column>
          <Column>
            <Strong display="block">The mail goes to the demo inbox</Strong>
            <Paragraph>
              Codes and links the mock would email or text show up in the page
              viewer, the round button on the right edge.
            </Paragraph>
          </Column>
          <Column isNarrow>
            <Button
              isLoading={demo.isRunning('reset')}
              isDisabled={demo.busy}
              onClick={() => setAsking(true)}
            >
              <Icon name="rotate-left" />
              <span>Reset the demo</span>
            </Button>
          </Column>
        </Columns>
      </Box>
      {asking && (
        <Modal
          active
          type="card"
          role="alertdialog"
          aria-describedby={resetId}
          onClose={() => setAsking(false)}
          modalCardTitle={
            <Group gap="2" textSize="5" textWeight="semibold">
              <Icon name="rotate-left" />
              <span>Reset the demo?</span>
            </Group>
          }
          modalCardFoot={
            <Buttons isRight flexGrow="1">
              <Button onClick={() => setAsking(false)}>Cancel</Button>
              <Button
                color="danger"
                onClick={() => {
                  setAsking(false);
                  demo.run('reset');
                }}
              >
                <Icon name="rotate-left" />
                <span>Reset the demo</span>
              </Button>
            </Buttons>
          }
        >
          <Paragraph id={resetId} mb="3">
            This puts things back the way the demo started:
          </Paragraph>
          <Stack gap="2" mb="3">
            {resets(accounts).map(([icon, text]) => (
              <IconText
                key={icon}
                iconProps={{ name: icon, textColor: 'grey' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                {text}
              </IconText>
            ))}
          </Stack>
          <Paragraph textColor="grey">
            Passkeys your browser saved for this demo stay in your browser until
            you remove them there.
          </Paragraph>
        </Modal>
      )}
    </>
  );
}
