import { Button, Icon, SegmentedControl } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { EVERYONE, VIEWS, type Pick, type Said, type View } from '../data/pick';
import type { Who } from '../data/resume';
import { CommandLine } from './CommandLine';
import { PAGE_LINES } from './PrintCopy';

function Knob({
  flag,
  label,
  options,
  value,
  onChange,
}: {
  flag: string;
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={`knob is-${flag}`}>
      <p aria-hidden="true">--{flag}</p>
      <SegmentedControl
        aria-label={label}
        color="primary"
        hasAddons
        value={value}
        onChange={onChange}
      >
        {options.map(each => (
          <SegmentedControl.Segment key={each} value={each}>
            {each}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
    </div>
  );
}

const lineCount = (count: number) =>
  `${count} ${count === 1 ? 'line' : 'lines'}`;

/** How full the last page is, or how much too full. */
export function room(lines: number[]): { text: string; isOver: boolean } {
  const over = lines.findIndex(count => count > PAGE_LINES);
  if (over >= 0) {
    const extra = lineCount(lines[over]! - PAGE_LINES);
    return {
      text:
        lines.length === 1
          ? `${extra} too many`
          : `page ${over + 1} is ${extra} over`,
      isOver: true,
    };
  }
  const left = PAGE_LINES - lines.at(-1)!;
  if (lines.length === 1)
    return {
      text: left ? `${lineCount(left)} to spare` : 'full to the last line',
      isOver: false,
    };
  const full = lines.at(-1)! / PAGE_LINES;
  const amount =
    full < 0.2
      ? 'hardly begun'
      : full < 0.4
        ? 'a third full'
        : full < 0.6
          ? 'half full'
          : full < 0.85
            ? 'mostly full'
            : 'full';
  return { text: `page 2 is ${amount}`, isOver: false };
}

/** The printer: the command, its three flags as buttons, and the page count. */
export function Printer({
  pick,
  lines,
  go,
  onSaid,
  onPrint,
}: {
  pick: Pick;
  lines: number[];
  go: (change: Partial<Pick>) => void;
  onSaid: (said: Said) => void;
  onPrint: () => void;
}) {
  const fits = lines.length > 0 ? room(lines) : undefined;
  return (
    <header className="printer">
      <div className="printer-top">
        <div className="printer-first">
          <CommandLine pick={pick} onSaid={onSaid} />
          <p
            className={`display${fits?.isOver ? ' is-over' : ''}`}
            role="status"
          >
            <b>{pick.pages === 1 ? '1 page' : '2 pages'}</b>
            <span>{fits?.text}</span>
          </p>
        </div>
        <div className="printer-knobs">
          <Knob
            flag="for"
            label="Who it’s for"
            options={EVERYONE}
            value={pick.who}
            onChange={who => go({ who: who as Who })}
          />
          <Knob
            flag="pages"
            label="Pages"
            options={['1', '2']}
            value={String(pick.pages)}
            onChange={pages => go({ pages: pages === '1' ? 1 : 2 })}
          />
          <Knob
            flag="as"
            label="View"
            options={VIEWS}
            value={pick.as}
            onChange={as => go({ as: as as View })}
          />
          <div className="printer-buttons">
            <Button onClick={onPrint}>
              <Icon name="print" />
              <span>Print</span>
            </Button>
            <SchemeToggle />
          </div>
        </div>
      </div>
      <div className="printer-slot" aria-hidden="true" />
    </header>
  );
}
