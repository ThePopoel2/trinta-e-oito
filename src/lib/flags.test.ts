import { describe, it, expect } from "vitest";
import { flagOf } from "./flags";

describe("flagOf", () => {
  it("maps the data's nationality strings to flag emoji", () => {
    expect(flagOf("Brazil")).toBe("🇧🇷");
    expect(flagOf("Japan")).toBe("🇯🇵");
    expect(flagOf("United Kingdom")).toBe("🇬🇧");
    expect(flagOf("Ivory Coast")).toBe("🇨🇮");
    expect(flagOf("South Korea")).toBe("🇰🇷");
  });

  it("returns nothing for unknown, defunct, or missing nations", () => {
    expect(flagOf("Yugoslavia")).toBe("");
    expect(flagOf("—")).toBe("");
    expect(flagOf(undefined)).toBe("");
  });
});
