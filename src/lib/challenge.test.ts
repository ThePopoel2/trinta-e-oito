import { describe, it, expect } from "vitest";
import { encodeChallenge, decodeChallenge, ChallengePayload } from "./challenge";

const payload: ChallengePayload = {
  v: 1,
  seed: "run:1760000000:0.12345",
  budget: 880,
  name: "Düsseldorf Legends ⭐",
  att: 88.4,
  def: 85.1,
  tier: "CHAMPION",
  points: 96,
  prestige: 1234,
  n: 4170,
};

describe("challenge codec", () => {
  it("round-trips a payload (incl. unicode names) and is URL-safe", () => {
    const enc = encodeChallenge(payload);
    expect(enc).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeChallenge(enc)).toEqual(payload);
  });

  it("rejects garbage, wrong versions, and missing fields", () => {
    expect(decodeChallenge("not-base64!!!")).toBeNull();
    expect(decodeChallenge("")).toBeNull();
    expect(decodeChallenge(encodeChallenge({ ...payload, v: 2 as unknown as 1 }))).toBeNull();
    const enc = encodeChallenge({ ...payload, att: "x" as unknown as number });
    expect(decodeChallenge(enc)).toBeNull();
  });
});
