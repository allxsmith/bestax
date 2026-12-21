import { useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Card,
  Cell,
  Center,
  Column,
  Columns,
  DescriptionList,
  Figure,
  Flex,
  Grid,
  Icon,
  IconText,
  Kbd,
  LinkButton,
  Paragraph,
  Span,
  Stack,
  Steps,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Band, SectionHead } from '../../blocks/marketing-kit';
import { ThinkingMark } from '../../composites/ThinkingMark.tsx';
import { PhoneDrawing, ScreenDrawing } from '../../composites/site/Devices.tsx';
import { PageHead } from '../../composites/site/PageHead.tsx';
import { APPS, IN_STEP, SIGN_UP, type AppKind } from '../../site/content.ts';

/** What each app's screen shows in its drawing. */
function Screen({ kind }: { kind: AppKind['id'] }) {
  if (kind === 'phone') return <PhoneDrawing />;
  return (
    <ScreenDrawing kind={kind}>
      {kind === 'browser' ? (
        <Table isFullwidth isNarrow textSize="7" mb="3">
          <Thead>
            <Tr>
              <Th>Item</Th>
              <Th isAligned="right">2026</Th>
            </Tr>
          </Thead>
          <Tbody>
            <Tr>
              <Td>Subscriptions</Td>
              <Td isAligned="right">$8,420</Td>
            </Tr>
            <Tr>
              <Td>Boat repairs</Td>
              <Td isAligned="right">$3,115</Td>
            </Tr>
          </Tbody>
        </Table>
      ) : (
        <Paragraph textSize="7" textColor="grey" mb="3">
          Draft: notes for Thursday’s review
        </Paragraph>
      )}
      <Box className="is-outlined" p="3" mb="0">
        <Flex alignItems="center" gap="2" mb="2">
          <ThinkingMark size={14} />
          <Span textSize="7" textColor="grey">
            {kind === 'browser' ? 'Read this page' : 'Thought for 3 seconds'}
          </Span>
        </Flex>
        <Paragraph textSize="7">
          {kind === 'browser'
            ? 'Repairs are 27% of spending this year, up from 19%.'
            : 'Three points to open with, shortest first.'}
        </Paragraph>
      </Box>
    </ScreenDrawing>
  );
}

/** One app: what it is, its button, and the line under it. */
function AppCard({
  app,
  onHow,
}: {
  app: AppKind;
  onHow: (id: AppKind['id']) => void;
}) {
  return (
    <Card fullHeight>
      <Card.Content>
        <Icon
          name={app.icon}
          size="large"
          radius="large"
          textSize="4"
          bgColor="primary"
          backgroundColorShade="soft"
          textColor="primary"
          colorShade="on-scheme"
        />
        <Title as="h2" textSize="4" mt="4" mb="2">
          {app.title}
        </Title>
        <Paragraph mb="4">{app.text}</Paragraph>
        <Button as={Link} to={SIGN_UP} color="primary" isFullwidth>
          <Icon name="download" />
          <span>{app.action}</span>
        </Button>
        <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="3">
          {app.id === 'computer' && (
            <>
              Open it anywhere with <Kbd>Alt</Kbd> <Kbd>Space</Kbd>
            </>
          )}
          {app.id === 'phone' && (
            <IconText>
              <Icon name="qrcode" size="small" />
              <Span>Or scan the code on your computer</Span>
            </IconText>
          )}
          {app.id === 'browser' && 'Reads a page only when you ask it to'}
        </Paragraph>
        <Center mt="2">
          <LinkButton size="small" onClick={() => onHow(app.id)}>
            How to install it
          </LinkButton>
        </Center>
      </Card.Content>
    </Card>
  );
}

export function Apps() {
  const [kind, setKind] = useState<AppKind['id']>('computer');
  const [step, setStep] = useState(0);
  const app = APPS.find(each => each.id === kind) ?? APPS[0];
  const show = (id: AppKind['id']) => {
    setKind(id);
    setStep(0);
    document.getElementById('install')?.scrollIntoView();
  };
  return (
    <>
      <PageHead
        icon="laptop"
        eyebrow="Apps"
        title="Skimstone wherever you work"
        text="The same chats, projects and memory on your computer, your phone and in your browser. Sign in once and carry on."
      />

      <Band>
        <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
          {APPS.map(each => (
            <Cell key={each.id}>
              <AppCard app={each} onHow={show} />
            </Cell>
          ))}
        </Grid>
      </Band>

      <Band id="install" tone="muted" aria-labelledby="install-title">
        <SectionHead
          id="install-title"
          icon="download"
          eyebrow="Install"
          title={`${app.title}, in three steps`}
          text="Pick a step to see what it asks of you."
        />
        <Columns isVCentered gap="6">
          <Column>
            <Steps
              value={step}
              color="primary"
              items={app.steps.map((each, k) => ({
                label: each.label,
                clickable: true,
                onClick: () => setStep(k),
              }))}
            />
            <Box mt="5">
              <Title as="h3" textSize="5" mb="2">
                {step + 1}. {app.steps[step].label}
              </Title>
              <Paragraph>{app.steps[step].text}</Paragraph>
            </Box>
            <DescriptionList orientation="horizontal" hasDividers>
              {app.facts.map(fact => (
                <DescriptionList.Item
                  key={fact.label}
                  label={fact.label}
                  value={fact.value}
                />
              ))}
            </DescriptionList>
          </Column>
          <Column>
            <Figure mx="auto" style={{ maxWidth: '26rem' }}>
              <div aria-hidden="true">
                <Screen kind={app.id} />
              </div>
              <Figure.Caption textAlign="centered" textSize="7" mt="3">
                Skimstone {app.title.toLowerCase()}, drawn for this page.
              </Figure.Caption>
            </Figure>
          </Column>
        </Columns>
      </Band>

      <Band aria-labelledby="step-title">
        <Box hasShadow={false} bgColor="scheme-main-bis" p="6" mb="0">
          <Title as="h2" id="step-title" textSize="3">
            Everything stays in step
          </Title>
          <Stack as="ul" gap="3">
            {IN_STEP.map(point => (
              <li key={point.text}>
                <IconText>
                  <Icon
                    name={point.icon}
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                  <Span>{point.text}</Span>
                </IconText>
              </li>
            ))}
          </Stack>
        </Box>
      </Band>
    </>
  );
}
