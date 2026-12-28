import { Link as RouterLink } from 'react-router';
import { Avatar, Flex, Link, Tag, Icon } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import type { Player, Team } from '../data/league';
import { seedOf } from '../data/season';

/** A thrower's name, linked to their page. */
export function PlayerLink({ player }: { player: Player }) {
  return (
    <Link
      as={RouterLink}
      to={`/players/${player.id}`}
      textColor="inherit"
      textWeight="semibold"
    >
      {player.name}
    </Link>
  );
}

/** A thrower's initials on a round tile, and their name beside it. */
export function PlayerChip({ player }: { player: Player }) {
  return (
    <Flex alignItems="center" gap="2">
      <Avatar color="primary" name={player.name} size={32} aria-hidden />
      <PlayerLink player={player} />
    </Flex>
  );
}

/** A team's division, and its seed when it made the playoffs. */
export function TeamTags({ team }: { team: Team }) {
  const seed = seedOf(team);
  return (
    <>
      <Tag isRounded>{team.division} Division</Tag>
      {seed && (
        <PaleTag isRounded color={seed.endsWith('1') ? 'warning' : undefined}>
          <Icon name={seed.endsWith('1') ? 'crown' : 'sitemap'} size="small" />
          <span>Seed {seed}</span>
        </PaleTag>
      )}
    </>
  );
}
