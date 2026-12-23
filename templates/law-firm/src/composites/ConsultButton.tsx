import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { FIRM } from '../content';

type Look = Pick<
  ComponentProps<typeof Button>,
  'color' | 'size' | 'isFullwidth' | 'isOutlined'
>;

/** The site's one main action, to the consultation form. */
export function ConsultButton({
  children = 'Request a consultation',
  color = 'primary',
  ...look
}: Look & { children?: ReactNode }) {
  return (
    <Button as={Link} to="/contact" color={color} {...look}>
      <Icon name="calendar-check" />
      <span>{children}</span>
    </Button>
  );
}

/** The firm's number, which rings it on a phone. */
export function CallButton(look: Look) {
  return (
    <Button as="a" href={FIRM.phoneHref} {...look}>
      <Icon name="phone" />
      <span>{FIRM.phone}</span>
    </Button>
  );
}
