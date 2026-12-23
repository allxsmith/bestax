import { Link as RouterLink, Navigate } from 'react-router';
import {
  Block,
  Box,
  Buttons,
  Button,
  Column,
  Columns,
  Paragraph,
  Steps,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Invite } from '../composites/Invite';
import { Middle } from '../composites/Middle';
import { Note } from '../composites/Note';
import { PageTitle } from '../composites/PageTitle';
import { Resend } from '../composites/Resend';
import { day } from '../dates';
import {
  daysUntil,
  demoSpot,
  hasOpened,
  inLine,
  opensOn,
  waveOf,
} from '../line';

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <Column textAlign="centered">
      <Paragraph>{label}</Paragraph>
      <Title
        as="p"
        textSize="1"
        textWeight="semibold"
        fontFamily="monospace"
        my="2"
      >
        {value}
      </Title>
      <Paragraph textColor="grey">{note}</Paragraph>
    </Column>
  );
}

/** Where joining leads. Opened on its own, it shows a sample spot. */
export function Joined() {
  const spot = demoSpot();
  if (!spot) return <Navigate to="/" replace />;
  const wave = waveOf(spot.place);
  const opens = opensOn(wave);
  const isOpen = hasOpened(wave);
  const days = daysUntil(opens);
  return (
    <Middle isWide>
      <PageTitle icon="check" color="success" title="You’re in line">
        We saved a spot for {spot.email}.
      </PageTitle>
      <Box p="5" className="tape-halves">
        <Columns gap="0">
          <Figure
            label="Your place"
            value={`#${spot.place.toLocaleString('en-US')}`}
            note={`${inLine().toLocaleString('en-US')} developers in line`}
          />
          <Figure
            label="Your wave"
            value={String(wave)}
            note={`${isOpen ? 'opened' : 'opens'} ${day(opens)}`}
          />
        </Columns>
      </Box>
      <Block>
        {spot.isConfirmed ? (
          <Note icon="circle-check" color="success" title="Email confirmed">
            {isOpen
              ? `Wave ${wave} is open. Look for your invite at ${spot.email}.`
              : `We’ll write to ${spot.email} when wave ${wave} opens.`}
          </Note>
        ) : (
          <Note
            icon="envelope-circle-check"
            color="warning"
            title="Confirm your email to keep your spot"
            action={
              <Buttons mb="0">
                <Button
                  as={RouterLink}
                  to="/confirm"
                  size="small"
                  color="primary"
                >
                  Enter the code
                </Button>
                <Resend />
              </Buttons>
            }
          >
            We sent a code to {spot.email}. Spots not confirmed within 48 hours
            go back to the line.
          </Note>
        )}
      </Block>
      <Invite spot={spot} />
      <Title as="h2" textSize="5" textWeight="semibold" mt="6" mb="4">
        What happens next
      </Title>
      <Steps
        vertical
        labelPosition="right"
        color="primary"
        aria-label="What happens next"
        value={spot.isConfirmed ? 1 : 0}
        showStepNumbers
        items={[
          {
            title: 'Confirm your email',
            text: 'With the six-digit code we just sent.',
          },
          {
            title: `Wait for wave ${wave}`,
            text: isOpen
              ? 'It’s open now, and invites are going out.'
              : `About ${days} days, or sooner with friends.`,
          },
          {
            title: 'Get your invite',
            text: 'An email with your team’s key and a five-minute setup.',
          },
        ].map(({ title, text }) => ({
          label: (
            <>
              <Strong display="block">{title}</Strong>
              <Span textWeight="normal">{text}</Span>
            </>
          ),
        }))}
      />
    </Middle>
  );
}
