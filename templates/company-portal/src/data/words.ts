/** Text as a search sees it: small letters, and no apostrophes of either kind. */
export const squash = (text: string) =>
  text.toLowerCase().replaceAll(/['’]/g, '');
