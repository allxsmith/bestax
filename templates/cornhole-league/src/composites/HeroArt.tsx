import { GardenParty } from '../scenes/garden-party';

/**
 * The picture beside the home page's headline and the sign-in pages. It is
 * a stand-in, a table under strings of lights at dusk, until the gallery has
 * a cornhole scene: swapping it is this one import and the line below.
 */
export function HeroArt({ fit }: { fit?: 'contain' | 'cover' }) {
  return (
    <GardenParty
      palette="dusk"
      fit={fit}
      label="A long table under strings of lights at dusk, the kind of yard a league night ends in."
    />
  );
}
