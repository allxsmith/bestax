import { useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { CampaignProgress } from '../blocks/campaign-progress';
import { AMOUNTS, CAMPAIGN } from '../content';
import { daysLeft } from '../days';
import { giveLink } from '../giving';

/** The amounts the box offers, and `other` for one of the giver's own. */
const QUICK = AMOUNTS.once.slice(0, 3);

/** How the season's campaign is going. */
export function Campaign({ compact }: { compact?: boolean }) {
  const { title, raised, goal, facts } = CAMPAIGN;
  const days = daysLeft();
  const [donors, ...others] = facts;
  return (
    <CampaignProgress
      asTag
      icon="seedling"
      color="success"
      title={`${title} campaign`}
      amount={raised}
      goal={goal}
      facts={[
        donors,
        {
          icon: 'hourglass-half',
          value: String(days),
          label: days === 1 ? 'day left' : 'days left',
        },
        ...others,
      ]}
      compact={compact}
      framed={Boolean(compact)}
    />
  );
}

/** The campaign beside a gift to start on, which the donation page opens with. */
export function GiveBox() {
  const [pick, setPick] = useState('60');
  const amount = QUICK.find(({ dollars }) => String(dollars) === pick);
  return (
    <Box p="5" mb="0">
      <Columns isVCentered gap="5">
        <Column>
          <Campaign />
        </Column>
        <Column sizeTablet="5">
          <Box shadow="shadowless" bgColor="scheme-main-bis" mb="0">
            <Title as="h2" textSize="5" textWeight="semibold" mb="3">
              Give to the spring planting
            </Title>
            <SegmentedControl
              aria-label="Amount"
              color="primary"
              className="grove-fill"
              value={pick}
              onChange={value => setPick(String(value))}
            >
              {QUICK.map(({ dollars }) => (
                <SegmentedControl.Segment key={dollars} value={String(dollars)}>
                  ${dollars}
                </SegmentedControl.Segment>
              ))}
              <SegmentedControl.Segment value="other">
                Other
              </SegmentedControl.Segment>
            </SegmentedControl>
            <Paragraph my="3">
              <Icon
                name={amount?.icon ?? 'heart'}
                size="small"
                textColor="success"
                colorShade="on-scheme"
              />{' '}
              {amount?.does ?? 'Any amount from $5 helps a tree along'}
            </Paragraph>
            <Button
              as={Link}
              to={giveLink('once', amount?.dollars, CAMPAIGN.title)}
              color="primary"
              isFullwidth
            >
              <Icon name="heart" />
              <span>
                {amount ? `Give $${amount.dollars}` : 'Choose an amount'}
              </span>
            </Button>
          </Box>
        </Column>
      </Columns>
    </Box>
  );
}
