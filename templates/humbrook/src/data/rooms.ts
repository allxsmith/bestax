// The rooms of both workshops, as the form for a call offers them.
interface Place {
  value: string;
  label: string;
  children?: Place[];
}

/** Where people can sit down together. Anyone else joins from where they are. */
export const ROOMS: Place[] = [
  {
    value: 'corrow',
    label: 'Corrow',
    children: [
      { value: 'long-table', label: 'Long table' },
      { value: 'studio', label: 'Studio' },
      { value: 'paint-room', label: 'Paint room' },
    ],
  },
  {
    value: 'saltern-bay',
    label: 'Saltern Bay',
    children: [
      { value: 'meeting-room', label: 'Meeting room' },
      { value: 'shed', label: 'Shed' },
    ],
  },
];
export const ABOUT_ROOMS: Record<string, string> = {
  'long-table':
    'The long table seats six. Saltern Bay joins from wherever they are.',
  studio: 'The studio seats three, and it has the good light.',
  'paint-room': 'The paint room has standing room only. Mind the panels.',
  'meeting-room':
    'The meeting room seats eight. Corrow joins from wherever they are.',
  shed: 'The shed seats two, and a bike.',
};

export const roomName = (room: string) => {
  const place = ROOMS.find(({ children }) =>
    children?.some(({ value }) => value === room)
  );
  const found = place?.children?.find(({ value }) => value === room);
  return found ? `${place?.label}, ${found.label}` : '';
};
