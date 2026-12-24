import type { CSSProperties } from 'react';
import { Link, matchPath, useLocation } from 'react-router';
import {
  Box,
  Column,
  Columns,
  Paragraph,
  Strong,
  TableOfContents,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, SoftTag } from '../blocks/marketing-kit';
import { LEGAL, sectionId } from '../data/legal';

/** The demo's terms and notices, each at its own address. */
export function Legal() {
  const { pathname } = useLocation();
  const shown = LEGAL.find(({ path }) => matchPath(path, pathname)) ?? LEGAL[0];
  return (
    <Band>
      <SoftTag icon="scale-balanced" isRounded>
        The small print, in a normal size
      </SoftTag>
      <Title as="h1" textSize="1" textSizeMobile="2" mt="3" mb="3">
        {shown.title}
      </Title>
      <Paragraph textSize="5" mb="5">
        {shown.lead}
      </Paragraph>
      <nav aria-label="Terms and notices">
        {/* Narrower than the usual tab, so all of them show at 320 px. */}
        <Tabs
          mb="5"
          style={
            { '--bulma-tabs-link-padding': '0.5em 0.7em' } as CSSProperties
          }
        >
          <ul>
            {LEGAL.map(({ path, tab }) => (
              <Tabs.Item key={path} active={path === shown.path}>
                <Link
                  to={path}
                  preventScrollReset
                  aria-current={path === shown.path ? 'page' : undefined}
                >
                  {tab}
                </Link>
              </Tabs.Item>
            ))}
          </ul>
        </Tabs>
      </nav>
      <Columns key={shown.path} isDesktop gap="6">
        <Column sizeDesktop="8">
          {shown.sections.map(([title, text], at) => (
            <section key={title} aria-labelledby={sectionId(title)}>
              <Title
                as="h2"
                id={sectionId(title)}
                textSize="4"
                mb="2"
                style={{ scrollMarginTop: '1rem' }}
              >
                {at + 1}. {title}
              </Title>
              <Paragraph mb="5">{text}</Paragraph>
            </section>
          ))}
        </Column>
        <Column>
          <Box>
            <Strong display="block" mb="1">
              In short
            </Strong>
            <Paragraph mb="4">
              Nothing here is an offer, and nothing is advice.
            </Paragraph>
            {/* Under the text on a phone, it would point back up the page. */}
            <TableOfContents
              displayTouch="none"
              items={shown.sections.map(([title]) => ({
                id: sectionId(title),
                label: title,
              }))}
            />
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}
