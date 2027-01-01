import { Reveal, Box, Button, Card, Column, Columns, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const hold = (h: HTMLElement, on: (i: number) => boolean) => [...h.querySelectorAll<HTMLElement>('[class*=reveal-]')].forEach((e, i) => { e.style.transition = 'none'; e.classList.toggle('is-revealed', on(i)); });
const MOVE: Record<string, string> = { 'fade-up': 'translate(0, 24px)', 'fade-down': 'translate(0, -24px)', 'slide-left': 'translate(64px, 0)', 'slide-right': 'translate(-64px, 0)' };
const kinds = ['fade-up', 'fade', 'fade-down', 'slide-left', 'slide-right', 'zoom', 'flip'] as const;
const card = <Box m="0"><Title as="h3" size="5">Open every day</Title><Paragraph>From nine to six, and until eight on Thursdays.</Paragraph></Box>;
// before: the content waits at its offset, at a low opacity here so a designer can see where it starts
const before = (e: HTMLElement, kind: string) => { const inner = e.firstElementChild as HTMLElement; e.style.transition = 'none'; e.style.opacity = '.3'; e.style.transform = 'none'; const t = MOVE[kind]?.match(/-?\d+/g)?.map(Number); if (t) Object.assign(inner.style, { position: 'relative', left: t[0] + 'px', top: t[1] + 'px' }); };
export default kit({
  name: 'Reveal', group: 'Components',
  sets: [
    { name: 'Components/Reveal', of: Reveal, width: 320, gap: 72, description: 'Animates its content in when it scrolls into view. Use revealed true in a design. Before shows where the movement starts.',
      axes: { animation: kinds, revealed: ['true', 'false'] }, cols: 'revealed',
      render: v => <Reveal animation={v.animation as 'fade'}>{card}</Reveal>,
      act: (h, v: V) => { const e = h.querySelector<HTMLElement>('.reveal')!; hold(h, () => true); if (v.revealed === 'false') before(e, v.animation); },
      toVariant: (p, el) => ({ animation: p.animation ?? 'fade-up', revealed: String(el.classList.contains('is-revealed')) }), slots: { children: el => el } },
  ],
  examples: [],
  docs: { summary: '', anatomy: [], usage: [], dos: [], donts: [], states: [], a11y: [], props: [] },
} as any);
