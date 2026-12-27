/** What someone has typed on the last step of a booking. */
export interface Details {
  name: string;
  phone: string;
  email: string;
  note: string;
  reminder: boolean;
  card: boolean;
}

let kept: { by: string; details: Details } | undefined;

/**
 * The details typed so far, kept in memory while the visitor goes back for
 * another time. `by` is the email of the account signed in, or '' for a
 * guest, so nobody is shown what another person typed.
 */
export const keptDetails = (by: string) =>
  kept?.by === by ? kept.details : undefined;
export const keepDetails = (by: string, details: Details) => {
  kept = { by, details };
};
export const dropDetails = () => {
  kept = undefined;
};
