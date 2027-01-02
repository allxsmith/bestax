import { Slider } from '@allxsmith/bestax-bulma';

/** A slider with what it's at beside its name, and a word under it. */
export function Dial({
  name,
  value,
  range,
  say,
  isChanged = false,
  note,
  onChange,
}: {
  name: string;
  value: number;
  range: { min: number; max: number; step: number };
  say: (amount: number) => string;
  isChanged?: boolean;
  note?: string;
  onChange: (amount: number) => void;
}) {
  return (
    <div className="dial">
      <div className="dial-head">
        <span aria-hidden="true">{name}</span>
        {/* The slider says each new value itself. */}
        <output
          aria-live="off"
          className={isChanged ? 'is-changed' : undefined}
        >
          {say(value)}
        </output>
      </div>
      <Slider
        ariaLabel={name}
        {...range}
        value={value}
        onChange={onChange}
        getAriaValueText={say}
        tooltip="hidden"
        isCircle
      />
      {note && <p className="is-quiet">{note}</p>}
    </div>
  );
}
