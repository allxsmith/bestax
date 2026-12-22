// The card application's answers, and where a half-filled one waits. It
// starts filled in with an invented applicant, so nothing about the visitor
// is asked for, and no field takes a number that opens a real account.
import type { Draft } from '../blocks/step-form';
import type { CardDesign } from '../scenes/card-art';
import type { Application } from '../api';

export interface Answers {
  firstName: string;
  lastName: string;
  email: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  work: 'employed' | 'self-employed' | 'retired' | 'student';
  income: number;
  /** What the mock decided, once it was asked. */
  application: Application | null;
  agreed: boolean;
  paperless: boolean;
  signature: string;
  design: CardDesign;
  /** The name on the card, or null while it's the applicant's own. */
  holder: string | null;
}

export const APPLICANT: Answers = {
  firstName: 'Imani',
  lastName: 'Castellanos',
  email: 'imani.castellanos@example.com',
  street: '48 Juniper Terrace, Apt 3',
  city: 'Ashcombe Ford',
  state: 'KY',
  // No ZIP code starts 000.
  zip: '00017',
  work: 'employed',
  income: 68000,
  application: null,
  agreed: false,
  paperless: true,
  signature: '',
  design: 'night',
  holder: null,
};

/** The letters a card has room for. */
export const NAME_LENGTH = 21;

/** The name to print: the one typed, or the applicant's until one is. */
export const holderOf = ({
  holder,
  firstName,
  lastName,
}: Pick<Answers, 'holder' | 'firstName' | 'lastName'>) =>
  holder ?? `${firstName} ${lastName}`.toUpperCase().slice(0, NAME_LENGTH);

/** Kept in this tab only, and cleared by finishing or by Reset the data. */
export const APPLICATION_DRAFT: Draft = {
  storage: 'session',
  key: 'thistlebrook-application',
};
