import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import {
  Block,
  Container,
  Flex,
  Icon,
  IconText,
  Link,
  SegmentedControl,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { HOLIDAY_CUP } from '../data/content.ts';
import { daySpan } from '../data/dates.ts';
import { GROUPS, LEAGUE, SEASON, type GroupId } from '../data/league.ts';
import { setGroup } from '../store.ts';

/**
 * The season bar, under the navbar of the season's pages: where the season
 * is, and the age group. Picking one keeps the visitor on the same page, for
 * the group they picked: its teams, its schedule, its results, its table.
 */
export function SeasonBar({ group }: { group: GroupId }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The page's own address with the other group in it: /schedule/u12 goes to
  // /schedule/u10, and a team's or a game's page goes to that group's list.
  const [, section] = pathname.split('/');
  return (
    <Block
      py="2"
      px="4"
      mb="0"
      style={{ background: 'var(--bulma-scheme-main-bis)' }}
    >
      <Container>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="3"
        >
          <IconText
            visibilityMobile="hidden"
            iconProps={{
              name: 'snowflake',
              textColor: 'primary',
              colorShade: 'on-scheme',
            }}
          >
            <Strong>{SEASON} season</Strong>{' '}
            <Span textColor="grey">
              · week {LEAGUE.round} of {LEAGUE.rounds}
            </Span>
          </IconText>
          <Flex alignItems="center" gap="2">
            <Span id="season-bar-group" textSize="7" textWeight="medium">
              Age group
            </Span>
            <SegmentedControl
              aria-labelledby="season-bar-group"
              size="small"
              color="primary"
              value={group}
              onChange={next => {
                setGroup(next as GroupId);
                void navigate(`/${section}/${next}`);
              }}
            >
              {GROUPS.map(one => (
                <SegmentedControl.Segment key={one.id} value={one.id}>
                  {one.label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          </Flex>
          <Link
            as={RouterLink}
            to={`/tournaments/${HOLIDAY_CUP.id}`}
            displayTouch="none"
          >
            <IconText
              display="inline-flex"
              flexWrap="nowrap"
              textSize="7"
              textWeight="medium"
              iconProps={{ name: 'trophy' }}
            >
              <span>
                Holiday Cup, {daySpan(HOLIDAY_CUP.first, HOLIDAY_CUP.last)}
              </span>
              <Icon name="arrow-right" />
            </IconText>
          </Link>
        </Flex>
      </Container>
    </Block>
  );
}
