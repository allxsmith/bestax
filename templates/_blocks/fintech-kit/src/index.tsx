// The fintech kit: what the pages of a money demo share. The notices that
// say nothing here is real money, a brand mark, a page's heading, a soft
// callout, a figure with its label, and a row for a payment.
import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export {
  ChoiceGrid,
  FreezeSwitch,
  SavedSwitch,
  ResetButton,
  useChange,
  useSavedChoice,
} from './changes';
export { dollars, ending, money, shortDay, typedAmount } from './money';
export { demoStore, type DemoStore } from './store';
export { useAnswer } from './useAnswer';

export type Tone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/**
 * The band across the top of a public page. It opens "Demo, no real
 * money." and the children say whose demo it is.
 */
export function DemoBand({ children }: { children: ReactNode }) {
  return (
    <Box
      role="note"
      aria-label="Demo notice"
      hasShadow={false}
      radius="radiusless"
      bgColor="warning"
      backgroundColorShade="soft"
      px="4"
      py="2"
      mb="0"
      textAlign="centered"
    >
      <Paragraph textSize="7" textColor="warning" colorShade="bold">
        <Icon name="flask" size="small" /> <Strong>Demo, no real money.</Strong>{' '}
        {children}
      </Paragraph>
    </Box>
  );
}

/** The small tag an app's header carries on every signed-in page. */
export function DemoTag() {
  return (
    <StatusTag color="warning" icon="flask">
      Demo
    </StatusTag>
  );
}

/**
 * A tag that says how something stands, on its color's soft shade, which
 * follows the color mode: paid, due, blocked, bought. A plain one without a
 * color.
 */
export function StatusTag({
  color,
  icon,
  children,
}: {
  color?: Tone;
  icon?: string;
  children: ReactNode;
}) {
  if (!color) return <Tag>{children}</Tag>;
  return (
    <Tag backgroundColor={color} backgroundColorShade="soft">
      {icon && (
        <Icon name={icon} size="small" textColor={color} colorShade="bold" />
      )}
      <Span textColor={color} colorShade="bold">
        {children}
      </Span>
    </Tag>
  );
}

/**
 * The box at the foot of an app's sidebar: "Demo, no real money", a line on
 * what is made up, and the app's own reset button as `action`.
 */
export function DemoNote({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Box
      hasShadow={false}
      bgColor="warning"
      backgroundColorShade="soft"
      p="3"
      mt="5"
      mb="0"
    >
      <Flex alignItems="center" gap="1" mb="1">
        <Icon name="flask" textColor="warning" colorShade="bold" />
        <Strong textColor="warning" colorShade="bold">
          Demo, no real money
        </Strong>
      </Flex>
      <Paragraph textSize="7" mb={action ? '2' : '0'}>
        {children}
      </Paragraph>
      {action}
    </Box>
  );
}

/** The box in a public footer that says the business is invented. */
export function NotReal({
  name,
  kind,
  children,
}: {
  /** The invented business: "Thistlebrook". */
  name: string;
  /** What it isn't: "bank", "exchange", "broker". */
  kind: string;
  /** More to say after the standing lines. */
  children?: ReactNode;
}) {
  return (
    <Box hasShadow={false} bgColor="scheme-main-bis" p="4" mb="0">
      <Paragraph textSize="7" textColor="grey">
        <Strong>
          {name} is not a real {kind}.
        </Strong>{' '}
        This is a demo from the bestax template gallery. Every name, person,
        rate and figure is invented, nothing here is an offer, and no money
        moves. {children}
      </Paragraph>
    </Box>
  );
}

/** The brand in a navbar or a sidebar: its icon on a tile, its name, a tag. */
export function BrandMark({
  icon,
  name,
  tag,
  compact = false,
}: {
  /** A Font Awesome name: "leaf". */
  icon: string;
  name: string;
  /** A word after the name, hidden on a phone: "Bank". */
  tag?: string;
  /**
   * Shows only the mark on a phone, where an app's header has the burger and
   * its icons to fit beside it. A screen reader still hears the name.
   */
  compact?: boolean;
}) {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name={icon}
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
      />
      <Strong textSize="5" displayMobile={compact ? 'none' : undefined}>
        {name}
      </Strong>
      {compact && (
        <Span visibility="sr-only" displayTablet="none">
          {name}
        </Span>
      )}
      {tag && (
        <Tag isRounded displayMobile="none">
          {tag}
        </Tag>
      )}
    </Flex>
  );
}

/** A signed-in page's heading: its title, a line under it, and its actions. */
export function PageHeader({
  title,
  description,
  actions,
  before,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Over the title: a breadcrumb back to where the page hangs. */
  before?: ReactNode;
}) {
  return (
    <Flex
      as="header"
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap="4"
      mb="5"
    >
      <Block mb="0">
        {before}
        <Title as="h1" textSize="3" mb="1">
          {title}
        </Title>
        {description && <Paragraph textColor="grey">{description}</Paragraph>}
      </Block>
      {actions && (
        <Flex alignItems="center" flexWrap="wrap" gap="2">
          {actions}
        </Flex>
      )}
    </Flex>
  );
}

/**
 * A soft box that says one thing: an icon, a title, a line or two, and an
 * action at its end. `role` makes it speak: "status" for news, "alert" for
 * trouble.
 */
export function Callout({
  color = 'info',
  icon = 'circle-info',
  title,
  children,
  action,
  role,
}: {
  color?: Tone;
  icon?: string;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  role?: 'status' | 'alert' | 'note';
}) {
  return (
    <Box
      hasShadow={false}
      bgColor={color}
      backgroundColorShade="soft"
      p="4"
      role={role}
    >
      <Flex gap="3" alignItems="flex-start" flexWrap="wrap">
        <Icon name={icon} textColor={color} colorShade="bold" />
        {/* The words take the row and wrap; the action drops under them
            where the row is too narrow for both. */}
        <Block mb="0" flexGrow="1" style={{ flexBasis: '12rem' }}>
          {title && (
            <Paragraph
              textWeight="semibold"
              textColor={color}
              colorShade="bold"
            >
              {title}
            </Paragraph>
          )}
          {children && <Block mb="0">{children}</Block>}
        </Block>
        {action}
      </Flex>
    </Box>
  );
}

/** A figure under its label, with a note: a balance, a rate, a due date. */
export function Figure({
  label,
  value,
  note,
  size = '5',
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  /** The figure's text size, 1 (largest) to 7. */
  size?: '2' | '3' | '4' | '5' | '6';
}) {
  return (
    <Block mb="0">
      <Paragraph textSize="7" textColor="grey">
        {label}
      </Paragraph>
      {/* A figure keeps its digits level and never breaks mid-number. */}
      <Paragraph
        textSize={size}
        textWeight="bold"
        style={{ fontVariantNumeric: 'tabular-nums', wordBreak: 'normal' }}
      >
        {value}
      </Paragraph>
      {note && (
        <Paragraph textSize="7" textColor="grey">
          {note}
        </Paragraph>
      )}
    </Block>
  );
}

/**
 * One payment in a list: what it was, a line of detail, and the amount at
 * the end, written by the caller. Money in takes `tone="success"`.
 */
export function PaymentRow({
  icon,
  title,
  detail,
  amount,
  tone,
  tag,
}: {
  icon: string;
  title: ReactNode;
  detail?: ReactNode;
  amount: ReactNode;
  tone?: Tone;
  /** Beside the amount: "Paid", "Scheduled". */
  tag?: ReactNode;
}) {
  return (
    <Flex alignItems="center" gap="3" px="5" py="3">
      {/* The icon's tile: an Icon takes no scheme color for its
          background, so a small Box carries it. */}
      <Box
        hasShadow={false}
        bgColor={tone ?? 'scheme-main-ter'}
        backgroundColorShade={tone ? 'soft' : undefined}
        p="2"
        mb="0"
      >
        <Icon
          name={icon}
          textColor={tone}
          colorShade={tone ? 'bold' : undefined}
        />
      </Box>
      {/* The words give way to the amount: a flex item won't shrink below
          its longest word unless its minimum width says it may. */}
      <Block mb="0" flexGrow="1" style={{ minWidth: 0 }}>
        <Paragraph textWeight="medium">{title}</Paragraph>
        {detail && (
          <Paragraph textSize="7" textColor="grey">
            {detail}
          </Paragraph>
        )}
      </Block>
      {tag}
      <Span
        textWeight="semibold"
        textColor={tone}
        colorShade={tone ? 'on-scheme' : undefined}
        style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
      >
        {amount}
      </Span>
    </Flex>
  );
}
