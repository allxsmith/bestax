/**
 * A product's options, each a group of real radios: colors as round
 * swatches with a check on the one picked (`SwatchPicker`), sizes as buttons
 * that strike out what is sold out and mark what is running low, with a
 * size guide to open and an error to show (`SizePicker`), and options that
 * want a line of their own as cards (`OptionCards`). Every group works from
 * the keyboard as radios do, and sends its value with a form.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './variant-picker.css';
import { useId, type CSSProperties, type ReactNode } from 'react';
import {
  Badge,
  Block,
  ColorSwatch,
  Flex,
  Icon,
  LinkButton,
  Paragraph,
  Radio,
  RadioCard,
  Radios,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { formatMoney, type MoneyOptions, type Variant } from '../store-kit';

export type { Variant } from '../store-kit';

/** "Color: Clay", over a group, with room for something at the line's end. */
function PickerLabel({
  id,
  label,
  picked,
  hidden,
  children,
}: {
  id: string;
  label: ReactNode;
  picked?: ReactNode;
  hidden?: boolean;
  children?: ReactNode;
}) {
  const words = (
    <Paragraph
      id={id}
      textSize="7"
      mb={children ? '0' : '2'}
      visibility={hidden ? 'sr-only' : undefined}
    >
      <Strong>{label}:</Strong> {picked}
    </Paragraph>
  );
  if (!children) return words;
  return (
    <Flex justifyContent="space-between" alignItems="baseline" gap="3" mb="2">
      {words}
      {children}
    </Flex>
  );
}

export interface SwatchPickerProps {
  /** What is being picked, such as `Color`, which names the group. */
  label?: string;
  /** The colors: each a `value`, the `label` a buyer reads and the `color` its swatch paints. */
  options: Variant[];
  /** The `value` of the color picked. */
  value?: string;
  onChange: (value: string) => void;
  /** The radios' name in a form. Left out, the group makes one up. */
  name?: string;
  /** `large` for swatches a touch bigger, such as a fabric's. */
  size?: 'large';
  /**
   * Leaves the "Color: Clay" line to a screen reader, for a group that sits
   * beside a label of the page's own, such as one row of fabrics among
   * several.
   */
  hideLabel?: boolean;
  /** After the picked color's name, such as what it adds to the price. */
  note?: ReactNode;
  className?: string;
}

/** Colors as round swatches, the picked one ringed and checked. */
export function SwatchPicker({
  label = 'Color',
  options,
  value,
  onChange,
  name,
  size,
  hideLabel,
  note,
  className,
}: SwatchPickerProps) {
  const id = useId();
  const picked = options.find(option => option.value === value);
  return (
    <Block mb="0" className={className}>
      <PickerLabel
        id={`${id}-label`}
        label={label}
        hidden={hideLabel}
        picked={
          <>
            {picked?.label}
            {note}
          </>
        }
      />
      <Radios
        name={name}
        value={value ?? ''}
        onChange={onChange}
        aria-labelledby={`${id}-label`}
        className={
          size === 'large' ? 'variant-swatches is-large' : 'variant-swatches'
        }
      >
        {options.map(option => (
          <Radio
            key={option.value}
            value={option.value}
            disabled={option.stock === 0}
            aria-label={option.label}
            title={option.label}
            className="variant-swatch"
          >
            <ColorSwatch
              color={option.color ?? 'transparent'}
              isRounded
              aria-hidden
            >
              <Icon name="check" size="small" />
            </ColorSwatch>
          </Radio>
        ))}
      </Radios>
    </Block>
  );
}

/** The words the size picker writes, for another language. */
export interface SizePickerLabels {
  /** In place of a size, before one is picked. */
  pickOne?: string;
  /** The size guide's link. */
  sizeGuide?: string;
  /** A size running low, such as "XS: 2 left". */
  low?: (label: string, stock: number) => string;
  /** The sizes that are gone, such as "XXL sold out". */
  soldOut?: (labels: string[]) => string;
  /** What a screen reader hears after a sold-out size's name. */
  soldOutName?: string;
}

export interface SizePickerProps {
  /** What is being picked, which names the group. */
  label?: string;
  /**
   * The sizes: each a `value` and the `label` on its button. A `stock` of 0
   * strikes it out and takes it out of the choice, and one at or under
   * `lowStock` marks it as running low.
   */
  options: Variant[];
  /** The `value` of the size picked, or nothing before one is. */
  value?: string;
  onChange: (value: string) => void;
  /** The radios' name in a form. Left out, the group makes one up. */
  name?: string;
  /** How many buttons a row holds. Left out, one row holds them all, up to six. */
  columns?: number;
  /** A size with this many left or fewer is marked as running low. */
  lowStock?: number;
  /** Opens the size guide. Left out, the picker offers none. */
  onSizeGuide?: () => void;
  /**
   * Why the product can't be added yet, such as "Pick a size to add this to
   * your bag." It rings the sizes in the danger color and reads out with
   * the group.
   */
  error?: string;
  /** The group's id, for the page to move focus to it with `focusPicker`. */
  id?: string;
  labels?: SizePickerLabels;
  className?: string;
}

const LOW = (label: string, stock: number) => `${label}: ${stock} left`;
const SOLD_OUT = (labels: string[]) => `${labels.join(', ')} sold out`;

/** Sizes as buttons, with what is sold out struck through and what is low marked. */
export function SizePicker({
  label = 'Size',
  options,
  value,
  onChange,
  name,
  columns = Math.min(Math.max(options.length, 1), 6),
  lowStock = 3,
  onSizeGuide,
  error,
  id: givenId,
  labels,
  className,
}: SizePickerProps) {
  const ownId = useId();
  const id = givenId ?? ownId;
  const picked = options.find(option => option.value === value);
  const isLow = (option: Variant) =>
    option.stock !== undefined && option.stock > 0 && option.stock <= lowStock;
  const low = options.filter(isLow);
  const gone = options.filter(option => option.stock === 0);
  const notes = [
    ...low.map(option => (labels?.low ?? LOW)(option.label, option.stock!)),
    ...(gone.length
      ? [(labels?.soldOut ?? SOLD_OUT)(gone.map(option => option.label))]
      : []),
  ];
  const described = error
    ? `${id}-error`
    : notes.length
      ? `${id}-stock`
      : undefined;
  return (
    <Block
      mb="0"
      id={id}
      className={className}
      style={{ '--variant-picker-columns': columns } as CSSProperties}
    >
      <PickerLabel
        id={`${id}-label`}
        label={label}
        picked={picked?.label ?? labels?.pickOne ?? 'Pick one'}
      >
        {onSizeGuide ? (
          <LinkButton
            type="button"
            variant="ghost"
            size="small"
            aria-haspopup="dialog"
            className="variant-size-guide"
            onClick={onSizeGuide}
          >
            <Icon name="ruler" size="small" />
            <span>{labels?.sizeGuide ?? 'Size guide'}</span>
          </LinkButton>
        ) : null}
      </PickerLabel>
      <Radios
        name={name}
        value={value ?? ''}
        onChange={onChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={described}
        aria-invalid={error ? true : undefined}
        aria-required
        className={error ? 'variant-sizes is-danger' : 'variant-sizes'}
      >
        {options.map(option => {
          const size = (
            <Radio
              key={option.value}
              value={option.value}
              disabled={option.stock === 0}
              className="variant-size"
            >
              {option.label}
              {option.stock === 0 ? (
                <Span visibility="sr-only">
                  {' '}
                  {labels?.soldOutName ?? '(sold out)'}
                </Span>
              ) : null}
            </Radio>
          );
          return isLow(option) ? (
            <Badge
              key={option.value}
              dot
              color="warning"
              className="variant-size-low"
            >
              {size}
            </Badge>
          ) : (
            size
          );
        })}
      </Radios>
      {error ? (
        <Paragraph
          id={`${id}-error`}
          role="alert"
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
          mt="2"
          className="variant-picker-note"
        >
          <Icon name="circle-exclamation" size="small" />
          <span>{error}</span>
        </Paragraph>
      ) : notes.length ? (
        <Paragraph
          id={`${id}-stock`}
          textSize="7"
          textColor="grey"
          mt="2"
          className="variant-picker-note"
        >
          {low.length ? (
            <Icon name="circle" size="small" textColor="warning" aria-hidden />
          ) : null}
          <span>{notes.join(' · ')}</span>
        </Paragraph>
      ) : null}
    </Block>
  );
}

/**
 * Move focus to a picker's first choice, such as after "Add to bag" found
 * no size picked: the buyer lands on the sizes, and a screen reader reads
 * the group with its error.
 */
export function focusPicker(id: string) {
  document
    .getElementById(id)
    ?.querySelector<HTMLInputElement>('input:checked, input:not(:disabled)')
    ?.focus();
}

/** An option on a card: a variant, with a line about it and a small drawing. */
export interface OptionCard extends Variant {
  /** A line under the label, such as `218 cm wide`. */
  description?: ReactNode;
  /** A small drawing or an Icon beside the label, such as the option's outline. */
  media?: ReactNode;
}

export interface OptionCardsProps {
  /** What is being picked, such as `Size`, which names the group. */
  label: string;
  /**
   * The options. `price` shows as the option's own price and `extra` as what
   * it adds ("+$80"). A `color` draws a round chip before the label, and a
   * `stock` of 0 takes the option out of the choice.
   */
  options: OptionCard[];
  /** The `value` of the option picked. */
  value?: string;
  onChange: (value: string) => void;
  /** The radios' name in a form. Left out, the group makes one up. */
  name?: string;
  /** How many cards a row holds. */
  columns?: number;
  /**
   * Smaller cards with no radio drawn in them, the edge alone showing the
   * pick, for a few short options such as a leg finish.
   */
  compact?: boolean;
  /** Shows the picked option's label after the group's ("Legs: Oak"). */
  showPicked?: boolean;
  /** The currency and how to write it. */
  money?: MoneyOptions;
  className?: string;
}

/** Options as RadioCards, each with its line, its drawing and its price. */
export function OptionCards({
  label,
  options,
  value,
  onChange,
  name,
  columns = 2,
  compact,
  showPicked,
  money,
  className,
}: OptionCardsProps) {
  const id = useId();
  const picked = options.find(option => option.value === value);
  const priceOf = (option: OptionCard) =>
    option.price !== undefined
      ? formatMoney(option.price, money)
      : option.extra
        ? `+${formatMoney(option.extra, money)}`
        : null;
  return (
    <Block
      mb="0"
      className={className}
      style={{ '--variant-picker-columns': columns } as CSSProperties}
    >
      {showPicked ? (
        <PickerLabel id={`${id}-label`} label={label} picked={picked?.label} />
      ) : (
        <Paragraph id={`${id}-label`} textSize="7" mb="2">
          <Strong>{label}</Strong>
        </Paragraph>
      )}
      <Radios
        name={name}
        value={value ?? ''}
        onChange={onChange}
        aria-labelledby={`${id}-label`}
        className={compact ? 'variant-options is-compact' : 'variant-options'}
      >
        {options.map(option => {
          const price = priceOf(option);
          return compact ? (
            <RadioCard
              key={option.value}
              value={option.value}
              color="primary"
              disabled={option.stock === 0}
              hasIndicator={false}
              className="variant-option"
              title={
                <Span className="variant-option-row">
                  {option.color ? (
                    <ColorSwatch
                      color={option.color}
                      size="small"
                      isRounded
                      aria-hidden
                    />
                  ) : (
                    option.media
                  )}
                  <span>{option.label}</span>
                </Span>
              }
              description={price ?? option.description}
            />
          ) : (
            <RadioCard
              key={option.value}
              value={option.value}
              color="primary"
              disabled={option.stock === 0}
              className="variant-option"
              title={
                <Span className="variant-option-row is-spread">
                  <span>{option.label}</span>
                  {option.media}
                </Span>
              }
              description={
                <Span className="variant-option-row is-spread">
                  <span>{option.description}</span>
                  {price ? <Strong>{price}</Strong> : null}
                </Span>
              }
            />
          );
        })}
      </Radios>
    </Block>
  );
}
