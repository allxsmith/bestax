import { formatMoney } from '../blocks/store-kit';
import { FREE_SHIPPING_OVER, RETURN_DAYS } from './store';

export type Topic = 'Shipping' | 'Returns' | 'Sizing' | 'Repairs';

export const TOPICS: { topic: Topic; icon: string; text: string }[] = [
  {
    topic: 'Shipping',
    icon: 'truck-fast',
    text: `Free over ${formatMoney(FREE_SHIPPING_OVER)}. Standard takes 3 to 5 business days.`,
  },
  {
    topic: 'Returns',
    icon: 'rotate-left',
    text: `${String(RETURN_DAYS)} days, with the prepaid label from your box.`,
  },
  {
    topic: 'Sizing',
    icon: 'ruler',
    text: 'Every piece has its own chart, in inches and cm.',
  },
  {
    topic: 'Repairs',
    icon: 'scissors',
    text: 'Free for life. Ask for one and mail it back.',
  },
];

export interface HelpAnswer {
  topic: Topic;
  question: string;
  answer: string;
}

export const ANSWERS: HelpAnswer[] = [
  {
    topic: 'Repairs',
    question: 'How do I book a repair?',
    answer:
      'Sign in, find the order and pick Request a repair. No account? Write to us below with your order number. We email a prepaid label, and most mends are back with you in two weeks.',
  },
  {
    topic: 'Repairs',
    question: 'What will you mend, and what will you not?',
    answer:
      'Seams, buttons, tears, worn cuffs and sneaker soles, all free. We can’t undo a stain or a shrink, though we will always tell you before we give up on something.',
  },
  {
    topic: 'Returns',
    question: 'Can I return a sale piece?',
    answer: `Yes. A sale piece has the same ${String(RETURN_DAYS)} days and the same free label as anything else.`,
  },
  {
    topic: 'Returns',
    question: 'When do I get my money back?',
    answer:
      'Within two business days of your parcel reaching us, to the card you paid with.',
  },
  {
    topic: 'Shipping',
    question: 'Do you ship outside the United States?',
    answer:
      'Not yet. Repairs travel by mail, and we want to be able to promise the way back too.',
  },
  {
    topic: 'Shipping',
    question: 'Can I change the address after I order?',
    answer:
      'Until it is packed, which is usually the next business day. Write to us with the order number and the new address.',
  },
  {
    topic: 'Sizing',
    question: 'I am between two sizes. Which one?',
    answer:
      'Look at how it fits, in the reviews on each piece. If most buyers say it runs large, take the smaller one. An exchange is free either way.',
  },
  {
    topic: 'Sizing',
    question: 'Why does my shirt look different from the picture?',
    answer:
      'We dye the finished garment, not the cloth, so each one takes the color a little differently and fades its own way.',
  },
  {
    topic: 'Repairs',
    question: 'How should I care for linen?',
    answer:
      'Wash it cool, dry it on the line and iron it damp if you must. Linen gets softer every year.',
  },
  {
    topic: 'Repairs',
    question: 'How should I wash undyed wool?',
    answer:
      'By hand in cool water with a wool soap, pressed in a towel and dried flat. Airing it between wears does most of the work.',
  },
];
