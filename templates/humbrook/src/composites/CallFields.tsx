// The fields that planning a call and asking which day suits have in common.
import { useMemo, type MouseEvent } from 'react';
import {
  Combobox,
  Flex,
  Select,
  Span,
  type FieldBinding,
} from '@allxsmith/bestax-bulma';
import { useTeam } from '../blocks/scripted-team';
import { directWith } from '../data/direct';
import { TEAMMATES } from '../data/script';
import { Face } from './Face';
import { useAbout } from './useConversations';
import { useChannels } from './useTeamData';

/** The longest a call's reason runs. */
export const TITLE_MAX = 60;

/**
 * For a day or a time that's picked and not typed. One that opens with the
 * focus takes it from whoever tabs by, so a press opens it in its place.
 */
export const opensOnPress = {
  openOnFocus: false,
  onClick: ({ currentTarget }: MouseEvent<HTMLInputElement>) => {
    const button = currentTarget.parentElement?.querySelector('button');
    if (button?.ariaExpanded === 'false') button.click();
  },
};

/** The channels a call can be read in. */
export function useCallChannels() {
  const { me } = useTeam();
  const channels = useChannels();
  return channels.filter(
    ({ id, members }) => !directWith(id) && members.includes(me)
  );
}

/** Whoever's asked along. */
export function WhoField({
  bind,
}: {
  bind: FieldBinding<string[] | null | undefined>;
}) {
  const about = useAbout();
  const data = useMemo(
    () => TEAMMATES.map(({ id, name }) => ({ value: id, label: name })),
    []
  );
  return (
    <Combobox
      multiple
      label="Who"
      bind={bind}
      data={data}
      placeholder="Add someone"
      empty="Nobody at Marrowby by that name."
      itemTemplate={({ value, label }) => (
        <Flex alignItems="center" gap="2">
          <Face id={value} size={26} />
          <span>
            {label}{' '}
            <Span className="is-quiet" textSize="7">
              {about(value)}
            </Span>
          </span>
        </Flex>
      )}
    />
  );
}

export function ChannelField({
  bind,
  message,
}: {
  bind: FieldBinding<string>;
  message?: string;
}) {
  const channels = useCallChannels();
  return (
    <Select label="Channel" bind={bind} isFullwidth message={message}>
      {channels.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </Select>
  );
}
