import { useState } from 'react';
import {
  Form,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Control,
  Dialog,
  Dropzone,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  Progress,
  Select,
  Span,
  Strong,
  Switch,
  Toast,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { SectionBox } from '../blocks/section-box';
import { errorMessage } from '../blocks/auth-kit';
import { adminApi, type Settings as SettingsData } from '../api';
import { PageHeader } from '../composites/PageHeader';

export async function settingsLoader() {
  return adminApi.settings();
}

export async function settingsAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    await adminApi.saveSettings({
      name: String(form.get('name') ?? ''),
      address: String(form.get('address') ?? ''),
      timeZone: String(form.get('timeZone') ?? ''),
      currency: String(form.get('currency') ?? ''),
      alerts: {
        payments: form.get('payments') === 'on',
        signups: form.get('signups') === 'on',
        weekly: form.get('weekly') === 'on',
        downtime: form.get('downtime') === 'on',
      },
    });
    // When, so each save is a new result, and its toast a new one.
    return { saved: Date.now() };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

const ALERTS: {
  key: keyof SettingsData['alerts'];
  icon: string;
  title: string;
  text: string;
}[] = [
  {
    key: 'payments',
    icon: 'credit-card',
    title: 'Failed payments',
    text: 'When a card is declined, and again before the workspace locks.',
  },
  {
    key: 'signups',
    icon: 'user-plus',
    title: 'New signups',
    text: 'A daily digest of the workspaces that joined.',
  },
  {
    key: 'weekly',
    icon: 'chart-line',
    title: 'Weekly revenue report',
    text: 'MRR, churn and plan moves, every Monday.',
  },
  {
    key: 'downtime',
    icon: 'server',
    title: 'Downtime',
    text: "The moment the API's error rate passes 1%.",
  },
];

const ZONES = [
  ['America/Toronto', '(UTC−05:00) Toronto'],
  ['America/Mexico_City', '(UTC−06:00) Mexico City'],
  ['Europe/Dublin', '(UTC+00:00) Dublin'],
  ['Europe/Berlin', '(UTC+01:00) Berlin'],
  ['Africa/Nairobi', '(UTC+03:00) Nairobi'],
  ['Asia/Kolkata', '(UTC+05:30) Kolkata'],
  ['Asia/Tokyo', '(UTC+09:00) Tokyo'],
];

export function Settings() {
  const { settings } = useLoaderData<typeof settingsLoader>();
  const result = useActionData<typeof settingsAction>();
  const busy = useNavigation().state === 'submitting';
  const [logo, setLogo] = useState<File[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);

  return (
    <>
      <PageHeader
        title="General"
        description="Your workspace's name and address, and the alerts the team gets."
      />
      {/* Keyed on what's saved, so its fields follow a save or a reset of the
          demo data rather than keep what they first showed. */}
      <Form method="post" key={JSON.stringify(settings)}>
        <Columns>
          <Column sizeDesktop="two-thirds">
            <SectionBox
              icon="building"
              title="Workspace"
              note="How the admin names itself to your team"
              mb="4"
              flush
            >
              {result && 'error' in result && (
                <PaleNotice color="danger" role="alert" mx="5">
                  {result.error}
                </PaleNotice>
              )}
              <Columns isMultiline px="5" mb="0">
                <Column sizeTablet="half">
                  <Input
                    label="Name"
                    name="name"
                    defaultValue={settings.name}
                    required
                  />
                </Column>
                <Column sizeTablet="half">
                  <Field label="Address">
                    <Field hasAddons mb="1">
                      <Control>
                        <Button isStatic type="button">
                          admin.
                        </Button>
                      </Control>
                      <Control isExpanded>
                        <Input
                          name="address"
                          aria-label="Address"
                          aria-describedby="address-help"
                          defaultValue={settings.address}
                        />
                      </Control>
                    </Field>
                    <Paragraph id="address-help" textSize="7" textColor="grey">
                      Where your team signs in
                    </Paragraph>
                  </Field>
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label="Time zone"
                    name="timeZone"
                    defaultValue={settings.timeZone}
                    isFullwidth
                  >
                    {ZONES.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label="Currency"
                    name="currency"
                    defaultValue={settings.currency}
                    isFullwidth
                  >
                    <option value="USD">US dollar (USD)</option>
                    <option value="CAD">Canadian dollar (CAD)</option>
                    <option value="EUR">Euro (EUR)</option>
                    <option value="JPY">Japanese yen (JPY)</option>
                  </Select>
                </Column>
                <Column size="full">
                  <Dropzone
                    label="Logo"
                    hint="SVG or PNG, square, up to 1 MB"
                    accept="image/svg+xml,image/png"
                    maxSize={1024 * 1024}
                    files={logo}
                    onFilesChange={setLogo}
                  />
                </Column>
              </Columns>
              {/* On a phone the two don't fit a row, so they wrap, each at
                  the end, rather than push Cancel past the fields' edge. */}
              <Flex
                justifyContent="flex-end"
                flexWrap="wrap"
                gap="2"
                px="5"
                py="4"
              >
                <Button type="reset" color="text">
                  Cancel
                </Button>
                <Button type="submit" color="primary" isLoading={busy}>
                  <Icon name="floppy-disk" />
                  <Span>Save changes</Span>
                </Button>
              </Flex>
            </SectionBox>
            <SectionBox
              icon="bell"
              title="Alerts"
              note="What the team hears about, by email and in the bell"
            >
              {ALERTS.map(alert => (
                <Flex key={alert.key} alignItems="flex-start" gap="3" py="3">
                  {/* On a phone the title has the room the icon took. */}
                  <Icon
                    name={alert.icon}
                    textColor="grey"
                    displayMobile="none"
                  />
                  <Box
                    p="0"
                    mb="0"
                    hasShadow={false}
                    bgColor="inherit"
                    flexGrow="1"
                  >
                    <Strong>{alert.title}</Strong>
                    <Paragraph textSize="7" textColor="grey">
                      {alert.text}
                    </Paragraph>
                  </Box>
                  <Switch
                    name={alert.key}
                    defaultChecked={settings.alerts[alert.key]}
                    aria-label={alert.title}
                    color="primary"
                  />
                </Flex>
              ))}
            </SectionBox>
          </Column>
          <Column sizeDesktop="one-third">
            <SectionBox
              icon="gauge"
              title="Plan"
              note="Mossgate Admin, Growth"
              mb="4"
            >
              <Flex justifyContent="space-between" mb="1">
                <Span textColor="grey">Admins</Span>
                <Strong>5 of 10</Strong>
              </Flex>
              <Progress
                value={5}
                max={10}
                size="small"
                color="primary"
                aria-label="Admins"
              />
              <Flex justifyContent="space-between" mb="1">
                <Span textColor="grey">API calls this month</Span>
                <Strong>72M of 100M</Strong>
              </Flex>
              <Progress
                value={72}
                max={100}
                size="small"
                color="warning"
                aria-label="API calls this month"
              />
              <Button isFullwidth type="button">
                <Icon name="credit-card" />
                <Span>Manage plan</Span>
              </Button>
            </SectionBox>
            <Box
              hasShadow={false}
              bgColor="danger"
              backgroundColorShade="soft"
              p="5"
            >
              <Flex alignItems="center" gap="2" mb="2">
                <Icon
                  name="triangle-exclamation"
                  textColor="danger"
                  colorShade="bold"
                />
                <Strong textColor="danger" colorShade="bold">
                  Danger zone
                </Strong>
              </Flex>
              <Paragraph mb="3">
                Deleting the workspace removes every customer record and
                invoice. It can't be undone.
              </Paragraph>
              <Buttons mb="0">
                <Button
                  color="danger"
                  isFullwidth
                  type="button"
                  onClick={() => setDeleting(true)}
                >
                  <Icon name="trash" />
                  <Span>Delete workspace</Span>
                </Button>
              </Buttons>
            </Box>
          </Column>
        </Columns>
      </Form>
      {result && 'saved' in result && (
        // Keyed on the save, so each one shows its toast: a Toast hides
        // itself once, and the same one would stay hidden.
        <Toast
          key={result.saved}
          message="Settings saved."
          type="success"
          duration={3000}
        />
      )}
      {deleted && (
        <Toast
          message="This is a demo, so the workspace stays."
          type="info"
          duration={4000}
          onClose={() => setDeleted(false)}
        />
      )}
      <Dialog
        isOpen={deleting}
        type="danger"
        title="Delete the Mossgate workspace?"
        message="Every customer record and invoice goes with it."
        confirmText="Delete it"
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setDeleting(false);
          setDeleted(true);
        }}
      />
    </>
  );
}
