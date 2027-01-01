import AppDownload from '../../templates/_blocks/app-download/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
const say = (h: HTMLElement, at: string) => { const f = h.querySelector('form')!, b = f.closest('.box')!; console.log('MISFIT MOVED ' + at + ' box ' + b.getBoundingClientRect().height + ' form ' + f.getBoundingClientRect().top + ' ' + f.previousElementSibling!.getBoundingClientRect().bottom + ' ' + f.outerHTML.slice(0, 420)); };
export default kit({
  name: 'PatternsTry', group: 'Patterns', page: 'Marketing sections', sets: [],
  screens: [screen('Try', () => <AppDownload />, { act: h => { say(h, 'before'); setTimeout(() => say(h, 't0'), 0); requestAnimationFrame(() => say(h, 'raf')); for (const t of [20, 60, 150]) setTimeout(() => say(h, 't' + t), t); } })],
});
