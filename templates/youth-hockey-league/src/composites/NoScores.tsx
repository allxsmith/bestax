import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Callout } from '../blocks/auth-kit';
import { LEAGUE, type Group } from '../data/league.ts';

/**
 * What the youngest group's results and standings pages say in place of
 * scores and a table: why there are none, and where its schedule and teams
 * are.
 */
export function NoScores({ group }: { group: Group }) {
  return (
    <Box textAlign="centered" py="6">
      <Icon
        name="seedling"
        size="large"
        textSize="4"
        radius="rounded"
        bgColor="success"
        backgroundColorShade="soft"
        textColor="success"
        colorShade="on-scheme"
      />
      <Title as="h2" textSize="3" mt="4">
        {group.label} plays for the fun of it
      </Title>
      <Paragraph>
        Every {group.label} game is about learning the game, so we don't post
        scores, standings or points. Teams still play {LEAGUE.rounds} games and
        a festival at the end of the season.
      </Paragraph>
      <Columns textAlign="left" mt="5" mb="5">
        {[
          [
            'arrows-rotate',
            'Even ice time',
            'Coaches rotate lines so every skater plays the same.',
          ],
          [
            'hockey-puck',
            'Half-ice games',
            'More touches of the puck for every player.',
          ],
          [
            'face-smile',
            'Scores stay home',
            'Kids keep score; the website doesn’t.',
          ],
        ].map(([icon, title, text]) => (
          <Column key={title}>
            <Callout icon={icon} tone="primary" title={title} mb="0" fullHeight>
              {text}
            </Callout>
          </Column>
        ))}
      </Columns>
      <Buttons isCentered mb="0">
        <Button as={Link} to={`/schedule/${group.id}`} color="primary">
          <Icon name="calendar-days" />
          <span>{group.label} schedule</span>
        </Button>
        <Button as={Link} to={`/teams/${group.id}`}>
          <Icon name="people-group" />
          <span>{group.label} teams</span>
        </Button>
      </Buttons>
    </Box>
  );
}
