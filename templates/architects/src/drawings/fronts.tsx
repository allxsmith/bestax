import type { ReactNode } from 'react';
import { Block, Boards, Windows } from './parts.tsx';

const each = (many: number) =>
  Array.from({ length: many }, (_, index) => index);

/**
 * The front of each building, by its id, in feet and standing on the ground.
 * Drawn once, and used at whatever size a page needs.
 */
export const FRONTS: Record<string, ReactNode> = {
  'reedmace-house': (
    <>
      <path className="wall" d="M0 0V-12L26-24V0z" />
      <path className="wall is-shaded" d="M26 0V-16L40-11V0z" />
      <Boards x={26} wide={14} high={10.5} step={2} />
      <Windows x={3} up={1} wide={10} high={8} bars={2} />
      <Windows x={17} up={11.5} wide={6} high={5} />
      <Windows x={30} up={2} wide={6} high={6} bars={1} />
      <Block x={17} wide={4} high={8} className="door" />
    </>
  ),
  'tern-street': (
    <>
      <Block wide={16} high={11} />
      <Block x={2} up={11} wide={12} high={9} className="wall is-shaded" />
      <Boards x={2} up={11} wide={12} high={9} step={1.5} />
      <Windows x={1.5} up={0.8} wide={13} high={8} bars={3} />
      <Windows x={5} up={13} wide={6} high={5} />
    </>
  ),
  'saltmarsh-library': (
    <>
      {each(4).map(bay => (
        <g key={bay} transform={`translate(${bay * 20} 0)`}>
          <path
            className={bay % 2 ? 'wall is-shaded' : 'wall'}
            d="M0-18V-27L14-36 20-27V-18z"
          />
          <path className="lit" d="M14.6-33.6L19.2-26.8V-21H14.6z" />
        </g>
      ))}
      <Block wide={80} high={18} />
      <Windows
        x={3}
        up={1}
        wide={10.4}
        high={14}
        many={4}
        step={12.4}
        bars={2}
      />
      <Block x={55} wide={9} high={11} className="door" />
      <Windows x={67} up={3} wide={10} high={9} bars={1} />
    </>
  ),
  'heron-tower': (
    <>
      <path
        className="line"
        d="M2 0L4.5-56M12 0L9.5-56M2.6-14L11-28M11.4-14L3.4-28M3.4-28L10-42M10.6-28L4-42M4-42L9.5-56M10-42L4.5-56M2.6-14h8.8M3.4-28h7.3M4-42h6"
      />
      <Block x={1} up={56} wide={12} high={9} />
      <Windows x={2.5} up={58.5} wide={9} high={4} bars={2} />
      <path className="wall is-shaded" d="M0-65L14-70V-65z" />
    </>
  ),
  'the-boathouse': (
    <>
      <path className="wall" d="M0 0V-16Q26-36 52-16V0z" />
      <Boards wide={52} high={15} step={3.25} />
      <Windows x={4} up={0.5} wide={12} high={11} many={3} step={16} bars={2} />
      <path className="lit" d="M12-19Q26-28 40-19z" />
    </>
  ),
  'oxbow-school': (
    <>
      {each(5).map(bay => (
        <g key={bay} transform={`translate(${bay * 30} 0)`}>
          <path
            className={bay % 2 ? 'wall is-shaded' : 'wall'}
            d="M0 0V-16L30-24V0z"
          />
          <Windows
            x={3}
            up={2}
            wide={11}
            high={9}
            many={2}
            step={13}
            bars={2}
          />
        </g>
      ))}
      <Block x={60} wide={24} high={30} />
      <Windows x={63} up={13} wide={18} high={12} bars={5} />
      <Block x={67} wide={10} high={9} className="door" />
    </>
  ),
  'kiln-row': each(9).map(home => (
    <g key={home} transform={`translate(${home * 18} 0)`}>
      <path
        className={home % 3 === 1 ? 'wall is-shaded' : 'wall'}
        d="M0 0V-24L9-34 18-24V0z"
      />
      <Windows x={9.5} up={2.5} wide={6} high={6.5} bars={1} />
      <Windows x={3} up={13} wide={4.5} high={6} many={2} step={7} />
      <Block x={3} wide={4} high={8} className="door" />
      <circle className="lit" cx="9" cy="-27" r="1.6" />
    </g>
  )),
  'larkmoor-clinic': (
    <g className="planned">
      <Block wide={70} high={14} />
      <Block x={44} up={14} wide={60} high={12} />
      <path
        className="boards"
        d="M70 0V-14M84 0V-14M98 0V-14M0-7H70M14 0V-14M28 0V-14M42 0V-14M56 0V-14"
      />
    </g>
  ),
};
