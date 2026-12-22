import { BackyardCornhole } from '../scenes/backyard-cornhole';

/** The picture beside the home page's headline and the sign-in pages: a yard lit for a league night. */
export function HeroArt({ fit }: { fit?: 'contain' | 'cover' }) {
  return <BackyardCornhole palette="dusk" fit={fit} />;
}
