import { useState, type ReactNode } from 'react';
import {
  Collapse,
  ColorPicker,
  ColorSwatch,
  Icon,
  RadioCard,
  Radios,
  Title,
} from '@allxsmith/bestax-bulma';

/** The colors a backdrop comes in, as well as any other. */
export const BACKDROPS = [
  { name: 'Brook', color: '#2f8f88' },
  { name: 'Clay', color: '#c8704f' },
  { name: 'Straw', color: '#d9a441' },
  { name: 'Plum', color: '#7d5a7d' },
  { name: 'Slate', color: '#4b6473' },
];

const isListed = (value: string) =>
  BACKDROPS.some(({ color }) => color === value);

export interface BackdropPickerProps {
  /** A color as #rrggbb, or nothing for your own room. */
  value?: string;
  onChange: (value: string | undefined) => void;
  /** Your room, small. Left out, there's no room to pick. */
  room?: ReactNode;
}

/** What stands behind you in your tile: your room, a color, or any color. */
export function BackdropPicker({ value, onChange, room }: BackdropPickerProps) {
  const [isAny, setIsAny] = useState(Boolean(value && !isListed(value)));
  const picked = isAny ? 'any' : (value ?? 'room');
  return (
    <div className="live-call-backdrops">
      <Title as="h2" id="live-call-backdrop" textSize="6" mb="2">
        Your backdrop
      </Title>
      <Radios
        aria-labelledby="live-call-backdrop"
        className="live-call-swatches"
        value={picked}
        onChange={next => {
          setIsAny(next === 'any');
          // Any color starts from the one that was there.
          if (next !== 'any') onChange(next === 'room' ? undefined : next);
          else if (!value) onChange(BACKDROPS[0].color);
        }}
      >
        {room && (
          <RadioCard value="room" hasIndicator={false} title="Your room">
            <span className="live-call-swatch" aria-hidden="true">
              {room}
            </span>
          </RadioCard>
        )}
        {BACKDROPS.map(({ name, color }) => (
          <RadioCard
            key={color}
            value={color}
            hasIndicator={false}
            title={name}
          >
            <ColorSwatch
              className="live-call-swatch"
              color={color}
              aria-hidden
            />
          </RadioCard>
        ))}
        <RadioCard value="any" hasIndicator={false} title="Any color">
          <span className="live-call-swatch is-open" aria-hidden="true">
            <Icon name="palette" />
          </span>
        </RadioCard>
      </Radios>
      <Collapse open={isAny}>
        <ColorPicker
          aria-label="Backdrop color"
          format="hex"
          value={value ?? BACKDROPS[0].color}
          onChange={onChange}
          mt="3"
        />
      </Collapse>
    </div>
  );
}
