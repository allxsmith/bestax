// Speakers as the team grid's people: one card for the home page's strip
// and the speakers page alike.
import type { Person } from './blocks/team-grid';
import { ToneTag } from './composites/ToneTag';
import { TRACKS, talkById, type Speaker } from './content';

export function speakerPerson(person: Speaker): Person {
  const track = TRACKS[person.track];
  const keynote = person.track === 'keynote';
  return {
    name: person.name,
    to: `/speakers/${person.id}`,
    role: `${person.role}, ${person.company}`,
    avatar: keynote
      ? { color: 'primary' }
      : {
          color: track.tone === 'dark' ? 'primary' : track.tone,
          shade: 'soft',
          textShade: 'on-scheme',
        },
    end: keynote ? (
      <ToneTag tone="warning" icon="star" isRounded>
        Keynote
      </ToneTag>
    ) : undefined,
    detail: talkById(person.talk)?.title,
    footer: (
      <ToneTag tone={track.tone} icon={track.icon}>
        {track.label}
      </ToneTag>
    ),
  };
}
