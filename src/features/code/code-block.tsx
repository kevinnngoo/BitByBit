import { cn } from "@/lib/cn";
import type { LanguageId } from "@/content/languages";
import { tokenize } from "./highlight";

/** Highlighted, horizontally scrollable code. Never wraps or breaks the page layout. */
export function CodeBlock({
  code,
  className,
  label = "Code snippet",
  language = "java",
}: {
  code: string;
  className?: string;
  label?: string;
  language?: LanguageId;
}) {
  const tokens = tokenize(code, language);
  return (
    <div className={cn("code-block overflow-hidden rounded-[var(--radius-md)]", className)}>
      <pre
        className="overflow-x-auto px-4 py-3.5 text-[0.82rem] leading-relaxed sm:text-[0.86rem]"
        tabIndex={0}
        aria-label={label}
      >
        <code>
          {tokens.map((t, i) =>
            t.kind === "plain" ? (
              t.text
            ) : (
              <span key={i} className={`tok-${t.kind}`}>
                {t.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  );
}

/** Inline/monospace answer text that preserves line breaks. */
export function CodeText({ text }: { text: string }) {
  return <span className="whitespace-pre font-mono text-[0.88rem]">{text}</span>;
}
