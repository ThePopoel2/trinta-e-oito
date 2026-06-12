import { describe, it, expect } from "vitest";
import { displayName } from "./displayName";

describe("displayName", () => {
  it("title-cases fully lowercase Wikidata labels", () => {
    expect(displayName("paulo foutro")).toBe("Paulo Foutro");
    expect(displayName("rené higuita")).toBe("René Higuita");
  });

  it("leaves correctly cased names untouched", () => {
    expect(displayName("Edwin van der Sar")).toBe("Edwin van der Sar");
    expect(displayName("Scott McTominay")).toBe("Scott McTominay");
    expect(displayName("Thomas Müller")).toBe("Thomas Müller");
  });
});
