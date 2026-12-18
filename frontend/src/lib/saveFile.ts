/** Long enough for every browser to have started saving the file */
const KEEP_URL = 60_000;

/** Gives a file to the browser to save, as a link with `download` does. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  // Some browsers save only from a link that is on the page.
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), KEEP_URL);
}
