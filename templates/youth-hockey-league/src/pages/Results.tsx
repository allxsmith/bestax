import { useState } from 'react';
import { useParams } from 'react-router';
import {
  Button,
  Buttons,
  Container,
  EmptyState,
  Icon,
  Section,
  Select,
} from '@allxsmith/bestax-bulma';
import { byDay, GameDays } from '../composites/Games.tsx';
import { NoScores } from '../composites/NoScores.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { SEASON, TOWNS, groupOf, isGroup } from '../data/league.ts';
import { resultsOf } from '../data/season.ts';

/** How many days of results show at first, and how many more each press brings. */
const STEP = 4;

export function Results() {
  const params = useParams();
  const id = isGroup(params.group) ? params.group : 'u12';
  const group = groupOf(id);
  const [team, setTeam] = useState('');
  const [shown, setShown] = useState(STEP);
  if (!group.scored) {
    return (
      <Section>
        <Container>
          <PageHead
            eyebrow={`${SEASON} · ${group.label}`}
            icon="flag-checkered"
            title="Results"
            text={`${group.label} plays a full schedule and keeps no scores.`}
          />
          <NoScores group={group} />
        </Container>
      </Section>
    );
  }
  const days = byDay(
    resultsOf(id).filter(
      game => !team || game.home === team || game.away === team
    )
  );
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={`${SEASON} · ${group.label}`}
          icon="flag-checkered"
          title="Results"
          text={`Every finished ${group.label} game, newest first. Open a score for the game sheet.`}
          actions={
            <Select
              aria-label="Team"
              value={team}
              onChange={event => {
                setTeam(event.target.value);
                setShown(STEP);
              }}
            >
              <option value="">All teams</option>
              {TOWNS.map(town => (
                <option key={town.id} value={town.id}>
                  {town.name} {town.nick}
                </option>
              ))}
            </Select>
          }
        />
        {days.length === 0 && (
          <EmptyState
            icon={<Icon name="flag-checkered" />}
            title="No results yet"
            description="The first games of the season are still to play."
          />
        )}
        <GameDays games={days.slice(0, shown).flat()} />
        {days.length > shown && (
          <Buttons isCentered mt="5">
            <Button onClick={() => setShown(shown + STEP)}>
              <Icon name="clock-rotate-left" />
              <span>Earlier results</span>
            </Button>
          </Buttons>
        )}
      </Container>
    </Section>
  );
}
