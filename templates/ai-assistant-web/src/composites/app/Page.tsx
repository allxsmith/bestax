import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import {
  Block,
  Container,
  Flex,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { useScrollPlace } from '../../blocks/scroll-memory';
import { SectionBox, type SectionBoxProps } from '../../blocks/section-box';

/**
 * A page of the app that reads as a document: it scrolls inside the frame,
 * which is filled, and keeps its content to a readable width. Back returns to
 * where it was read.
 */
export function DocPage({
  width = '60rem',
  children,
}: {
  /** The widest the content gets. */
  width?: string;
  children: ReactNode;
}) {
  const place = useScrollPlace();
  return (
    <Flex
      ref={place}
      flexDirection="column"
      px="4"
      py="5"
      style={{ flexGrow: 1, minHeight: 0, overflowY: 'auto' }}
    >
      <Container style={{ maxWidth: width }}>{children}</Container>
    </Flex>
  );
}

/** The auth kit's account pages, which bring no padding of their own. */
export function AccountPages() {
  return (
    <DocPage width="64rem">
      <Outlet />
    </DocPage>
  );
}

/** A page's heading, a line under it, and its actions at the end. */
export function PageHead({
  title,
  text,
  actions,
}: {
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Flex
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap="3"
      mb="5"
    >
      <Block mb="0">
        <Title as="h2" textSize="3" mb="1">
          {title}
        </Title>
        {text && (
          <Paragraph textColor="grey" mb="0">
            {text}
          </Paragraph>
        )}
      </Block>
      {actions}
    </Flex>
  );
}

/** A settings panel: the section box with a hairline round it and no shadow. */
export function Panel({ className, ...box }: SectionBoxProps) {
  return (
    <SectionBox
      level="h3"
      hasShadow={false}
      className={className ? `is-outlined ${className}` : 'is-outlined'}
      {...box}
    />
  );
}

/**
 * One setting in a panel: its name and a line of help on the left, its
 * control on the right, stacked on a phone.
 */
export function Row({
  label,
  help,
  children,
}: {
  label: ReactNode;
  help?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      flexWrap="wrap"
      gap="3"
      py="3"
    >
      <Block mb="0" style={{ flex: '1 1 14rem', minWidth: 0 }}>
        <Paragraph textWeight="medium" mb="0">
          {label}
        </Paragraph>
        {help && (
          <Paragraph textSize="7" textColor="grey" mb="0">
            {help}
          </Paragraph>
        )}
      </Block>
      {children}
    </Flex>
  );
}
