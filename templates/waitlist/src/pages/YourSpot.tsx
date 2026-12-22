import { useState } from 'react';
import { Link as RouterLink, Navigate, useParams } from 'react-router';
import {
  Block,
  Box,
  Divider,
  Link,
  Paragraph,
  Stat,
  Stats,
} from '@allxsmith/bestax-bulma';
import { Countdown } from '../blocks/countdown';
import { Eyebrow } from '../blocks/marketing-kit';
import { InviteLink } from '../blocks/waitlist';
import { inviteLink } from '../composites/Invite';
import { Middle } from '../composites/Middle';
import { Mono } from '../composites/Mono';
import { Note } from '../composites/Note';
import { PageTitle } from '../composites/PageTitle';
import { moment } from '../dates';
import {
  MOST_FRIENDS,
  PLACES_A_FRIEND,
  hasOpened,
  opensOn,
  spotFor,
  waveOf,
} from '../line';

/** A spot, by the address emailed to whoever holds it. */
export function YourSpot() {
  const { key = '' } = useParams();
  const spot = spotFor(key);
  // Drawn again when the countdown on this page reaches zero.
  const [, setIsReached] = useState(false);
  if (!spot) return <Navigate to="/spot" replace state={{ isOld: true }} />;
  const wave = waveOf(spot.place);
  const opens = opensOn(wave);
  const isOpen = hasOpened(wave);
  return (
    <Middle isWide>
      <Block textAlign="centered" mb="3">
        <Eyebrow icon="ticket">
          <Mono>your spot</Mono>
        </Eyebrow>
      </Block>
      <PageTitle title="Your spot">
        The spot for {spot.email}, opened from the link we emailed you.
      </PageTitle>
      <Box p="5">
        <Stats minCol={8}>
          <Stat
            label="Place"
            value={<Mono>#{spot.place.toLocaleString('en-US')}</Mono>}
            description={
              spot.friends > 0 ? 'moved up by friends' : 'as you joined'
            }
          />
          <Stat
            label="Wave"
            value={<Mono>{wave}</Mono>}
            description={`${isOpen ? 'opened' : 'opens'} ${moment(opens)}`}
          />
          <Stat
            label="Friends joined"
            value={<Mono>{spot.friends}</Mono>}
            description={
              spot.friends < MOST_FRIENDS
                ? `one more moves you up ${PLACES_A_FRIEND}`
                : 'as many as count'
            }
          />
        </Stats>
        <Divider />
        <Countdown
          mono
          tiles="raised"
          label={isOpen ? `Wave ${wave} is open` : `Wave ${wave} opens in`}
          to={opens}
          units={['days', 'hours', 'minutes', 'seconds']}
          labels={{ minutes: 'min', seconds: 'sec' }}
          until={`until wave ${wave} opens`}
          onReached={() => setIsReached(true)}
          reached={
            <Note
              icon="envelope-open-text"
              color="success"
              title="Your invite is on its way"
            >
              We’re writing to everyone in wave {wave} now.
            </Note>
          }
        />
        <Block mt="5">
          <InviteLink value={inviteLink(spot)} />
        </Block>
        <Paragraph textColor="grey">
          Changed your mind?{' '}
          <Link as={RouterLink} to="/leave">
            Leave the waitlist
          </Link>
        </Paragraph>
      </Box>
    </Middle>
  );
}
