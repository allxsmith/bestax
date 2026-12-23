// The head of a team's page: its mark at its largest, its name as the
// page's heading under an optional line, its tags, a line of facts with
// icons and a few words about it, with the page's actions and the team's
// next game at the right. It is a box in the page's column, or a band of
// the team's own color across the window.
import type { ReactNode } from 'react';
import {
  Box,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  IconText,
  Paragraph,
  Section,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  TeamMark,
  TeamName,
  type LeagueTeam,
  type TeamTone,
} from '../league-kit';

/** Something worth knowing about the team, behind an icon. */
export interface TeamFact {
  /** A Font Awesome solid icon's name: "location-dot". */
  icon: string;
  text: ReactNode;
}

/** The team's next game. */
export interface TeamNextGame {
  /** What the panel is headed: "Next game". */
  label: string;
  /** The words before the opponent: "at", "vs", "Semifinal vs". */
  lead?: string;
  opponent: LeagueTeam;
  when: ReactNode;
  /** Where it's played. */
  venue?: ReactNode;
}

export interface TeamHeaderProps {
  team: LeagueTeam;
  /** The page's heading. Left out, the team's name. */
  title?: ReactNode;
  /** A line over the heading, such as the team's town and age group. */
  eyebrow?: ReactNode;
  /** `Tag`s under the heading: its division, its seed, its record. */
  tags?: ReactNode;
  /** A line of facts, each behind an icon: its players, its home, its coach. */
  facts?: TeamFact[];
  /** A few words about the team, under the facts. */
  children?: ReactNode;
  /** The page's actions, as `Button`s, at the right. */
  actions?: ReactNode;
  /** The team's next game, in a panel at the right. */
  next?: TeamNextGame;
  /** Something else in the panel's place. With it, `next` is left out. */
  aside?: ReactNode;
  /** Something over it all, such as a `Breadcrumb`, inside the band or the box. */
  crumbs?: ReactNode;
  /**
   * Draws it as a band of the team's color across the window, for the top of
   * a page outside its container. Left out, it's a box.
   */
  banded?: boolean;
  /**
   * The mark's color on a band, where the team's own would sink into it.
   * Left out, a soft band takes the color itself and a filled one its soft
   * shade.
   */
  markTone?: TeamTone;
  /** A venue as it's shown, to make it a link with a router's `Link`. */
  renderVenue?: (venue: ReactNode) => ReactNode;
}

type Color = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/**
 * What a tone gives a band. One of Bulma's colors fills it, with that
 * color's own text color over it, on both schemes. A soft one fills it with
 * the color's soft shade, which follows the scheme, so the page's own text
 * colors read on it.
 */
const bandProps = (tone: TeamTone) =>
  tone.endsWith('-soft')
    ? ({
        bgColor: tone.slice(0, -'-soft'.length) as Color,
        backgroundColorShade: 'soft',
      } as const)
    : ({
        bgColor: tone as Color | 'dark',
        textColor: tone as Color | 'dark',
        colorShade: 'invert',
      } as const);

/** A mark's color that stands off a band of the team's own. */
const offBand = (tone: TeamTone): TeamTone => {
  if (tone.endsWith('-soft')) return tone.slice(0, -'-soft'.length) as Color;
  // Dark has no soft shade, so its mark takes the primary color.
  return tone === 'dark' ? 'primary' : `${tone as Color}-soft`;
};

export function TeamHeader({
  team,
  title,
  eyebrow,
  tags,
  facts = [],
  children,
  actions,
  next,
  aside,
  crumbs,
  banded = false,
  markTone,
  renderVenue,
}: TeamHeaderProps) {
  const band = banded ? bandProps(team.tone) : undefined;
  // The heading has a color of its own, so on a filled band it takes the
  // band's.
  const onBand =
    band && 'textColor' in band
      ? { textColor: band.textColor, colorShade: band.colorShade }
      : {};
  const panel =
    aside ??
    (next && (
      <Box
        bgColor={banded ? 'scheme-main' : 'primary'}
        backgroundColorShade={banded ? undefined : 'soft'}
        hasShadow={false}
        p="4"
        mb="0"
      >
        <Paragraph
          textSize="7"
          textWeight="semibold"
          textTransform="uppercase"
          textColor={banded ? 'grey' : 'primary'}
          colorShade={banded ? undefined : 'on-scheme'}
          mb="1"
        >
          {next.label}
        </Paragraph>
        <Flex alignItems="center" flexWrap="wrap" columnGap="1" rowGap="1">
          {next.lead && (
            <Paragraph textWeight="semibold">{next.lead}</Paragraph>
          )}
          <TeamName team={next.opponent} />
        </Flex>
        <Paragraph textSize="7" mt="1">
          {next.when}
          {next.venue && (
            <>
              {' · '}
              {renderVenue ? renderVenue(next.venue) : next.venue}
            </>
          )}
        </Paragraph>
      </Box>
    ));
  const body = (
    <>
      {crumbs}
      <Columns isVCentered mb="0">
        <Column isNarrow>
          <TeamMark
            team={
              banded
                ? { short: team.short, tone: markTone ?? offBand(team.tone) }
                : team
            }
            size="huge"
          />
        </Column>
        <Column>
          {eyebrow && (
            <Paragraph textWeight="medium" mb="1">
              {eyebrow}
            </Paragraph>
          )}
          {/* Beside the panel a tablet leaves less room than a phone does. */}
          <Title
            as="h1"
            size="1"
            textSizeMobile="2"
            textSizeTablet="3"
            textSizeDesktop="1"
            mb="3"
            {...onBand}
          >
            {title ?? team.name}
          </Title>
          {tags && <Tags mb="2">{tags}</Tags>}
          {facts.length > 0 && (
            <Flex flexWrap="wrap" columnGap="2" rowGap="1" mb="2">
              {facts.map((fact, k) => (
                <IconText key={k} iconProps={{ name: fact.icon }}>
                  {fact.text}
                </IconText>
              ))}
            </Flex>
          )}
          {children && <Paragraph>{children}</Paragraph>}
        </Column>
        {(actions || panel) && (
          <Column sizeTablet="two-fifths" sizeDesktop="one-third">
            {actions && (
              <Buttons isRight mb={panel ? '3' : '0'}>
                {actions}
              </Buttons>
            )}
            {panel}
          </Column>
        )}
      </Columns>
    </>
  );
  return band ? (
    <Section py="5" {...band}>
      <Container>{body}</Container>
    </Section>
  ) : (
    <Box p="5">{body}</Box>
  );
}
