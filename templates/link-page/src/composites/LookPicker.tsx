import {
  Button,
  Buttons,
  ColorSwatch,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { LOOKS, LOOK_NAMES, setLook, useLook } from '../themes';

/** Four looks to dress the page in. Each changes the color and the art together. */
export function LookPicker() {
  const { name: now } = useLook();
  return (
    <>
      <Paragraph id="look" textSize="7" textWeight="semibold" mb="2">
        Pick a look
      </Paragraph>
      <Buttons isCentered role="group" aria-labelledby="look">
        {LOOK_NAMES.map(name => (
          <Button
            key={name}
            size="small"
            isRounded
            aria-pressed={name === now}
            color={name === now ? 'primary' : undefined}
            isOutlined={name === now}
            onClick={() => setLook(name)}
          >
            <ColorSwatch
              color={LOOKS[name].swatch}
              size="small"
              isRounded
              mr="2"
              aria-hidden
            />
            <span>{LOOKS[name].label}</span>
          </Button>
        ))}
      </Buttons>
    </>
  );
}
