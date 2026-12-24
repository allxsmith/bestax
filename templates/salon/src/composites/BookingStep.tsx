import type { CSSProperties, ReactNode } from 'react';
import {
  Block,
  Box,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Paragraph,
  Steps,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, PageHead } from './Parts';

const STEPS = [
  { label: 'Service' },
  { label: 'Person and time' },
  { label: 'Confirm' },
];

/**
 * A step of the booking: where it is in the three, what it asks, and the
 * visit so far, in a box beside it on a desktop and in a bar at the foot of
 * the page on anything narrower.
 */
export function BookingStep({
  step,
  title,
  lead,
  rows,
  action,
  note,
  bar,
  children,
}: {
  step: 0 | 1 | 2;
  title: string;
  lead: string;
  rows: [label: string, value: string][];
  /** The step's button, which the box and the bar both show. */
  action: (full: boolean) => ReactNode;
  note: ReactNode;
  /** The bar's words. */
  bar: ReactNode;
  children: ReactNode;
}) {
  return (
    <Block className="salon-muted" mb="0">
      <Band>
        <Steps
          aria-label="Booking steps"
          items={STEPS}
          value={step}
          color="primary"
          showStepNumbers
          labelPosition="right"
          mobileMode="minimal"
          // The patch behind a label hides the line, so it's the page's shade.
          style={
            {
              '--bulma-steps-label-background': 'var(--bulma-scheme-main-bis)',
            } as CSSProperties
          }
          mb="5"
        />
        <PageHead title={title} lead={lead} />
        <Columns isDesktop gap="5">
          <Column>
            {children}
            <Paragraph textSize="7" textColor="grey" displayDesktop="none">
              {note}
            </Paragraph>
          </Column>
          <Column sizeDesktop="4" displayTouch="none">
            <Box>
              <Title as="h2" textSize="4" mb="4">
                Your visit
              </Title>
              <DescriptionList orientation="horizontal" mb="5">
                {rows.map(([label, value]) => (
                  <DescriptionList.Item
                    key={label}
                    label={label}
                    value={value}
                  />
                ))}
              </DescriptionList>
              {action(true)}
              <Block textSize="7" textColor="grey" mt="3">
                {note}
              </Block>
            </Box>
          </Column>
        </Columns>
      </Band>
      <Flex
        className="salon-bar"
        displayDesktop="none"
        alignItems="center"
        gap="3"
        p="4"
      >
        <Block flexGrow="1" mb="0">
          {bar}
        </Block>
        {action(false)}
      </Flex>
    </Block>
  );
}
