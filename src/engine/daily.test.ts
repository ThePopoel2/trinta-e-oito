import { describe, it, expect } from "vitest";
import { todayKey, dailySeed, yesterdayKey } from "./daily";

describe("daily", () => {
  it("todayKey formats a local date as YYYY-MM-DD", () => {
    expect(todayKey(new Date(2026, 5, 9))).toBe("2026-06-09");
    expect(todayKey(new Date(2026, 0, 1))).toBe("2026-01-01");
  });

  it("dailySeed is stable for a date and differs across dates", () => {
    expect(dailySeed("2026-06-09")).toBe(dailySeed("2026-06-09"));
    expect(dailySeed("2026-06-09")).not.toBe(dailySeed("2026-06-10"));
  });

  it("yesterdayKey steps back one day, across month boundaries", () => {
    expect(yesterdayKey("2026-06-09")).toBe("2026-06-08");
    expect(yesterdayKey("2026-06-01")).toBe("2026-05-31");
    expect(yesterdayKey("2026-01-01")).toBe("2025-12-31");
  });
});
