import { Flex, Icon } from '@allxsmith/bestax-bulma';

export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info';

/**
 * An icon on the soft shade of one of Bulma's colors. The marketing kit's
 * tile comes in primary and success alone, and the school tells its links
 * apart by color.
 */
export function ToneTile({
  name,
  tone = 'primary',
  hideOnPhone,
}: {
  name: string;
  tone?: Tone;
  hideOnPhone?: boolean;
}) {
  return (
    <Flex
      bgColor={tone}
      backgroundColorShade="soft"
      radius="large"
      p="3"
      flexShrink="0"
      displayMobile={hideOnPhone ? 'none' : undefined}
    >
      <Icon name={name} textSize="5" textColor={tone} colorShade="bold" />
    </Flex>
  );
}
