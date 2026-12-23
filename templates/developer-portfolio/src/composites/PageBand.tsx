import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Icon,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { BackdropHero } from '../blocks/hero';
import { SiteNavbar } from '../blocks/site-navbar';
import { NAV } from '../content';
import { OpsSky } from '../scenes/ops-sky';
import { Brand } from './Brand';

/**
 * The night band every page opens with: the navbar over the ops-sky scene.
 * The scene shows from a tablet up. On a phone the band is plain, so nothing
 * is drawn behind words on a small screen. Elsewhere it fades into the band's
 * dark color behind the navbar and the words: at the left on an inner page,
 * in the middle on the home page.
 */
export function NightBand({
  size,
  children,
}: {
  size?: 'medium';
  children: ReactNode;
}) {
  return (
    <BackdropHero
      size={size}
      navbar={
        <SiteNavbar
          transparent
          contained
          brand={<Brand inverted />}
          links={NAV}
          touchActions={<SchemeToggle isInverted />}
          actions={
            <>
              {/* Beside the burger on a phone and tablet, so only here from the desktop up. */}
              <Span visibilityTouch="hidden">
                <SchemeToggle isInverted />
              </Span>
              <Button as={RouterLink} to="/contact" color="white">
                <Icon name="paper-plane" />
                <span>Get in touch</span>
              </Button>
            </>
          }
        />
      }
      backdrop={
        <>
          <OpsSky fit="cover" still />
          <Block
            overlay
            mb="0"
            className={`night-fade is-${size ? 'middle' : 'start'}`}
          />
        </>
      }
    >
      {children}
    </BackdropHero>
  );
}

/** A small line in the terminal's font over a page's title, like a path. */
export function Eyebrow({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <Tag isRounded color="primary" fontFamily="monospace">
      <Icon name={icon} size="small" />
      <span>{children}</span>
    </Tag>
  );
}

/** An inner page's band: its path, its title and a line. */
export function PageBand({
  icon,
  path,
  title,
  text,
}: {
  icon: string;
  path: string;
  title: string;
  text: string;
}) {
  return (
    <NightBand>
      <Columns>
        <Column sizeDesktop="8">
          <Eyebrow icon={icon}>{path}</Eyebrow>
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textWeight="bold"
            textColor="white"
            mt="4"
          >
            {title}
          </Title>
          <SubTitle
            as="p"
            textSize="5"
            textColor="primary"
            colorShade="90"
            mt="3"
          >
            {text}
          </SubTitle>
        </Column>
      </Columns>
    </NightBand>
  );
}
