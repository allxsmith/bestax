/**
 * Releases, in the order they're given, newest first by habit: the version
 * and its date beside what changed, and over it on a phone. Each release has
 * an address of its own, so a link can go straight to one.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './changelog.css';
import type { ReactNode } from 'react';
import {
  Block,
  Column,
  Columns,
  Icon,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';

export type ChangeKind = 'new' | 'improved' | 'fixed';

export interface Release {
  /** The version, "3.2", or whatever names the release, such as "Week 12". */
  version: string;
  /** The day it came out, as `2026-03-03`. */
  date: string;
  title: string;
  /** A line or two on what it's for. */
  text?: ReactNode;
  /** Anything else it shows over its changes: a note, a code sample. */
  children?: ReactNode;
  changes: { kind: ChangeKind; text: ReactNode }[];
}

const KINDS = {
  new: { label: 'New', icon: 'wand-magic-sparkles', color: 'success' },
  improved: { label: 'Improved', icon: 'arrow-trend-up', color: 'info' },
  fixed: { label: 'Fixed', icon: 'wrench', color: undefined },
} as const;

/** A release's id on the page, for a link to it: "3.2" is `release-3-2`. */
export const releaseId = (version: string) =>
  `release-${version
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;

/** The day in words, the same in every time zone. */
const inWords = (date: string) =>
  new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

export function Changelog({
  releases,
  headingLevel = 'h2',
  isCode,
}: {
  releases: Release[];
  /** The level of each release's title. */
  headingLevel?: 'h2' | 'h3';
  /** Sets each version in the code font, for a product developers use. */
  isCode?: boolean;
}) {
  return (
    <>
      {releases.map(release => (
        <article
          key={release.version}
          id={releaseId(release.version)}
          aria-labelledby={`${releaseId(release.version)}-title`}
          className="changelog-release"
        >
          <Columns>
            <Column sizeTablet="3">
              <Tag isRounded size="medium" textWeight="semibold">
                <Span fontFamily={isCode ? 'monospace' : undefined}>
                  {release.version}
                </Span>
              </Tag>
              <Paragraph mt="2" textSize="7">
                <time dateTime={release.date}>{inWords(release.date)}</time>
              </Paragraph>
            </Column>
            <Column>
              <Title
                as={headingLevel}
                id={`${releaseId(release.version)}-title`}
                textSize="4"
                mb="3"
              >
                {release.title}
              </Title>
              {release.text && <Paragraph mb="4">{release.text}</Paragraph>}
              {release.children && <Block>{release.children}</Block>}
              <ul>
                {release.changes.map((change, index) => {
                  const { label, icon, color } = KINDS[change.kind];
                  const words = color && {
                    textColor: color,
                    colorShade: 'on-scheme' as const,
                  };
                  return (
                    <li key={index} className="changelog-change">
                      <Tag
                        backgroundColor={color}
                        backgroundColorShade={color && 'soft'}
                      >
                        <Icon name={icon} size="small" {...words} />
                        <Span {...words}>{label}</Span>
                      </Tag>
                      <span>{change.text}</span>
                    </li>
                  );
                })}
              </ul>
            </Column>
          </Columns>
        </article>
      ))}
    </>
  );
}
