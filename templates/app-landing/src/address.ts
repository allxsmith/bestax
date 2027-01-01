/**
 * The download page's whole address, for the QR code: wherever the site is
 * served from, a phone that scans it opens the same page.
 */
export const downloadAddress = () =>
  new URL(`${import.meta.env.BASE_URL}download`, window.location.href).href;
