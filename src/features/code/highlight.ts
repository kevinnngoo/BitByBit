import type { LanguageId } from "@/content/languages";

/**
 * Minimal tokenizers for read-only snippets. Good enough for teaching code;
 * they don't need to be full lexers. The concatenated token text always
 * equals the source exactly.
 */

export type TokenKind = "keyword" | "string" | "number" | "comment" | "type" | "annotation" | "blank" | "plain";

export interface Token {
  kind: TokenKind;
  text: string;
}

interface Grammar {
  keywords: Set<string>;
  /** SQL keywords are case-insensitive. */
  caseInsensitive?: boolean;
  patterns: [TokenKind, RegExp][];
  /** Capitalized identifiers read as types (Java classes, JS constructors). */
  capitalizedAreTypes: boolean;
}

const words = (s: string) => new Set(s.trim().split(/\s+/));

const GRAMMARS: Record<LanguageId, Grammar> = {
  java: {
    keywords: words(`abstract assert boolean break byte case catch char class const continue default do double else enum
      extends final finally float for goto if implements import instanceof int interface long native new package private
      protected public return short static strictfp super switch synchronized this throw throws transient try void
      volatile while var record true false null`),
    patterns: [
      ["comment", /^\/\/[^\n]*/],
      ["comment", /^\/\*[\s\S]*?\*\//],
      ["string", /^"(?:[^"\\\n]|\\.)*"/],
      ["string", /^'(?:[^'\\\n]|\\.)'/],
      ["blank", /^_{3,}/],
      ["annotation", /^@[A-Za-z]\w*/],
      ["number", /^\b\d[\d_]*(?:\.\d+)?[lLfFdD]?\b/],
    ],
    capitalizedAreTypes: true,
  },
  python: {
    keywords: words(`and as assert async await break class continue def del elif else except finally for from global if
      import in is lambda nonlocal not or pass raise return try while with yield True False None self`),
    patterns: [
      ["comment", /^#[^\n]*/],
      ["string", /^[fFrRbB]{0,2}"""[\s\S]*?"""/],
      ["string", /^[fFrRbB]{0,2}'''[\s\S]*?'''/],
      ["string", /^[fFrRbB]{0,2}"(?:[^"\\\n]|\\.)*"/],
      ["string", /^[fFrRbB]{0,2}'(?:[^'\\\n]|\\.)*'/],
      ["blank", /^_{3,}/],
      ["annotation", /^@[A-Za-z]\w*/],
      ["number", /^\b\d[\d_]*(?:\.\d+)?(?:e-?\d+)?j?\b/],
    ],
    capitalizedAreTypes: true,
  },
  javascript: {
    keywords: words(`async await break case catch class const continue debugger default delete do else export extends
      finally for function if import in instanceof let new of return static super switch this throw try typeof var void
      while yield true false null undefined NaN`),
    patterns: [
      ["comment", /^\/\/[^\n]*/],
      ["comment", /^\/\*[\s\S]*?\*\//],
      ["string", /^`(?:[^`\\]|\\.)*`/],
      ["string", /^"(?:[^"\\\n]|\\.)*"/],
      ["string", /^'(?:[^'\\\n]|\\.)*'/],
      ["blank", /^_{3,}/],
      ["number", /^\b\d[\d_]*(?:\.\d+)?n?\b/],
    ],
    capitalizedAreTypes: true,
  },
  sql: {
    keywords: words(`select from where and or not null is in as on join inner left right full outer cross group by having
      order asc desc limit offset distinct count sum avg min max insert into values update set delete create table
      primary key references integer int text varchar numeric boolean true false case when then else end union all
      exists between like coalesce default unique with returning`),
    caseInsensitive: true,
    patterns: [
      ["comment", /^--[^\n]*/],
      ["string", /^'(?:[^']|'')*'/],
      ["blank", /^_{3,}/],
      ["number", /^\b\d+(?:\.\d+)?\b/],
    ],
    capitalizedAreTypes: false,
  },
};

export function tokenize(source: string, language: LanguageId = "java"): Token[] {
  const g = GRAMMARS[language];
  const tokens: Token[] = [];
  let rest = source;
  const push = (kind: TokenKind, text: string) => {
    const last = tokens[tokens.length - 1];
    if (last && last.kind === kind && kind === "plain") last.text += text;
    else tokens.push({ kind, text });
  };

  outer: while (rest.length > 0) {
    for (const [kind, re] of g.patterns) {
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
      if (g.keywords.has(g.caseInsensitive ? w.toLowerCase() : w)) push("keyword", w);
      else if (g.capitalizedAreTypes && /^[A-Z]/.test(w)) push("type", w);
      else push("plain", w);
      rest = rest.slice(w.length);
      continue;
    }
    push("plain", rest[0]);
    rest = rest.slice(1);
  }
  return tokens;
}

/** Java tokenizer (kept for existing callers). */
export function tokenizeJava(source: string): Token[] {
  return tokenize(source, "java");
}
