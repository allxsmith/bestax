// When the person signed in is away: set it, change it, or be back early.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Block,
  Box,
  Button,
  Buttons,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import { momentInFull } from '../dates';
import { AwayForm } from './AwayForm';
import { useApp } from './useApp';
import { useAway } from './useAway';

/** The button that's there whether or not a time away is. */
const SET = 'set-time-away';
const focusSet = () => document.getElementById(SET)?.focus();

/** Ends the time away, or takes off one that hasn't started. */
function EndButton({ isNow }: { isNow: boolean }) {
  const { send } = useApp();
  const ref = useRef<HTMLButtonElement>(null);
  // It goes with the time away, which can run out while the button has focus.
  useLayoutEffect(() => {
    const button = ref.current;
    return () => {
      if (button && button === document.activeElement) focusSet();
    };
  }, []);
  return (
    <Button
      ref={ref}
      color={isNow ? 'primary' : undefined}
      onClick={async () => {
        const isDone = await send(
          () => mailApi.away(null),
          isNow
            ? 'Welcome back. Rules give you mail again'
            : 'Your time away is removed'
        );
        // Safari doesn't focus a button that's clicked.
        if (isDone) focusSet();
      }}
    >
      {isNow ? 'I’m back' : 'Remove'}
    </Button>
  );
}

export function YourTimeAway() {
  const { awayOf } = useAway();
  const away = awayOf('me');
  const [isSetting, setSetting] = useState(false);
  const wasSettingRef = useRef(false);
  useEffect(() => {
    if (wasSettingRef.current && !isSetting) focusSet();
    wasSettingRef.current = isSetting;
  }, [isSetting]);

  return (
    <Box p="4" mb="4">
      {isSetting ? (
        <AwayForm time={away} onDone={() => setSetting(false)} />
      ) : (
        <Flex alignItems="center" flexWrap="wrap" gap="3">
          <Flex alignItems="center" gap="3" className="shrinks away-words">
            <Icon
              name={
                away?.isNow ? 'plane' : away ? 'plane-departure' : 'user-clock'
              }
              size="medium"
              bgColor={away?.isNow ? 'warning' : undefined}
              backgroundColorShade={away?.isNow ? 'soft' : undefined}
              textColor={away?.isNow ? 'warning' : undefined}
              colorShade={away?.isNow ? 'bold' : undefined}
              radius="normal"
            />
            <Block mb="0" className="shrinks">
              <Strong display="block">
                {!away
                  ? 'Going to be away?'
                  : away.isNow
                    ? `You’re away until ${momentInFull(away.to)}`
                    : `You’re away from ${momentInFull(away.from)}`}
              </Strong>
              <Paragraph textSize="7">
                {!away
                  ? 'Say when, and rules leave your new mail for the team until you’re back.'
                  : away.isNow
                    ? 'Rules leave your new mail for the team. What you already have stays yours.'
                    : `Back ${momentInFull(away.to)}. Until you go, mail comes to you as usual.`}
              </Paragraph>
            </Block>
          </Flex>
          <Buttons mb="0">
            {away && <EndButton isNow={away.isNow} />}
            <Button id={SET} onClick={() => setSetting(true)}>
              {away ? 'Change' : 'Set time away'}
            </Button>
          </Buttons>
        </Flex>
      )}
    </Box>
  );
}
