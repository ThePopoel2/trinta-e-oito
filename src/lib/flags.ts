/** Country name (as it appears in the player data) -> ISO 3166-1 alpha-2.
 * Covers every nationality string present in clubs.json; unknown -> no flag.
 * Defunct states (Yugoslavia, …) have no Unicode flag and are left out. */
const ISO: Record<string, string> = {
  Albania: "AL", Algeria: "DZ", Angola: "AO", Argentina: "AR", Armenia: "AM",
  Australia: "AU", Austria: "AT", Azerbaijan: "AZ", Belarus: "BY", Belgium: "BE",
  Benin: "BJ", Bolivia: "BO", "Bosnia and Herzegovina": "BA", Brazil: "BR",
  Bulgaria: "BG", "Burkina Faso": "BF", Burundi: "BI", Cameroon: "CM",
  Canada: "CA", "Cape Verde": "CV", Chile: "CL", China: "CN", Colombia: "CO",
  Comoros: "KM", Congo: "CG", "Costa Rica": "CR", Croatia: "HR", Cuba: "CU",
  Curaçao: "CW", Cyprus: "CY", "Czech Republic": "CZ", Czechia: "CZ",
  "Democratic Republic of the Congo": "CD", Denmark: "DK", Ecuador: "EC",
  Egypt: "EG", England: "GB", "Equatorial Guinea": "GQ", Estonia: "EE",
  Finland: "FI", France: "FR", Gabon: "GA", Georgia: "GE", Germany: "DE",
  Ghana: "GH", Greece: "GR", Grenada: "GD", Guadeloupe: "GP", Guatemala: "GT",
  Guinea: "GN", "Guinea-Bissau": "GW", Haiti: "HT", Honduras: "HN",
  Hungary: "HU", Iceland: "IS", Iran: "IR", Iraq: "IQ", Ireland: "IE",
  Israel: "IL", Italy: "IT", "Ivory Coast": "CI", Jamaica: "JM", Japan: "JP",
  Kenya: "KE", Kosovo: "XK", Latvia: "LV", Liberia: "LR", Libya: "LY",
  Lithuania: "LT", Luxembourg: "LU", Madagascar: "MG", Mali: "ML", Malta: "MT",
  Martinique: "MQ", Mexico: "MX", Moldova: "MD", Montenegro: "ME",
  Morocco: "MA", Mozambique: "MZ", Netherlands: "NL", "New Zealand": "NZ",
  Nigeria: "NG", "North Korea": "KP", "North Macedonia": "MK", Norway: "NO",
  Panama: "PA", Paraguay: "PY", Peru: "PE", Philippines: "PH", Poland: "PL",
  Portugal: "PT", Qatar: "QA", Romania: "RO", Russia: "RU", Rwanda: "RW",
  "Saudi Arabia": "SA", Senegal: "SN", Serbia: "RS", "Sierra Leone": "SL",
  Slovakia: "SK", Slovenia: "SI", "South Africa": "ZA", "South Korea": "KR",
  Spain: "ES", Suriname: "SR", Sweden: "SE", Switzerland: "CH", Syria: "SY",
  Tanzania: "TZ", "The Gambia": "GM", Togo: "TG", "Trinidad and Tobago": "TT",
  Tunisia: "TN", Turkey: "TR", Uganda: "UG", Ukraine: "UA",
  "United Kingdom": "GB", "United States": "US", Uruguay: "UY",
  Uzbekistan: "UZ", Venezuela: "VE", Wales: "GB", Zambia: "ZM", Zimbabwe: "ZW",
};

/** Unicode flag emoji for a nationality string; "" when unknown/defunct. */
export function flagOf(nationality: string | undefined): string {
  if (!nationality) return "";
  const iso = ISO[nationality];
  if (!iso) return "";
  return String.fromCodePoint(...[...iso].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
