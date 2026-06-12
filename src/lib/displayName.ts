/** Some Wikidata labels arrive fully lowercase ("paulo foutro"). Title-case
 * only those; mixed-case names (van der Sar, McTominay) pass through untouched. */
export function displayName(name: string): string {
  if (name !== name.toLowerCase()) return name;
  return name.replace(/\p{L}[\p{L}'’-]*/gu, (w) => w.charAt(0).toUpperCase() + w.slice(1));
}
