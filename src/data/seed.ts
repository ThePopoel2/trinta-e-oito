import { ClubSeason, OpponentTeam, Position, SeedPlayer } from "@/engine";
import { createRng } from "@/engine";

const FIRST = ["Karl", "Tomas", "Ivo", "Andrei", "Luca", "Mats", "Joon", "Sora", "Diego", "Niko", "Ren", "Bo", "Emil", "Yuri"];
const LAST = ["Vogt", "Brandt", "Kovac", "Sato", "Moretti", "Aalto", "Park", "Costa", "Holm", "Renner", "Eto", "Vala", "Frei", "Doran"];
const NATS = ["AZ", "BU", "CV", "DW", "EX", "FY"];

function makePlayers(seed: string, era: number, quality: number): SeedPlayer[] {
  const rng = createRng(seed);
  const plan: [Position, number][] = [["GK", 2], ["DEF", 7], ["MID", 6], ["FWD", 5]];
  const players: SeedPlayer[] = [];
  let n = 0;
  for (const [pos, count] of plan) {
    for (let i = 0; i < count; i++) {
      const swing = (rng() - 0.5) * 24;
      const core = Math.max(20, Math.min(98, quality + swing));
      const isAtt = pos === "FWD" || pos === "MID";
      const att = Math.round(Math.max(5, Math.min(99, isAtt ? core + 8 : core - 12)));
      const def = Math.round(Math.max(5, Math.min(99, !isAtt ? core + 8 : core - 12)));
      const ovr = Math.round(Math.max(40, Math.min(99, core)));
      players.push({
        id: `${seed}-${pos}-${i}`,
        name: `${FIRST[(n * 3 + i) % FIRST.length]} ${LAST[(n * 5 + i) % LAST.length]}`,
        position: pos,
        nationality: NATS[(n + i) % NATS.length],
        rating: { ovr, att, def },
      });
      n++;
    }
  }
  return players;
}

const CLUB_DEFS: [string, string, number, number, number][] = [
  // clubName, season, era, finalPosition, quality
  ["Rotstern Berlin", "1994", 1990, 1, 86],
  ["Hafen United", "1996", 1990, 3, 78],
  ["Valle Verde", "1998", 1990, 2, 82],
  ["Nordlys IF", "1999", 1990, 6, 72],
  ["Olympia Sud", "2002", 2000, 1, 88],
  ["Citta Nuova", "2004", 2000, 2, 84],
  ["Costa Azul", "2006", 2000, 4, 79],
  ["Kawa Sankt", "2008", 2000, 5, 76],
  ["Meridian FC", "2011", 2010, 1, 90],
  ["Albion Park", "2013", 2010, 3, 83],
  ["Real Pampas", "2016", 2010, 2, 85],
  ["Sol Levante", "2019", 2010, 7, 71],
  ["Atletico Polar", "2021", 2020, 1, 89],
  ["Union Sava", "2023", 2020, 4, 80],
];

export const CLUB_SEASONS: ClubSeason[] = CLUB_DEFS.map(
  ([clubName, seasonLabel, era, finalPosition, quality]) => {
    const id = `${clubName.toLowerCase().replace(/\s+/g, "-")}-${seasonLabel}`;
    return { id, clubName, seasonLabel, era, finalPosition, players: makePlayers(id, era, quality) };
  }
);

function makeOpponent(name: string, q: number, band: OpponentTeam["difficultyBand"]): OpponentTeam {
  return { id: name.toLowerCase().replace(/\s+/g, "-"), name, strength: { att: q, def: q }, difficultyBand: band };
}

export const OPPONENT_BANK: OpponentTeam[] = [
  makeOpponent("Imperial Stars", 96, "titan"),
  makeOpponent("Gran Dinastia", 94, "titan"),
  makeOpponent("Eisernen Elf", 93, "titan"),
  makeOpponent("Maquina Roja", 92, "titan"),
  makeOpponent("Northgate", 84, "strong"),
  makeOpponent("Vento Forte", 83, "strong"),
  makeOpponent("Sapphire SC", 82, "strong"),
  makeOpponent("Halcones", 81, "strong"),
  makeOpponent("Brod Praga", 80, "strong"),
  makeOpponent("Lumen City", 79, "strong"),
  makeOpponent("Marisma", 68, "mid"),
  makeOpponent("Tregua FC", 66, "mid"),
  makeOpponent("Borealis", 64, "mid"),
  makeOpponent("Verdana", 63, "mid"),
  makeOpponent("Ostmark", 62, "mid"),
  makeOpponent("Pioggia", 61, "mid"),
  makeOpponent("Caldera", 60, "mid"),
  makeOpponent("Sereno", 58, "mid"),
  makeOpponent("Niebla", 48, "weak"),
  makeOpponent("Ribera", 46, "weak"),
  makeOpponent("Pradera", 44, "weak"),
  makeOpponent("Fjord Town", 43, "weak"),
  makeOpponent("Llanura", 42, "weak"),
  makeOpponent("Otono", 40, "weak"),
  makeOpponent("Penumbra", 38, "weak"),
  makeOpponent("Bruma", 36, "weak"),
];
