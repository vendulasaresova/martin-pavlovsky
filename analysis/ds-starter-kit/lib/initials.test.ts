import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first letters of the first two words, uppercase", () => {
    expect(initials("John Smith")).toBe("JS");
    expect(initials("anna maria novak")).toBe("AM");
    expect(initials("Madonna")).toBe("M");
  });
  it("ignores extra and surrounding whitespace", () => {
    expect(initials("Anna  Novak")).toBe("AN");
    expect(initials("  John Smith ")).toBe("JS");
    expect(initials("")).toBe("");
  });
});
