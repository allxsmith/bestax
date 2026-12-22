/** A listing's place on the map. */
export interface MapPin {
  id: string;
  /** What the pin says, such as "$649k". */
  label: string;
  /** The listing's name for a screen reader, said after the label. */
  name: string;
  /** How far across the map it is, in percent. */
  x: number;
  /** How far down the map it is, in percent. */
  y: number;
}

/** Pins drawn as one: a single listing, or several too close to tell apart. */
export interface PinGroup {
  id: string;
  x: number;
  y: number;
  pins: MapPin[];
}

/** How close two pins may be before they gather, in percent, at zoom 1. */
const NEAR = { x: 9, y: 7 };

/**
 * Gathers the pins that would lie over each other at `zoom`. `alone` names a
 * pin that never gathers, the one that is picked. The map is half as wide
 * again as it is tall, and a pin is wider than it is tall, so the two
 * distances differ.
 */
export function gatherPins(
  pins: readonly MapPin[],
  zoom: number,
  alone?: string
): PinGroup[] {
  const groups: PinGroup[] = [];
  for (const pin of pins) {
    const near =
      pin.id === alone
        ? undefined
        : groups.find(
            group =>
              group.pins[0].id !== alone &&
              Math.abs(group.x - pin.x) < NEAR.x / zoom &&
              Math.abs(group.y - pin.y) < NEAR.y / zoom
          );
    if (near) {
      near.pins.push(pin);
      const count = near.pins.length;
      near.x += (pin.x - near.x) / count;
      near.y += (pin.y - near.y) / count;
    } else {
      groups.push({ id: pin.id, x: pin.x, y: pin.y, pins: [pin] });
    }
  }
  return groups;
}
