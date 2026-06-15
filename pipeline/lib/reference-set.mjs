/**
 * Curated reference checkpoints for rating validation.
 * Each entry: { name, season, club, pos, lo, hi }
 * lo/hi are wide sanity bands (~6-10 points), not exact predictions.
 * season format: "2003-04" for big-5 European, "2008" for J1 League.
 * name must match squad data common name.
 */

export const REFERENCE = [
  // ── ALL-TIME PEAKS (93–97) ──────────────────────────────────────────────

  // Required anchors
  { name: "Thierry Henry",    season: "2003-04", club: "Arsenal",     pos: "FWD", lo: 90, hi: 96 },
  { name: "Lionel Messi",     season: "2011-12", club: "Barcelona",   pos: "FWD", lo: 95, hi: 97 },
  { name: "Mohamed Salah",    season: "2014-15", club: "Chelsea",     pos: "FWD", lo: 74, hi: 82 },
  { name: "Fabio Cannavaro",  season: "2005-06", club: "Juventus",    pos: "DEF", lo: 87, hi: 93 },
  { name: "Gianluigi Buffon", season: "2005-06", club: "Juventus",    pos: "GK",  lo: 88, hi: 94 },
  { name: "Paolo Maldini",    season: "2002-03", club: "AC Milan",    pos: "DEF", lo: 88, hi: 93 },
  { name: "Xavi",             season: "2010-11", club: "Barcelona",   pos: "MID", lo: 90, hi: 95 },
  { name: "Patrick Vieira",   season: "2003-04", club: "Arsenal",     pos: "MID", lo: 84, hi: 90 },

  // Additional all-time peaks
  { name: "Zinedine Zidane",  season: "2005-06", club: "Real Madrid", pos: "MID", lo: 92, hi: 97 },
  { name: "Ronaldinho",       season: "2005-06", club: "Barcelona",   pos: "FWD", lo: 92, hi: 97 },
  { name: "Ronaldo",          season: "1996-97", club: "Barcelona",   pos: "FWD", lo: 92, hi: 97 },
  { name: "Oliver Kahn",      season: "2000-01", club: "Bayern Munich", pos: "GK", lo: 89, hi: 95 },
  { name: "Zinedine Zidane",  season: "1997-98", club: "Juventus",   pos: "MID", lo: 92, hi: 97 },
  { name: "Hristo Stoichkov", season: "1993-94", club: "Barcelona",  pos: "FWD", lo: 89, hi: 95 },
  { name: "Andrés Iniesta",   season: "2010-11", club: "Barcelona",  pos: "MID", lo: 90, hi: 96 },

  // ── STARS (85–92) ───────────────────────────────────────────────────────

  // Defensive mids / ball-playing defenders (stress-test of stats-gap)
  { name: "Claude Makelélé",  season: "2003-04", club: "Chelsea",    pos: "MID", lo: 85, hi: 92 },
  { name: "Claude Makelélé",  season: "2004-05", club: "Chelsea",    pos: "MID", lo: 85, hi: 92 },
  { name: "Gennaro Gattuso",  season: "2005-06", club: "AC Milan",   pos: "MID", lo: 82, hi: 89 },
  { name: "Sergio Busquets",  season: "2010-11", club: "Barcelona",  pos: "MID", lo: 83, hi: 90 },
  { name: "Patrick Vieira",   season: "1999-2000", club: "Arsenal",  pos: "MID", lo: 87, hi: 93 },
  { name: "Alessandro Nesta", season: "2002-03", club: "AC Milan",   pos: "DEF", lo: 87, hi: 93 },
  { name: "Roberto Carlos",   season: "2005-06", club: "Real Madrid", pos: "DEF", lo: 87, hi: 93 },
  { name: "Gianluca Zambrotta", season: "2002-03", club: "Juventus", pos: "DEF", lo: 78, hi: 86 },

  // Other stars
  { name: "Cristiano Ronaldo", season: "2007-08", club: "Manchester United", pos: "FWD", lo: 92, hi: 97 },
  { name: "Alan Shearer",     season: "1996-97", club: "Newcastle United", pos: "FWD", lo: 88, hi: 94 },
  { name: "Eric Cantona",     season: "1995-96", club: "Manchester United", pos: "FWD", lo: 88, hi: 94 },
  { name: "Dennis Bergkamp",  season: "2001-02", club: "Arsenal",    pos: "FWD", lo: 87, hi: 93 },
  { name: "Francesco Totti",  season: "2000-01", club: "AS Roma",    pos: "FWD", lo: 88, hi: 94 },
  { name: "Christian Vieri",  season: "1999-2000", club: "Inter Milan", pos: "FWD", lo: 86, hi: 93 },
  { name: "Alessandro Del Piero", season: "2002-03", club: "Juventus", pos: "FWD", lo: 88, hi: 94 },
  { name: "Wayne Rooney",     season: "2010-11", club: "Manchester United", pos: "FWD", lo: 88, hi: 94 },
  { name: "Fernando Torres",  season: "2007-08", club: "Liverpool",  pos: "FWD", lo: 86, hi: 93 },
  { name: "Arjen Robben",     season: "2012-13", club: "Bayern Munich", pos: "FWD", lo: 88, hi: 94 },
  { name: "Bastian Schweinsteiger", season: "2012-13", club: "Bayern Munich", pos: "MID", lo: 86, hi: 92 },
  { name: "Philipp Lahm",     season: "2012-13", club: "Bayern Munich", pos: "DEF", lo: 86, hi: 92 },
  { name: "Steven Gerrard",   season: "2004-05", club: "Liverpool",  pos: "MID", lo: 88, hi: 94 },
  { name: "Frank Lampard",    season: "2004-05", club: "Chelsea",    pos: "MID", lo: 87, hi: 93 },
  { name: "Andrea Pirlo",     season: "2005-06", club: "AC Milan",   pos: "MID", lo: 88, hi: 94 },
  { name: "Andrea Pirlo",     season: "2011-12", club: "Juventus",   pos: "MID", lo: 88, hi: 94 },
  { name: "Manuel Neuer",     season: "2012-13", club: "Bayern Munich", pos: "GK", lo: 90, hi: 96 },
  { name: "Iker Casillas",    season: "2005-06", club: "Real Madrid", pos: "GK", lo: 88, hi: 94 },
  { name: "Michael Ballack",  season: "2001-02", club: "Bayern Munich", pos: "MID", lo: 87, hi: 93 },
  { name: "Carles Puyol",     season: "2005-06", club: "Barcelona",  pos: "DEF", lo: 86, hi: 92 },
  { name: "Daniel Alves",     season: "2010-11", club: "Barcelona",  pos: "DEF", lo: 83, hi: 90 },
  { name: "Didier Drogba",    season: "2009-10", club: "Chelsea",    pos: "FWD", lo: 87, hi: 93 },
  { name: "Kevin De Bruyne",  season: "2019-20", club: "Manchester City", pos: "MID", lo: 90, hi: 96 },
  { name: "Robert Lewandowski", season: "2019-20", club: "Bayern Munich", pos: "FWD", lo: 90, hi: 96 },
  { name: "Erling Haaland",   season: "2022-23", club: "Manchester City", pos: "FWD", lo: 90, hi: 96 },
  { name: "Karim Benzema",    season: "2021-22", club: "Real Madrid", pos: "FWD", lo: 88, hi: 94 },
  { name: "Neymar",           season: "2014-15", club: "Barcelona",  pos: "FWD", lo: 90, hi: 96 },
  { name: "Zlatan Ibrahimović", season: "2012-13", club: "Paris Saint-Germain", pos: "FWD", lo: 89, hi: 95 },
  { name: "Marquinhos",       season: "2023-24", club: "Paris Saint-Germain", pos: "DEF", lo: 84, hi: 91 },

  // ── SOLID STARTERS (72–82) ──────────────────────────────────────────────

  { name: "David Ginola",     season: "1995-96", club: "Newcastle United", pos: "FWD", lo: 81, hi: 88 },
  { name: "Paul Scholes",     season: "2007-08", club: "Manchester United", pos: "MID", lo: 85, hi: 91 },
  { name: "Robin van Persie", season: "2011-12", club: "Arsenal",    pos: "FWD", lo: 86, hi: 92 },
  { name: "Dennis Bergkamp",  season: "2003-04", club: "Arsenal",    pos: "FWD", lo: 84, hi: 90 },
  { name: "Robert Pires",     season: "2003-04", club: "Arsenal",    pos: "MID", lo: 82, hi: 89 },
  { name: "Freddie Ljungberg", season: "2003-04", club: "Arsenal",   pos: "MID", lo: 78, hi: 86 },
  { name: "Michael Owen",     season: "1997-98", club: "Liverpool",  pos: "FWD", lo: 79, hi: 87 },
  { name: "Hugo Lloris",      season: "2012-13", club: "Tottenham Hotspur", pos: "GK", lo: 84, hi: 91 },
  { name: "Hugo Lloris",      season: "2009-10", club: "Olympique Lyonnais", pos: "GK", lo: 80, hi: 87 },
  { name: "Thibaut Courtois", season: "2013-14", club: "Chelsea",    pos: "GK", lo: 73, hi: 81 },
  { name: "Mark Schwarzer",   season: "2003-04", club: "Middlesbrough", pos: "GK", lo: 78, hi: 85 },
  { name: "Paul Robinson",    season: "2004-05", club: "Tottenham Hotspur", pos: "GK", lo: 78, hi: 85 },
  { name: "Steve Mandanda",   season: "2008-09", club: "Olympique de Marseille", pos: "GK", lo: 76, hi: 84 },
  { name: "Laurent Blanc",    season: "2000-01", club: "Manchester United", pos: "DEF", lo: 71, hi: 79 },
  { name: "Gareth Bale",      season: "2012-13", club: "Tottenham Hotspur", pos: "FWD", lo: 83, hi: 90 },

  // ── J1 LEAGUE ANCHORS ───────────────────────────────────────────────────

  { name: "Yasuhito Endo",    season: "2008",    club: "Gamba Osaka", pos: "MID", lo: 78, hi: 86 },
  { name: "Hisato Sato",      season: "2006",    club: "Sanfrecce Hiroshima", pos: "FWD", lo: 77, hi: 85 },
  { name: "Mitsuo Ogasawara", season: "2008",    club: "Kashima Antlers", pos: "MID", lo: 73, hi: 81 },
  { name: "Yuji Nakazawa",    season: "2007",    club: "Yokohama F. Marinos", pos: "DEF", lo: 73, hi: 81 },
  { name: "Tsuneyasu Miyamoto", season: "2001",  club: "Gamba Osaka", pos: "DEF", lo: 73, hi: 81 },

  // ── JOURNEYMEN / LOW TIER (58–70) ───────────────────────────────────────

  { name: "Chris Bart-Williams", season: "1994-95", club: "Nottingham Forest", pos: "DEF", lo: 61, hi: 69 },
  { name: "Alan Smith",       season: "2004-05", club: "Manchester United", pos: "FWD", lo: 73, hi: 80 },
  { name: "Nigel Martyn",     season: "2003-04", club: "Everton",     pos: "GK", lo: 63, hi: 71 },
  { name: "Yuzo Kobayashi",   season: "2008",    club: "Kashiwa Reysol", pos: "DEF", lo: 66, hi: 74 },
];
