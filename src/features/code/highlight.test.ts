import { describe, expect, it } from "vitest";
import { tokenizeJava } from "./highlight";

describe("tokenizeJava", () => {
  it("classifies common tokens and preserves the source exactly", () => {
    const src = `// note\nint x = 42; String s = "a // b"; @Override char c = 'x'; arr.____;`;
    const tokens = tokenizeJava(src);
    expect(tokens.map((t) => t.text).join("")).toBe(src);
    const kinds = (kind: string) => tokens.filter((t) => t.kind === kind).map((t) => t.text);
    expect(kinds("comment")).toEqual(["// note"]);
    expect(kinds("keyword")).toEqual(["int", "char"]);
    expect(kinds("number")).toEqual(["42"]);
    expect(kinds("string")).toEqual(['"a // b"', "'x'"]);
    expect(kinds("type")).toEqual(["String"]);
    expect(kinds("annotation")).toEqual(["@Override"]);
    expect(kinds("blank")).toEqual(["____"]);
  });
});
