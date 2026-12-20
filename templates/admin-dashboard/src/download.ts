/**
 * Hands the visitor `csv` as a file named `name`. Some browsers download only
 * from a link in the page, and read the file after the click returns, so the
 * link joins the page for the click and the file's address is let go on the
 * next task.
 */
export function downloadCsv(name: string, csv: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href));
}
