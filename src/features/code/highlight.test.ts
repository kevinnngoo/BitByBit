import { describe, expect, it } from "vitest";
import { tokenize, tokenizeJava } from "./highlight";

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

describe("tokenize (other languages)", () => {
  it("handles Python comments, strings and keywords", () => {
    const src = `def f(x):  # hi\n    return f"{x}" + 'y' if x is None else 3.5`;
    const tokens = tokenize(src, "python");
    expect(tokens.map((t) => t.text).join("")).toBe(src);
    const kinds = (kind: string) => tokens.filter((t) => t.kind === kind).map((t) => t.text);
    expect(kinds("comment")).toEqual(["# hi"]);
    expect(kinds("string")).toEqual(['f"{x}"', "'y'"]);
    expect(kinds("keyword")).toEqual(["def", "return", "if", "is", "None", "else"]);
    expect(kinds("number")).toEqual(["3.5"]);
  });

  it("handles JavaScript template literals", () => {
    const src = "const s = `a ${b}`; // c";
    const tokens = tokenize(src, "javascript");
    expect(tokens.map((t) => t.text).join("")).toBe(src);
    expect(tokens.filter((t) => t.kind === "string").map((t) => t.text)).toEqual(["`a ${b}`"]);
  });

  it("treats SQL keywords case-insensitively", () => {
    const src = "SELECT name FROM users where id = 'it''s' -- note";
    const tokens = tokenize(src, "sql");
    expect(tokens.map((t) => t.text).join("")).toBe(src);
    expect(tokens.filter((t) => t.kind === "keyword").map((t) => t.text)).toEqual(["SELECT", "FROM", "where"]);
    expect(tokens.filter((t) => t.kind === "string").map((t) => t.text)).toEqual(["'it''s'"]);
  });
});
