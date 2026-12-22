import type { ReactNode } from 'react';
import { Block, Icon, SubTitle, Title } from '@allxsmith/bestax-bulma';

/** The id a page's title has, for focus to go to when the page's state changes. */
const TITLE_ID = 'page-title';

/**
 * Moves focus to the title once it's on the page, after a step that took
 * the button someone pressed away with it.
 */
export const focusTitle = () =>
  requestAnimationFrame(() => document.getElementById(TITLE_ID)?.focus());

/** An inner page's title, in the middle, under an icon where it reports a result. */
export function PageTitle({
  icon,
  color = 'primary',
  title,
  children,
}: {
  icon?: string;
  color?: 'primary' | 'success';
  title: string;
  children?: ReactNode;
}) {
  return (
    <Block textAlign="centered">
      {icon && (
        <Icon
          name={icon}
          size="large"
          textSize="4"
          radius="rounded"
          bgColor={color}
          backgroundColorShade="soft"
          textColor={color}
          colorShade="on-scheme"
          mb="4"
        />
      )}
      <Title
        as="h1"
        id={TITLE_ID}
        tabIndex={-1}
        textSize="2"
        textSizeMobile="3"
        textWeight="bold"
      >
        {title}
      </Title>
      {children && (
        <SubTitle as="p" textSize="5" mt="3" className="tape-words">
          {children}
        </SubTitle>
      )}
    </Block>
  );
}
