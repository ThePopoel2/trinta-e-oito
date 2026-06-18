/** Lightweight UI localization for the shell + landing surfaces. English is the
 * default and the server-rendered (SEO) language; other locales swap in on the
 * client when chosen. Proper nouns (players, clubs) are never translated. */

export const LOCALES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

type Dict = Record<string, string>;

const STRINGS: Record<string, Dict> = {
  "nav.daily": { en: "Daily", de: "Täglich", es: "Diario", fr: "Quotidien", pt: "Diário" },
  "nav.play": { en: "Play", de: "Spielen", es: "Jugar", fr: "Jouer", pt: "Jogar" },
  "nav.puzzle": { en: "Puzzle", de: "Rätsel", es: "Reto", fr: "Énigme", pt: "Desafio" },
  "nav.grid": { en: "Grid", de: "Raster", es: "Cuadrícula", fr: "Grille", pt: "Grade" },
  "nav.friends": { en: "Friends", de: "Freunde", es: "Amigos", fr: "Amis", pt: "Amigos" },
  "nav.records": { en: "Records", de: "Archiv", es: "Archivo", fr: "Archives", pt: "Arquivo" },
  "nav.club": { en: "Your Club", de: "Dein Verein", es: "Tu club", fr: "Ton club", pt: "Teu clube" },
  "nav.stats": { en: "Stats", de: "Statistik", es: "Estadísticas", fr: "Stats", pt: "Estatísticas" },
  "nav.support": { en: "Support", de: "Unterstützen", es: "Apoyar", fr: "Soutenir", pt: "Apoiar" },

  "home.chip": {
    en: "Draft · Manage · Go unbeaten",
    de: "Draften · Managen · Ungeschlagen bleiben",
    es: "Reclutar · Dirigir · Invicto",
    fr: "Recruter · Gérer · Rester invaincu",
    pt: "Recrutar · Dirigir · Invicto",
  },
  "home.tagline": {
    en: "Build an XI from thirty-five years of football history, then manage it through a full 38-game season against the legends. One draw and perfection is gone for good.",
    de: "Stelle eine Elf aus 35 Jahren Fußballgeschichte zusammen und führe sie durch eine ganze Saison über 38 Spiele gegen die Legenden. Ein Unentschieden, und die Perfektion ist für immer dahin.",
    es: "Forma un once con treinta y cinco años de historia del fútbol y dirígelo durante una temporada completa de 38 partidos contra las leyendas. Un empate y la perfección se esfuma para siempre.",
    fr: "Composez un onze à partir de trente-cinq ans d'histoire du football, puis menez-le sur une saison entière de 38 matchs face aux légendes. Un seul nul et la perfection s'envole pour de bon.",
    pt: "Monte um onze com trinta e cinco anos de história do futebol e comande-o por uma temporada inteira de 38 jogos contra as lendas. Um empate e a perfeição se vai para sempre.",
  },
  "home.ligaDoDia": { en: "Liga do Dia", de: "Liga do Dia", es: "Liga do Dia", fr: "Liga do Dia", pt: "Liga do Dia" },
  "home.oneAttempt": {
    en: "one attempt · today",
    de: "ein Versuch · heute",
    es: "un intento · hoy",
    fr: "un essai · aujourd'hui",
    pt: "uma tentativa · hoje",
  },
  "home.yourXi": { en: "Your XI", de: "Deine Elf", es: "Tu once", fr: "Votre onze", pt: "Seu onze" },
  "home.vsHistory": {
    en: "Everyone gets the same dice today. Top the global table.",
    de: "Heute bekommen alle dieselben Würfel. Erobere die globale Tabelle.",
    es: "Hoy todos reciben los mismos dados. Lidera la tabla mundial.",
    fr: "Aujourd'hui tout le monde a les mêmes dés. Dominez le classement mondial.",
    pt: "Hoje todos recebem os mesmos dados. Lidere a tabela mundial.",
  },
  "home.kickoff": { en: "Kick off →", de: "Anstoß →", es: "Saque inicial →", fr: "Coup d'envoi →", pt: "Pontapé inicial →" },
  "home.allModes": {
    en: "All game modes →",
    de: "Alle Spielmodi →",
    es: "Todos los modos de juego →",
    fr: "Tous les modes de jeu →",
    pt: "Todos os modos de jogo →",
  },
  "home.trust": {
    en: "Free · no signup · plays in your browser",
    de: "Kostenlos · keine Anmeldung · läuft im Browser",
    es: "Gratis · sin registro · se juega en el navegador",
    fr: "Gratuit · sans inscription · se joue dans le navigateur",
    pt: "Grátis · sem cadastro · joga no navegador",
  },

  "support.title": {
    en: "Keep 38-0 online",
    de: "Halte 38-0 online",
    es: "Mantén 38-0 en línea",
    fr: "Gardez 38-0 en ligne",
    pt: "Mantenha o 38-0 online",
  },
  "support.body": {
    en: "This is one person, no ads, no investors. Hosting and the database cost real money every month. If the game gave you a good ten minutes, a coffee keeps the floodlights on.",
    de: "Das hier ist eine Person, keine Werbung, keine Investoren. Hosting und Datenbank kosten jeden Monat echtes Geld. Wenn dir das Spiel zehn gute Minuten geschenkt hat, hält ein Kaffee das Flutlicht an.",
    es: "Esto es una persona, sin anuncios, sin inversores. El alojamiento y la base de datos cuestan dinero real cada mes. Si el juego te dio diez buenos minutos, un café mantiene los focos encendidos.",
    fr: "C'est une seule personne, sans pub, sans investisseurs. L'hébergement et la base de données coûtent de l'argent chaque mois. Si le jeu vous a offert dix bonnes minutes, un café garde les projecteurs allumés.",
    pt: "Isto é uma pessoa, sem anúncios, sem investidores. A hospedagem e o banco de dados custam dinheiro de verdade todo mês. Se o jogo te deu dez bons minutos, um café mantém os refletores acesos.",
  },
  "support.cta": {
    en: "☕ Buy me a coffee",
    de: "☕ Spendier mir einen Kaffee",
    es: "☕ Invítame a un café",
    fr: "☕ Offrez-moi un café",
    pt: "☕ Me paga um café",
  },

  "footer.disclaimer": {
    en: "Names and facts only. No photos, crests, or kits. Not affiliated with any club, league, or person. Ratings are original, computed from public record.",
    de: "Nur Namen und Fakten. Keine Fotos, Wappen oder Trikots. Nicht mit Vereinen, Ligen oder Personen verbunden. Bewertungen sind eigenständig, aus öffentlichen Quellen berechnet.",
    es: "Solo nombres y datos. Sin fotos, escudos ni camisetas. Sin afiliación con clubes, ligas o personas. Las valoraciones son propias, calculadas a partir de fuentes públicas.",
    fr: "Noms et faits uniquement. Pas de photos, blasons ou maillots. Sans affiliation avec un club, une ligue ou une personne. Les notes sont originales, calculées à partir de sources publiques.",
    pt: "Apenas nomes e fatos. Sem fotos, escudos ou camisas. Sem vínculo com clubes, ligas ou pessoas. As avaliações são próprias, calculadas a partir de fontes públicas.",
  },
  "footer.about": {
    en: "About & privacy",
    de: "Über & Datenschutz",
    es: "Acerca de y privacidad",
    fr: "À propos et confidentialité",
    pt: "Sobre e privacidade",
  },
};

export function translate(key: string, locale: Locale): string | null {
  const row = STRINGS[key];
  if (!row) return null;
  return row[locale] ?? row.en ?? null;
}
