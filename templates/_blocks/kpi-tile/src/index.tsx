// A KPI tile: one figure on a dashboard, in a box. Its label, the figure, the
// change since last time and a note, with an icon on a tint at the corner, or
// a Live tag for a figure that moves, and room under it for a sparkline or a
// progress bar.
import type { ComponentProps, ReactNode } from 'react';
import { Badge, Box, Flex, Icon, Stat, Tag } from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface KpiTileProps extends Omit<
  ComponentProps<typeof Box>,
  'children' | 'color'
> {
  /** What the figure is. */
  label: string;
  /** The figure: a number, which `format` writes, or text of your own. */
  value: ReactNode;
  /** `Intl.NumberFormat` options for a number `value`. */
  format?: Intl.NumberFormatOptions;
  /** The locale to write numbers in. Left out, the page's `LocaleProvider`'s. */
  locale?: string;
  /** The change since last time, as Stat takes it: a fraction, unless `changeFormat` says. */
  change?: number;
  changeFormat?: Intl.NumberFormatOptions;
  /** The change's color, for one where up is bad news, such as churn. */
  changeColor?: Tone;
  /** A short note under the figure, such as "vs November". */
  description?: ReactNode;
  /** A Font Awesome name for the icon at the corner. */
  icon?: string;
  /** The icon's tint. */
  color?: Tone;
  /** A Live tag in the icon's place, for a figure the clock moves. */
  live?: boolean;
  /** A skeleton in place of the figure, while it loads. */
  loading?: boolean;
  /** The figure's size, a step of Stat's. A phone's two tiles to a row take `small`. */
  size?: 'small' | 'medium' | 'large';
  /** What goes under the figure: a sparkline, a progress bar. */
  children?: ReactNode;
}

export function KpiTile({
  label,
  value,
  format,
  locale,
  change,
  changeFormat,
  changeColor,
  description,
  icon,
  color = 'primary',
  live = false,
  loading = false,
  size,
  children,
  ...box
}: KpiTileProps) {
  return (
    <Box p="4" mb="0" {...box}>
      <Flex justifyContent="space-between" alignItems="flex-start" gap="2">
        <Stat
          label={label}
          value={value}
          format={format}
          locale={locale}
          change={change}
          changeFormat={changeFormat}
          changeColor={changeColor}
          description={description}
          loading={loading}
          size={size}
          flexGrow="1"
        />
        {live ? (
          <Tag color="success" isLight isRounded>
            <Badge dot pulse color="success" mr="2" />
            Live
          </Tag>
        ) : (
          icon && (
            <Icon
              name={icon}
              size="medium"
              bgColor={color}
              backgroundColorShade="soft"
              textColor={color}
              colorShade="bold"
              radius="normal"
              flexShrink="0"
              displayMobile="none"
            />
          )
        )}
      </Flex>
      {children && (
        <Box p="0" mt="3" mb="0" hasShadow={false} bgColor="inherit">
          {children}
        </Box>
      )}
    </Box>
  );
}
