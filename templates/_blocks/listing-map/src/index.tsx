import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  Box,
  Button,
  Buttons,
  Icon,
  IconButton,
  Span,
} from '@allxsmith/bestax-bulma';
import { TownMap } from '../../scenes/town-map';
import { useColorMode } from '../color-scheme';
import { gatherPins, type MapPin } from './gather';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './listing-map.css';

export { gatherPins, type MapPin, type PinGroup } from './gather';

/** A name written on the map, such as a neighborhood's. */
export interface MapLabel {
  name: string;
  x: number;
  y: number;
}

export interface ListingMapProps {
  pins: readonly MapPin[];
  /** What the map shows, such as "Homes for sale in Sablewater". */
  label: string;
  labels?: readonly MapLabel[];
  /** The picked pin's id. */
  selected?: string;
  /** Called with a pin's id, or with nothing when the picked one is let go. */
  onSelect: (id: string | undefined) => void;
  /** The picked listing, in a card over the foot of the map, across from its pin. */
  children?: ReactNode;
  /** The town's seed, which places its trees and tints its blocks. */
  seed?: number;
  /** The map's height, any CSS length. It fills its box's width. */
  height?: string;
}

const ZOOMS = [1, 1.5, 2.25, 3.5];
const place = (at: { x: number; y: number }): CSSProperties => ({
  left: `${at.x}%`,
  top: `${at.y}%`,
});

/**
 * The listings of a page on a drawn town. The map scrolls inside its frame,
 * so a finger, a wheel and the arrow keys all move it, and the zoom keeps
 * the middle where it was. It is a picture, not a real place: a site with
 * real addresses puts its map service's component here and keeps the pins.
 * On the dark scheme the town is painted at dusk.
 */
export function ListingMap({
  pins,
  label,
  labels = [],
  selected,
  onSelect,
  children,
  seed,
  height = '32rem',
}: ListingMapProps) {
  const viewRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  // The point the view centers on, as a share of the map.
  const centerRef = useRef({ x: 0.5, y: 0.5 });
  const zoom = ZOOMS[step];
  const closest = step === ZOOMS.length - 1;
  const { scheme } = useColorMode();
  const groups = useMemo(
    () => gatherPins(pins, zoom, selected),
    [pins, zoom, selected]
  );
  const picked = pins.find(pin => pin.id === selected);
  const pickedX = picked?.x;
  const pickedY = picked?.y;

  const center = () => {
    const view = viewRef.current;
    if (!view) return;
    view.scrollLeft =
      centerRef.current.x * view.scrollWidth - view.clientWidth / 2;
    view.scrollTop =
      centerRef.current.y * view.scrollHeight - view.clientHeight / 2;
  };
  const remember = () => {
    const view = viewRef.current;
    if (!view) return;
    centerRef.current = {
      x: (view.scrollLeft + view.clientWidth / 2) / view.scrollWidth,
      y: (view.scrollTop + view.clientHeight / 2) / view.scrollHeight,
    };
  };

  useLayoutEffect(center, [zoom]);
  // A pin picked from the page's list comes into the middle of the view.
  useEffect(() => {
    if (pickedX === undefined || pickedY === undefined) return;
    centerRef.current = { x: pickedX / 100, y: pickedY / 100 };
    center();
  }, [pickedX, pickedY]);

  const zoomTo = (next: number, at?: { x: number; y: number }) => {
    if (at) centerRef.current = { x: at.x / 100, y: at.y / 100 };
    setStep(Math.min(Math.max(next, 0), ZOOMS.length - 1));
  };

  // A pin let go may gather with its neighbors again, and the card goes too,
  // so focus that was on either moves to the button that holds the pin now.
  const pinId = useId();
  const letGoRef = useRef<string | undefined>(undefined);
  const letGo = (id: string) => {
    letGoRef.current = id;
    onSelect(undefined);
  };
  useEffect(() => {
    const id = letGoRef.current;
    if (id === undefined || selected !== undefined) return;
    letGoRef.current = undefined;
    const group = groups.find(({ pins }) => pins.some(pin => pin.id === id));
    if (!group) return;
    document
      .getElementById(`${pinId}-${group.id}`)
      ?.focus({ preventScroll: true });
  }, [groups, selected, pinId]);
  // Where pins can't part, each press picks the one after the picked pin, so
  // every listing on the spot has its turn.
  const pickedAt = pins.findIndex(pin => pin.id === selected);

  return (
    <div
      className="listing-map"
      role="group"
      aria-label={label}
      style={{ height }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || selected === undefined) return;
        const held = (event.target as Element).closest(
          '.listing-map-card, .listing-map-canvas li'
        );
        if (held) letGo(selected);
        else onSelect(undefined);
      }}
    >
      <div
        ref={viewRef}
        className="listing-map-view"
        role="region"
        aria-label="Map"
        tabIndex={0}
        onScroll={remember}
      >
        <div
          className="listing-map-canvas"
          style={{ '--listing-map-zoom': zoom } as CSSProperties}
        >
          <TownMap
            seed={seed}
            palette={scheme === 'dark' ? 'dusk' : 'day'}
            fit="cover"
            still
            label="A drawn town, not a real place"
          />
          {labels.map(each => (
            <Span
              key={each.name}
              className="listing-map-label"
              style={place(each)}
              textSize="7"
              textWeight="semibold"
              textTransform="uppercase"
              aria-hidden="true"
            >
              {each.name}
            </Span>
          ))}
          <ul>
            {groups.map(group => {
              const [pin] = group.pins;
              const one = group.pins.length === 1;
              const on = one && pin.id === selected;
              const next =
                group.pins.find(each => pins.indexOf(each) > pickedAt) ?? pin;
              return (
                <li key={group.id} style={place(group)}>
                  <Button
                    id={`${pinId}-${group.id}`}
                    type="button"
                    size="small"
                    isRounded
                    color={on || !one ? 'primary' : undefined}
                    className={one ? 'listing-map-pin' : undefined}
                    aria-pressed={one ? on : undefined}
                    aria-label={
                      one
                        ? `${pin.label}, ${pin.name}`
                        : `${group.pins.length} listings here. ${closest ? `Show ${next.name}` : 'Zoom in'}`
                    }
                    onClick={() => {
                      if (on) letGo(pin.id);
                      else if (one) onSelect(pin.id);
                      else if (closest) onSelect(next.id);
                      else zoomTo(step + 1, group);
                    }}
                  >
                    {one ? pin.label : `+${group.pins.length}`}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {/* A spent button stays enabled to the browser, so it keeps focus. */}
      <Buttons hasAddons className="listing-map-zoom" mb="0">
        <IconButton
          icon={<Icon name="plus" />}
          aria-label="Zoom in"
          aria-disabled={closest}
          onClick={() => zoomTo(step + 1)}
        />
        <IconButton
          icon={<Icon name="minus" />}
          aria-label="Zoom out"
          aria-disabled={step === 0}
          onClick={() => zoomTo(step - 1)}
        />
      </Buttons>
      {picked && children && (
        <Box
          className={`listing-map-card${picked.x < 50 ? ' is-right' : ''}`}
          p="3"
          mb="0"
        >
          {children}
        </Box>
      )}
    </div>
  );
}
