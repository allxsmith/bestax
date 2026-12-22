import { Flex, Icon, Title } from '@allxsmith/bestax-bulma';
import { APP } from '../content';

/** The app's mark: a seedling on a rounded green tile. */
export function Mark({ size }: { size?: 'medium' | 'large' }) {
  return (
    <Icon
      name="seedling"
      size={size}
      textSize={size === 'large' ? '3' : '6'}
      radius="large"
      bgColor="primary"
      textColor="primary"
      colorShade="invert"
      flexShrink="0"
      className={size === 'large' ? 'rain-mark' : undefined}
    />
  );
}

/** The mark beside the app's name. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="1">
      <Mark size="medium" />
      <Title as="p" textSize="5" textWeight="bold" mb="0">
        {APP.name}
      </Title>
    </Flex>
  );
}
