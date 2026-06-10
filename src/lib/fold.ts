/** Diacritic-insensitive matching: "Muller" finds "Müller", "Kaka" finds "Kaká". */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ø/g, "o")
    .replace(/Ø/g, "O")
    .replace(/ı/g, "i")
    .replace(/ß/g, "ss")
    .toLowerCase();
}
