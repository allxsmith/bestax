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
  town: string;
  postcode: string;
  work: 'employed' | 'self-employed' | 'retired' | 'student';
  income: number;
  /** What the mock decided, once it was asked. */
  application: Application | null;
  agreed: boolean;
  paperless: boolean;
  signature: string;
  design: CardDesign;
  holder: string;
}

export const APPLICANT: Answers = {
  firstName: 'Imani',
  lastName: 'Castellanos',
  email: 'imani.castellanos@example.com',
  street: '48 Juniper Terrace, Apt 3',
  town: 'Ashcombe Ford',
  postcode: '40417',
  work: 'employed',
  income: 68000,
  application: null,
  agreed: false,
  paperless: true,
  signature: '',
  design: 'night',
  holder: 'IMANI CASTELLANOS',
};

/** Kept in this tab only, and cleared by finishing or by Reset the data. */
export const APPLICATION_DRAFT: Draft = {
  storage: 'session',
  key: 'thistlebrook-application',
};
