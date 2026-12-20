import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  RadioCard,
  ScrollArea,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Switch,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { useColorMode, type ColorMode } from '../blocks/color-scheme';
import { ENDPOINT, MODELS, WORKSPACE } from '../chat/seed.ts';
import { useChats } from '../chat/store.tsx';
import { useSettings, type Settings as SettingsShape } from '../settings.tsx';

const SECTIONS = [
  { id: 'appearance', label: 'Appearance', icon: 'palette' },
  { id: 'chatting', label: 'Chatting', icon: 'comments' },
  { id: 'commands', label: 'Commands', icon: 'terminal' },
  { id: 'data', label: 'Your data', icon: 'database' },
  { id: 'account', label: 'Account', icon: 'user' },
] as const;

/** A section of the page: a Box with its icon, title and line, then its rows. */
function Section({
  id,
  text,
  children,
}: {
  id: (typeof SECTIONS)[number]['id'];
  text: string;
  children: ReactNode;
}) {
  const section = SECTIONS.find(s => s.id === id)!;
  return (
    <Box id={id} p="0" mb="5" role="region" aria-labelledby={`${id}-title`}>
      <Flex
        alignItems="flex-start"
        gap="3"
        p="4"
        style={{ borderBottom: '1px solid var(--bulma-border-weak)' }}
      >
        <Icon
          name={section.icon}
          size="medium"
          bgColor="primary"
          backgroundColorShade="soft"
          textColor="primary"
          colorShade="on-scheme"
          radius="normal"
        />
        <Span>
          <Title as="h2" size="5" mb="1" id={`${id}-title`}>
            {section.label}
          </Title>
          <Paragraph textSize="7">{text}</Paragraph>
        </Span>
      </Flex>
      {children}
    </Box>
  );
}

/** A setting: its label and a line about it, with its control beside it. */
function Row({
  label,
  help,
  htmlFor,
  children,
}: {
  label: string;
  help?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <Columns
      isVCentered
      isMobile={false}
      mx="0"
      my="0"
      px="2"
      py="2"
      style={{ borderTop: '1px solid var(--bulma-border-weak)' }}
    >
      <Column>
        {/* A label for the control in the other column: Field's label sits
            over its control, and this one sits beside it. */}
        <label htmlFor={htmlFor}>
          <Strong display="block">{label}</Strong>
        </label>
        {help && (
          <Span display="block" textSize="7" textColor="grey">
            {help}
          </Span>
        )}
      </Column>
      <Column isNarrow>{children}</Column>
    </Columns>
  );
}

/** Saves the chats as one JSON file, from a link the page clicks for you. */
function saveJson(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * Settings: how Slatewing looks and works for the signed-in person. Each
 * setting does what it says, kept in the browser, and the account's own
 * pages are the auth kit's, linked from the last section.
 */
export function Settings() {
  const { settings, set } = useSettings();
  const { mode, setMode } = useColorMode();
  const store = useChats();
  const session = useSession();
  const [sure, setSure] = useState(false);
  const toggle =
    (key: keyof SettingsShape) => (event: { target: { checked: boolean } }) =>
      set({ [key]: event.target.checked });

  return (
    <ScrollArea
      orientation="vertical"
      flexGrow="1"
      aria-label="Settings"
      style={{ minHeight: 0 }}
    >
      <Flex px="5" py="5" justifyContent="center">
        <Flex flexDirection="column" flexGrow="1" style={{ maxWidth: '60rem' }}>
          <Title as="h2" size="3" mb="1">
            Settings
          </Title>
          <Paragraph mb="5">
            How Slatewing looks and works for you in {WORKSPACE.name}.
          </Paragraph>
          <Columns>
            <Column isNarrow displayTouch="none">
              <TableOfContents
                items={SECTIONS.map(s => ({ id: s.id, label: s.label }))}
                isSticky
                labels={{ title: 'On this page' }}
                style={{ width: '12rem' }}
              />
            </Column>
            <Column>
              <Section
                id="appearance"
                text="Light, dark, or whatever your system uses."
              >
                <Row label="Theme">
                  <SegmentedControl
                    aria-label="Theme"
                    size="small"
                    color="primary"
                    value={mode}
                    onChange={value => setMode(value as ColorMode)}
                  >
                    <SegmentedControl.Segment value="light">
                      <Icon name="sun" />
                      <span>Light</span>
                    </SegmentedControl.Segment>
                    <SegmentedControl.Segment value="dark">
                      <Icon name="moon" />
                      <span>Dark</span>
                    </SegmentedControl.Segment>
                    <SegmentedControl.Segment value="system">
                      <Icon name="desktop" />
                      <span>System</span>
                    </SegmentedControl.Segment>
                  </SegmentedControl>
                </Row>
                <Row
                  label="Wrap long lines in code"
                  help="In replies. The side panel keeps a file's lines whole."
                  htmlFor="wrap-code"
                >
                  <Switch
                    id="wrap-code"
                    color="primary"
                    checked={settings.wrapCode}
                    onChange={toggle('wrapCode')}
                  />
                </Row>
              </Section>
              <Section
                id="chatting"
                text="What a new chat starts with, and how replies show."
              >
                <Row
                  label="Default model"
                  help="Each chat can still switch."
                  htmlFor="default-model"
                >
                  <Select
                    id="default-model"
                    size="small"
                    value={settings.defaultModel}
                    onChange={event => {
                      set({ defaultModel: event.target.value });
                      store.setModelId(event.target.value);
                    }}
                  >
                    {[...MODELS, ENDPOINT].map(model => (
                      <option key={model.id} value={model.id}>
                        {model.name}
                      </option>
                    ))}
                  </Select>
                </Row>
                <Row
                  label="Send with Enter"
                  help="Off, Ctrl+Enter sends and Enter adds a line."
                  htmlFor="send-enter"
                >
                  <Switch
                    id="send-enter"
                    color="primary"
                    checked={settings.sendWithEnter}
                    onChange={toggle('sendWithEnter')}
                  />
                </Row>
                <Row
                  label="Show the steps Slatewing takes"
                  help="Files it read and commands it ran, folded over each reply."
                  htmlFor="show-steps"
                >
                  <Switch
                    id="show-steps"
                    color="primary"
                    checked={settings.showSteps}
                    onChange={toggle('showSteps')}
                  />
                </Row>
              </Section>
              <Section
                id="commands"
                text="Slatewing runs commands in a sandbox copy of a project, and asks first."
              >
                <Columns px="4" py="4" mb="0">
                  <Column>
                    <RadioCard
                      name="ask-for"
                      value="every"
                      color="primary"
                      checked={settings.askFor === 'every'}
                      onChange={() => set({ askFor: 'every' })}
                      title="Ask every time"
                      description="Nothing runs until you say yes."
                    />
                  </Column>
                  <Column>
                    <RadioCard
                      name="ask-for"
                      value="changes"
                      color="primary"
                      checked={settings.askFor === 'changes'}
                      onChange={() => set({ askFor: 'changes' })}
                      title="Ask for changes only"
                      description="Tests and read-only commands run on their own."
                    />
                  </Column>
                </Columns>
              </Section>
              <Section
                id="data"
                text="Your chats belong to you. Take them with you, or clear them out."
              >
                <Row
                  label="Keep chats for"
                  help="In this demo, chats last for the visit."
                  htmlFor="keep-for"
                >
                  <Select
                    id="keep-for"
                    size="small"
                    value={settings.keepFor}
                    onChange={event =>
                      set({
                        keepFor: event.target.value as SettingsShape['keepFor'],
                      })
                    }
                  >
                    <option value="forever">Forever</option>
                    <option value="90">90 days</option>
                    <option value="30">30 days</option>
                  </Select>
                </Row>
                <Row
                  label="Export or delete"
                  help="An export is one JSON file of every chat."
                >
                  <Buttons mb="0">
                    <Button
                      size="small"
                      onClick={() =>
                        saveJson(
                          'slatewing-chats.json',
                          store.chats.map(chat => ({
                            ...chat,
                            messages: store.messagesOf(chat.id),
                          }))
                        )
                      }
                    >
                      <Icon name="download" />
                      <span>Export all chats</span>
                    </Button>
                    <Button
                      size="small"
                      color="danger"
                      isOutlined={!sure}
                      onClick={() => {
                        if (!sure) return setSure(true);
                        store.clear();
                        setSure(false);
                      }}
                    >
                      <Icon name="trash" />
                      <span>
                        {sure ? 'Yes, delete them all' : 'Delete all chats'}
                      </span>
                    </Button>
                  </Buttons>
                </Row>
              </Section>
              <Section
                id="account"
                text="Sign-in, passkeys, two-step sign-in and sessions."
              >
                <Flex alignItems="center" gap="3" p="4" flexWrap="wrap">
                  <Avatar
                    name={session?.user.name ?? 'You'}
                    color="primary"
                    size={36}
                  />
                  <Span flexGrow="1">
                    <Strong display="block">{session?.user.name}</Strong>
                    <Span textSize="7" textColor="grey">
                      {session?.user.email}
                    </Span>
                  </Span>
                  <Button as={Link} to="/app/account/security" size="small">
                    <span>Manage account</span>
                    <Icon name="arrow-right" />
                  </Button>
                </Flex>
              </Section>
            </Column>
          </Columns>
        </Flex>
      </Flex>
    </ScrollArea>
  );
}
