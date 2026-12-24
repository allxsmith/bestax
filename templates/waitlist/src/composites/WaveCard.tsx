import { Box, Divider, Flex, Progress, Strong } from '@allxsmith/bestax-bulma';
import { Countdown } from '../blocks/countdown';
import { SoftTag } from '../blocks/marketing-kit';
import { moment } from '../dates';
import { OPENS, WAVE, nextWave } from '../line';
import { Mono } from './Mono';
import { Note } from './Note';

const count = (value: number) => value.toLocaleString('en-US');

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Flex justifyContent="space-between" gap="2" mb="2">
      <dt>{label}</dt>
      <dd>
        <Strong fontFamily="monospace">{value}</Strong>
      </dd>
    </Flex>
  );
}

/** The time until the next invites, and how much of the beta is taken. */
export function WaveCard({
  isOpen,
  onOpen,
}: {
  isOpen: boolean;
  onOpen: () => void;
}) {
  const seated = (WAVE.next - (isOpen ? 0 : 1)) * WAVE.size;
  return (
    <Box p="5" className="tape-wave">
      <Flex justifyContent="space-between" alignItems="center" gap="2" mb="4">
        <Strong>
          {isOpen ? `Wave ${WAVE.next} is open` : 'Next wave opens in'}
        </Strong>
        <SoftTag
          isRounded
          color={isOpen ? 'success' : 'primary'}
          icon={isOpen ? 'door-open' : 'hourglass-half'}
        >
          <Mono>wave {WAVE.next}</Mono>
        </SoftTag>
      </Flex>
      <Countdown
        mono
        tiles="raised"
        to={OPENS}
        units={['days', 'hours', 'minutes', 'seconds']}
        labels={{ minutes: 'min', seconds: 'sec' }}
        until={`until wave ${WAVE.next} opens`}
        onReached={onOpen}
        reached={
          <Note
            color="success"
            icon="envelope-open-text"
            title="Invites are going out now"
          >
            Check your inbox. Join now for wave {nextWave()}.
          </Note>
        }
      />
      <Divider mt="5" mb="4" />
      <dl>
        <Fact label={isOpen ? 'Opened' : 'Opens'} value={moment(OPENS)} />
        <Fact label="Invites in this wave" value={count(WAVE.size)} />
        <Fact
          label="Beta seats filled"
          value={`${count(seated)} / ${count(WAVE.seats)}`}
        />
      </dl>
      <Progress
        aria-hidden="true"
        color="primary"
        size="small"
        value={seated}
        max={WAVE.seats}
      />
    </Box>
  );
}
