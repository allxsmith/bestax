import { SpaStones } from '../scenes/spa-stones';

/**
 * The spa at night beside the sign-in pages. Their words sit over the pool,
 * so the foot of the picture fades to dark behind them.
 */
export function SignInArt() {
  return (
    <>
      <SpaStones palette="night" fit="cover" />
      <span className="salon-night" />
    </>
  );
}
