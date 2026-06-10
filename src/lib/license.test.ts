import { describe, it, expect } from "vitest";
import { checksum, validateKey } from "./license";

function makeKey(a: string, b: string): string {
  return `38-${a}-${b}-${checksum(`${a}-${b}`)}`;
}

describe("license keys", () => {
  it("accepts a correctly checksummed key (case/space tolerant)", () => {
    const k = makeKey("ABCDE", "FGH23");
    expect(validateKey(k)).toBe(true);
    expect(validateKey(`  ${k.toLowerCase()}  `)).toBe(true);
  });

  it("rejects tampered, malformed, and empty keys", () => {
    const k = makeKey("ABCDE", "FGH23");
    expect(validateKey(k.replace("ABCDE", "ABCDF"))).toBe(false);
    expect(validateKey("38-AAAAA-BBBBB-0000")).toBe(false);
    expect(validateKey("38-SHORT-1")).toBe(false);
    expect(validateKey("")).toBe(false);
  });
});
