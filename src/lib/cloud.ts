import { supabase, supabaseEnabled } from "./supabase";

export { supabaseEnabled };

export interface LeaderRow {
  player_name: string;
  tier: string;
  points: number;
  prestige: number;
  grid: string;
}

/** Submit (upsert) the player's result for a given day. No-op if cloud is disabled. */
export async function submitDaily(
  dateKey: string,
  deviceId: string,
  playerName: string,
  r: { tier: string; points: number; prestige: number; grid: string }
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from("daily_results")
    .upsert(
      { date_key: dateKey, device_id: deviceId, player_name: playerName, ...r },
      { onConflict: "date_key,device_id" }
    );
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
  if (error) return [];
  return (data ?? []) as LeaderRow[];
}
