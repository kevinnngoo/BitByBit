import { cn } from "@/lib/cn";
import type { LanguageId } from "@/content/languages";
import { tokenize } from "./highlight";

/** Highlighted, horizontally scrollable code. Never wraps or breaks the page layout. */
export function CodeBlock({
  code,
  className,
  label = "Code snippet",
  language = "java",
  title,
  lineNumbers = false,
}: {
  code: string;
  className?: string;
  label?: string;
  language?: LanguageId;
  /** Optional header strip, e.g. the language name, for the lesson's code pane. */
  title?: string;
  /** A gutter of line numbers. The code never wraps, so gutter and lines stay aligned. */
  lineNumbers?: boolean;
}) {
  const tokens = tokenize(code, language);
  const lines = code.replace(/\n$/, "").split("\n").length;
  const text = "text-[0.82rem] leading-relaxed sm:text-[0.86rem]";
  return (
    <div className={cn("code-block overflow-hidden rounded-[var(--radius-md)]", className)}>
      {title && (
        <div className="flex items-center gap-2 border-b border-panel-2 px-4 py-2 text-xs font-medium text-panel-muted">
          <span className="size-2 rounded-[2px] bg-panel-accent" aria-hidden="true" />
          {title}
        </div>
      )}
      <div className="flex">
        {lineNumbers && (
          <div aria-hidden="true" className={cn("shrink-0 select-none border-r border-panel-2 py-3.5 pr-3 pl-4 text-right tabular-nums text-panel-muted", text)}>
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
        )}
        <pre className={cn("min-w-0 flex-1 overflow-x-auto px-4 py-3.5", text)} tabIndex={0} aria-label={label}>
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
    </div>
  );
}

/** Inline/monospace answer text that preserves line breaks. */
export function CodeText({ text }: { text: string }) {
  return <span className="whitespace-pre font-mono text-[0.88rem]">{text}</span>;
}
