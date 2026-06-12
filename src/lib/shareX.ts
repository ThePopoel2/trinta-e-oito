/** One-click share to X: a prefilled compose window, no API or login needed.
 * Mobile hands off to the native app. */
export function openXShare(text: string): void {
  const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&hashtags=38nil`;
  window.open(url, "_blank", "noopener,noreferrer,width=550,height=620");
}
