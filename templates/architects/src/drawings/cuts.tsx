import type { ReactNode } from 'react';
import { Block, Person } from './parts.tsx';

/**
 * A building cut down the middle, by its id, in feet and standing on the
 * ground. Only the ones whose project has a `cut` line need one.
 */
export const CUTS: Record<string, ReactNode> = {
  'reedmace-house': (
    <>
      <path className="light" d="M17.5-19.5L23-22 14-1H3z" />
      <path className="light" d="M30-14L35.5-12.3 38-1H30z" />
      <path className="cut" d="M0 0V-12L26-24V0M26-16L40-11V0" />
      <path className="cut is-thin" d="M13-10.5H26" />
      <Block x={18} up={10.5} wide={6.5} high={2} className="furniture" />
      <Block x={3} wide={7} high={3} className="furniture" />
      <Block x={29} wide={2} high={6} className="furniture" />
      <Person x={12.5} />
      <Person x={34.5} isTurned />
    </>
  ),
  'saltmarsh-library': (
    <>
      {[0, 20, 40, 60].map(x => (
        <path
          key={x}
          className="light"
          d={`M${x + 14.3}-35L${x + 19.5}-27 ${x + 8}-1H${Math.max(0, x - 4)}z`}
        />
      ))}
      <path
        className="cut"
        d="M0 0V-27L14-36 20-27 34-36 40-27 54-36 60-27 74-36 80-27V0"
      />
      <path className="cut is-thin" d="M0-18H6M74-18H80" />
      {[10, 30, 50].map(x => (
        <g key={x}>
          <Block x={x} wide={8} high={7} className="furniture" />
          <path className="line is-thin" d={`M${x}-3.5h8`} />
        </g>
      ))}
      <Person x={24} />
      <Person x={44} isTurned />
      <Person x={66} />
    </>
  ),
};
