/**
 * How long a saved file's address outlives the click that saves it. Some
 * browsers read the file only once the click has returned, and a busy
 * machine can be slow to start, so the address is kept a minute rather than
 * a task. Keeping a file the app made a minute longer costs only its memory.
 */
const KEEP_MS = 60_000;

/**
 * Hands the visitor `data` as a file named `name`, of the media type `type`,
 * as a download link would: `saveFile('orders.csv', csv, 'text/csv')`. The
 * link joins the page for the click, since some browsers download only from
 * a link in the page.
 */
export function saveFile(name: string, data: string | Blob, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
}
