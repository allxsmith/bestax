import { Icon } from '@allxsmith/bestax-bulma';
import type { Company } from '../data/jobs';

/** An invented company's mark: its icon on a soft tile of its color. */
export function CompanyLogo({
  company,
  size = 'large',
}: {
  company: Pick<Company, 'icon' | 'tone'>;
  size?: 'medium' | 'large';
}) {
  return (
    <Icon
      name={company.icon}
      size={size}
      radius="large"
      textSize={size === 'large' ? '4' : '5'}
      bgColor={company.tone}
      backgroundColorShade="soft"
      textColor={company.tone}
      colorShade="on-scheme"
      flexShrink="0"
    />
  );
}

/** A plain icon on a soft tile, for a benefit, a stage or a figure. */
export function Tile({
  name,
  tone = 'primary',
  solid,
}: {
  name: string;
  tone?: Company['tone'];
  solid?: boolean;
}) {
  return (
    <Icon
      name={name}
      size="medium"
      radius="large"
      bgColor={tone}
      backgroundColorShade={solid ? undefined : 'soft'}
      textColor={solid ? 'white' : tone}
      colorShade={solid ? undefined : 'on-scheme'}
      flexShrink="0"
    />
  );
}
