import { Flex, Icon, Strong } from '@allxsmith/bestax-bulma';

/** Slatewing's mark: a feather on a primary square, an Icon with helpers. */
export function Mark({ size = 'medium' }: { size?: 'medium' | 'large' }) {
  return (
    <Icon
      name="feather-pointed"
      size={size}
      bgColor="primary"
      textColor="white"
      radius="normal"
      textSize={size === 'large' ? '4' : undefined}
    />
  );
}

/** The mark and the name, for the header. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Mark />
      <Strong textSize="5" displayTouch="none">
        Slatewing
      </Strong>
    </Flex>
  );
}
