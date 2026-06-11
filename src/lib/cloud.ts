import { supabase, supabaseEnabled } from "./supabase";

export { supabaseEnabled };

/** Stable anonymous id for this browser. */
export function deviceId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("t38.device");
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("t38.device", id);
  }
  return id;
}

export interface LeaderRow {
  player_name: string;
  tier: string;
  points: number;
  prestige: number;
  grid: string;
}

/** Submit (upsert) the player's result for a given day. Returns an error message or null. */
export async function submitDaily(
  dateKey: string,
  deviceId: string,
  playerName: string,
  r: { tier: string; points: number; prestige: number; grid: string }
): Promise<string | null> {
  if (!supabase) return "Cloud is not configured.";
  const { error } = await supabase
    .from("daily_results")
    .upsert(
      { date_key: dateKey, device_id: deviceId, player_name: playerName, ...r },
      { onConflict: "date_key,device_id" }
    );
  if (error) {
    console.error("[38-0] leaderboard submit failed:", error);
    return error.message;
  }
  return null;
}

/* ---------------- friends leagues ---------------- */

export interface League {
  id: string;
  name: string;
  code: string;
}

export interface LeagueStanding {
  device_id: string;
  player_name: string;
  days: number;
  prestige: number;
  bestTier: string;
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

function randomCode(): string {
  let c = "";
  for (let i = 0; i < 6; i++) c += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return c;
}

/** Create a league and join it. Returns the league or an error message. */
export async function leagueCreate(name: string, devId: string, playerName: string): Promise<League | string> {
  if (!supabase) return "Cloud is not configured.";
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = randomCode();
    const { data, error } = await supabase
      .from("leagues")
      .insert({ name, code })
      .select("id,name,code")
      .single();
    if (error) {
      if (error.code === "23505") continue; // code collision: roll a new one
      return error.message;
    }
    const joinErr = await addMember(data.id, devId, playerName);
    if (joinErr) return joinErr;
    return data as League;
  }
  return "Could not generate a league code, try again.";
}

/** Insert membership; an existing membership counts as success (no update
 * policy needed, so nobody can rewrite other members' names). */
async function addMember(leagueId: string, devId: string, playerName: string): Promise<string | null> {
  if (!supabase) return "Cloud is not configured.";
  const { error } = await supabase
    .from("league_members")
    .insert({ league_id: leagueId, device_id: devId, player_name: playerName });
  if (error && error.code !== "23505") return error.message;
  return null;
}

/** Join a league by its 6-character code. */
export async function leagueJoin(code: string, devId: string, playerName: string): Promise<League | string> {
  if (!supabase) return "Cloud is not configured.";
  const { data, error } = await supabase
    .from("leagues")
    .select("id,name,code")
    .eq("code", code.toUpperCase().trim())
    .maybeSingle();
  if (error) return error.message;
  if (!data) return "No league with that code.";
  const joinErr = await addMember(data.id, devId, playerName);
  if (joinErr) return joinErr;
  return data as League;
}

/** All leagues this device belongs to. */
export async function fetchMyLeagues(devId: string): Promise<League[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("league_members")
    .select("leagues(id,name,code)")
    .eq("device_id", devId);
  if (error) {
    console.error("[38-0] leagues fetch failed:", error);
    return [];
  }
  return ((data ?? []) as unknown as { leagues: League | null }[])
    .map((r) => r.leagues)
    .filter((l): l is League => Boolean(l));
}

const TIER_RANK: Record<string, number> = { PERFECT: 3, INVINCIBLE: 2, CHAMPION: 1, NONE: 0 };

/** Standings over the last `days` daily challenges: total prestige, days played, best tier. */
export async function fetchLeagueStandings(leagueId: string, sinceKey: string): Promise<LeagueStanding[]> {
  if (!supabase) return [];
  const { data: members, error: mErr } = await supabase
    .from("league_members")
    .select("device_id,player_name")
    .eq("league_id", leagueId);
  if (mErr || !members || members.length === 0) return [];
  const ids = members.map((m) => m.device_id);
  const { data: results, error: rErr } = await supabase
    .from("daily_results")
    .select("device_id,prestige,tier,date_key")
    .in("device_id", ids)
    .gte("date_key", sinceKey);
  if (rErr) return [];
  const agg = new Map<string, LeagueStanding>();
  for (const m of members) {
    agg.set(m.device_id, { device_id: m.device_id, player_name: m.player_name, days: 0, prestige: 0, bestTier: "NONE" });
  }
  for (const r of results ?? []) {
    const row = agg.get(r.device_id);
    if (!row) continue;
    row.days += 1;
    row.prestige += r.prestige ?? 0;
    if ((TIER_RANK[r.tier] ?? 0) > (TIER_RANK[row.bestTier] ?? 0)) row.bestTier = r.tier;
  }
  return [...agg.values()].sort((a, b) => b.prestige - a.prestige);
}

/* ---------------- device transfer ---------------- */

function transferCode(): string {
  let c = "";
  for (let i = 0; i < 8; i++) c += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}

/** Upload a save snapshot under a fresh single-use code (15-minute validity). */
export async function pushTransfer(payload: unknown): Promise<{ code: string } | string> {
  if (!supabase) return "Cloud is not configured.";
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = transferCode();
    const { error } = await supabase.from("sync_codes").insert({ code, payload });
    if (!error) return { code };
    if (error.code !== "23505") return error.message;
  }
  return "Could not generate a code, try again.";
}

/** Download (and burn) a transfer code. Returns the snapshot or an error. */
export async function pullTransfer(code: string): Promise<unknown | string> {
  if (!supabase) return "Cloud is not configured.";
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const withDash = `${clean.slice(0, 4)}-${clean.slice(4)}`;
  const { data, error } = await supabase.from("sync_codes").select("payload").eq("code", withDash).maybeSingle();
  if (error) return error.message;
  if (!data) return "Code not found or expired (codes last 15 minutes).";
  await supabase.from("sync_codes").delete().eq("code", withDash); // single use
  return data.payload;
}

/** Top results for a given day, by prestige. Empty if cloud is disabled. */
export async function fetchDailyLeaderboard(dateKey: string, limit = 50): Promise<LeaderRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("daily_results")
    .select("player_name,tier,points,prestige,grid")
    .eq("date_key", dateKey)
    .order("prestige", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[38-0] leaderboard fetch failed:", error);
    return [];
  }
  return (data ?? []) as LeaderRow[];
}
