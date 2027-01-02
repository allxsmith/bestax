import type { ReactNode } from 'react';
import {
  Button,
  Icon,
  SegmentedControl,
  Span,
  Tag,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import type { Call, Part } from './types';
import { WAYS, countOf } from './words';

export interface CallControlsProps {
  call: Call;
  /** How you are in it. */
  part: Part;
  /** Changes that. Left out, as in a call of two, nothing offers to. */
  onPartChange?: (part: Part) => void;
  isHandUp?: boolean;
  /** Left out, nothing offers to raise a hand. */
  onHandChange?: (isUp: boolean) => void;
  hasCaptions: boolean;
  onCaptionsChange: (isOn: boolean) => void;
  /** What else stands in the row, such as a button for the backdrop. */
  children?: ReactNode;
  /** @defaultValue 'Leave' */
  leaveText?: string;
  onLeave: () => void;
}

/** The row along the foot of a call: how you're in it, and what you can do. */
export function CallControls({
  call,
  part,
  onPartChange,
  isHandUp = false,
  onHandChange,
  hasCaptions,
  onCaptionsChange,
  children,
  leaveText = 'Leave',
  onLeave,
}: CallControlsProps) {
  return (
    <div className="live-call-controls">
      {onPartChange && (
        <SegmentedControl
          className="live-call-segments live-call-ways"
          aria-label="How you’re in the call"
          color="primary"
          value={part}
          onChange={next => onPartChange(next as Part)}
          mb="0"
        >
          {WAYS.map(way => {
            const count = countOf(call, way.part);
            return (
              <SegmentedControl.Segment key={way.part} value={way.part}>
                <Icon name={way.icon} size="small" />
                <span>{way.name}</span>
                <Tag isRounded aria-hidden="true">
                  {count}
                </Tag>
                <Span visibility="sr-only">
                  , {count} {way.part}
                </Span>
              </SegmentedControl.Segment>
            );
          })}
        </SegmentedControl>
      )}
      <div className="live-call-actions">
        {onHandChange && (
          <ToggleButton
            pressed={isHandUp}
            onPressedChange={onHandChange}
            color="primary"
          >
            <Icon name="hand" size="small" />
            <span>Raise hand</span>
          </ToggleButton>
        )}
        <ToggleButton
          pressed={hasCaptions}
          onPressedChange={onCaptionsChange}
          color="primary"
        >
          <Icon name="closed-captioning" size="small" />
          <span>Captions</span>
        </ToggleButton>
        {children}
        <Button color="danger" onClick={onLeave}>
          <Icon name="arrow-right-from-bracket" size="small" />
          <span>{leaveText}</span>
        </Button>
      </div>
    </div>
  );
}
