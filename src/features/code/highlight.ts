/**
 * Minimal Java tokenizer for read-only snippets. Good enough for teaching
 * code; it doesn't need to be a full lexer.
 */

export type TokenKind = "keyword" | "string" | "number" | "comment" | "type" | "annotation" | "blank" | "plain";

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char", "class", "const",
  "continue", "default", "do", "double", "else", "enum", "extends", "final", "finally", "float",
  "for", "goto", "if", "implements", "import", "instanceof", "int", "interface", "long", "native",
  "new", "package", "private", "protected", "public", "return", "short", "static", "strictfp",
  "super", "switch", "synchronized", "this", "throw", "throws", "transient", "try", "void",
  "volatile", "while", "var", "record", "true", "false", "null",
]);

const PATTERNS: [TokenKind, RegExp][] = [
  ["comment", /^\/\/[^\n]*/],
  ["comment", /^\/\*[\s\S]*?\*\//],
  ["string", /^"(?:[^"\\\n]|\\.)*"/],
  ["string", /^'(?:[^'\\\n]|\\.)'/],
  ["blank", /^_{3,}/],
  ["annotation", /^@[A-Za-z]\w*/],
  ["number", /^\b\d[\d_]*(?:\.\d+)?[lLfFdD]?\b/],
];

export function tokenizeJava(source: string): Token[] {
  const tokens: Token[] = [];
  let rest = source;
  const push = (kind: TokenKind, text: string) => {
    const last = tokens[tokens.length - 1];
    if (last && last.kind === kind && kind === "plain") last.text += text;
    else tokens.push({ kind, text });
  };

  outer: while (rest.length > 0) {
    for (const [kind, re] of PATTERNS) {
      const m = re.exec(rest);
      if (m) {
        push(kind, m[0]);
        rest = rest.slice(m[0].length);
        continue outer;
      }
    }
    const word = /^[A-Za-z_$][\w$]*/.exec(rest);
    if (word) {
      const w = word[0];
      if (KEYWORDS.has(w)) push("keyword", w);
      else if (/^[A-Z]/.test(w)) push("type", w);
      else push("plain", w);
      rest = rest.slice(w.length);
      continue;
    }
    push("plain", rest[0]);
    rest = rest.slice(1);
  }
  return tokens;
}
