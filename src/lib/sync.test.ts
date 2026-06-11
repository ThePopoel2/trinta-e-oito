import { describe, it, expect } from "vitest";
import { mergeSnapshots, Snapshot } from "./sync";

const J = JSON.stringify;

describe("mergeSnapshots", () => {
  it("unions runs by id, newest first, capped", () => {
    const local: Snapshot = { "t38.runs.v1": J([{ id: "a", ts: 2 }, { id: "b", ts: 1 }]) };
    const remote: Snapshot = { "t38.runs.v1": J([{ id: "c", ts: 3 }, { id: "b", ts: 1 }]) };
    const runs = JSON.parse(mergeSnapshots(local, remote)["t38.runs.v1"]);
    expect(runs.map((r: { id: string }) => r.id)).toEqual(["c", "a", "b"]);
  });

  it("takes the max of stat counters and unions the daily map", () => {
    const local: Snapshot = { "t38.stats.v1": J({ runs: 5, perfect: 1, dailyByDate: { "2026-06-10": { tier: "CHAMPION" } } }) };
    const remote: Snapshot = { "t38.stats.v1": J({ runs: 9, perfect: 0, dailyByDate: { "2026-06-11": { tier: "PERFECT" } } }) };
    const s = JSON.parse(mergeSnapshots(local, remote)["t38.stats.v1"]);
    expect(s.runs).toBe(9);
    expect(s.perfect).toBe(1);
    expect(Object.keys(s.dailyByDate).sort()).toEqual(["2026-06-10", "2026-06-11"]);
  });

  it("unions the album keeping the best OVR per sticker", () => {
    const local: Snapshot = { "t38.album.v1": J({ "X|EPL|2010": { n: "X", o: 84 } }) };
    const remote: Snapshot = { "t38.album.v1": J({ "X|EPL|2010": { n: "X", o: 90 }, "Y|EPL|1990": { n: "Y", o: 70 } }) };
    const a = JSON.parse(mergeSnapshots(local, remote)["t38.album.v1"]);
    expect(a["X|EPL|2010"].o).toBe(90);
    expect(a["Y|EPL|1990"].o).toBe(70);
  });

  it("adopts the remote device identity and keeps local-only keys", () => {
    const local: Snapshot = { "t38.device": "pc-id", "t38.theme": "golden" };
    const remote: Snapshot = { "t38.device": "phone-id", "t38.founder.v1": J({ key: "k" }) };
    const m = mergeSnapshots(local, remote);
    expect(m["t38.device"]).toBe("phone-id");
    expect(m["t38.theme"]).toBe("golden");
    expect(m["t38.founder.v1"]).toBe(J({ key: "k" }));
  });
});
