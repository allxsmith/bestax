/** The emoji the picker offers: the emoji, its name, and other words that find it. */
export type Emoji = readonly [emoji: string, name: string, words?: string];

export interface EmojiSet {
  name: string;
  emoji: readonly Emoji[];
}

export const EMOJI_SETS: readonly EmojiSet[] = [
  {
    name: 'Used here most',
    emoji: [
      ['👍', 'Thumbs up', 'yes good agree'],
      ['🎉', 'Party popper', 'celebrate hooray'],
      ['🔧', 'Wrench', 'fix tool'],
      ['👀', 'Eyes', 'look see'],
      ['⏰', 'Alarm clock', 'time late'],
      ['🚲', 'Bicycle', 'bike ride'],
      ['☕', 'Hot drink', 'coffee tea break'],
      ['✅', 'Check mark', 'done yes'],
    ],
  },
  {
    name: 'Hands and faces',
    emoji: [
      ['🙂', 'Slight smile', 'happy face'],
      ['😄', 'Grin', 'happy laugh face'],
      ['😅', 'Nervous laugh', 'phew sweat face'],
      ['🤔', 'Thinking', 'hmm face'],
      ['😴', 'Asleep', 'tired face'],
      ['🥳', 'Party face', 'birthday celebrate'],
      ['👏', 'Clapping', 'bravo hands'],
      ['🙌', 'Raised hands', 'hooray'],
      ['🙏', 'Thank you', 'please hands'],
      ['👋', 'Wave', 'hello bye hand'],
      ['🤝', 'Handshake', 'deal agree'],
      ['💪', 'Strong arm', 'muscle'],
      ['👌', 'OK hand', 'fine perfect'],
      ['✌️', 'Two fingers', 'peace victory'],
      ['🫶', 'Heart hands', 'love thanks'],
      ['🤞', 'Fingers crossed', 'luck hope'],
    ],
  },
  {
    name: 'Workshop',
    emoji: [
      ['🛠️', 'Hammer and wrench', 'tools build fix'],
      ['🔩', 'Nut and bolt', 'screw part'],
      ['⚙️', 'Gear', 'settings cog'],
      ['🧰', 'Toolbox', 'tools kit'],
      ['📦', 'Package', 'box parcel'],
      ['🚚', 'Delivery truck', 'van shipping'],
      ['🎨', 'Palette', 'paint color art'],
      ['📐', 'Set square', 'measure angle'],
      ['📎', 'Paperclip', 'attach'],
      ['✏️', 'Pencil', 'write draw'],
      ['🔋', 'Battery', 'power charge'],
      ['💡', 'Light bulb', 'idea'],
      ['🏁', 'Finish flag', 'race done'],
      ['🧤', 'Gloves', 'hands cold'],
      ['🪛', 'Screwdriver', 'tool fix'],
      ['📏', 'Ruler', 'measure length'],
    ],
  },
];

const NAMES = new Map(
  EMOJI_SETS.flatMap(set => set.emoji.map(([emoji, name]) => [emoji, name]))
);

/** An emoji's name, or the emoji itself when the picker doesn't hold it. */
export const emojiName = (emoji: string) => NAMES.get(emoji) ?? emoji;

/** The sets, holding only what the words find. A set left empty goes. */
export function findEmoji(query: string): EmojiSet[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return EMOJI_SETS.map(set => ({
    ...set,
    emoji: set.emoji.filter(([, name, more = '']) => {
      const known = `${name} ${more}`.toLowerCase().split(' ');
      return words.every(word => known.some(k => k.startsWith(word)));
    }),
  })).filter(set => set.emoji.length > 0);
}
