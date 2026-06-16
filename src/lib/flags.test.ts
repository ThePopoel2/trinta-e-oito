import { describe, it, expect } from "vitest";
import { flagOf } from "./flags";

describe("flagOf", () => {
  it("returns subdivision flag emoji for the home nations", () => {
    expect(flagOf("England")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}");
    expect(flagOf("Scotland")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}");
    expect(flagOf("Wales")).toBe("\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}");
  });
  it("renders no flag for Northern Ireland (no Unicode emoji exists)", () => {
    expect(flagOf("Northern Ireland")).toBe("");
  });
  it("keeps the UK flag for any residual United Kingdom", () => {
    expect(flagOf("United Kingdom")).toBe("🇬🇧");
  });
  it("leaves ordinary nationalities unchanged", () => {
    expect(flagOf("Brazil")).toBe("🇧🇷");
    expect(flagOf("Ireland")).toBe("🇮🇪");
    expect(flagOf(undefined)).toBe("");
    expect(flagOf("Atlantis")).toBe("");
  });
  // preserved from the original suite — regional-indicator mapping + defunct/unknown
  it("maps the data's nationality strings to flag emoji", () => {
    expect(flagOf("Japan")).toBe("🇯🇵");
    expect(flagOf("Ivory Coast")).toBe("🇨🇮");
    expect(flagOf("South Korea")).toBe("🇰🇷");
  });
  it("returns nothing for unknown, defunct, or missing nations", () => {
    expect(flagOf("Yugoslavia")).toBe("");
    expect(flagOf("—")).toBe("");
  });
});
