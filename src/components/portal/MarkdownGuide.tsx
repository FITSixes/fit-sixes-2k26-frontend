import type { ReactNode } from "react";

function isSafeHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return true;
  try {
    const url = new URL(trimmed);
    return (
      url.protocol === "https:" ||
      url.protocol === "http:" ||
      url.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-${idx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={tokenKey} className="font-bold text-night">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={tokenKey}
          className="rounded bg-pale px-1.5 py-0.5 font-mono text-[0.9em] text-deep"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const label = linkMatch[1];
        const href = linkMatch[2].trim();
        const isExternal = /^https?:\/\//i.test(href);
        nodes.push(
          <a
            key={tokenKey}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="font-semibold text-azure underline decoration-azure/40 underline-offset-2 hover:text-ocean"
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "blockquote"; lines: string[] }
  | { type: "hr" }
  | { type: "code"; lines: string[] };

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: "code", lines: codeLines });
      continue;
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: "heading", level, text: headingMatch[2].trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraphLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3}\s+|[-*+]\s+|\d+\.\s+|>\s?|```|([-*_])\1{2,}$)/.test(
        lines[i].trim(),
      )
    ) {
      paragraphLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", text: paragraphLines.join(" ") });
  }

  return blocks;
}

export function MarkdownGuide({ content }: { content: string }) {
  const trimmed = content.trim();
  if (!trimmed) {
    return null;
  }

  const blocks = parseBlocks(trimmed);

  return (
    <div className="space-y-4 text-[1rem] leading-relaxed text-text">
      {blocks.map((block, index) => {
        const key = `md-${index}`;
        switch (block.type) {
          case "heading":
            if (block.level === 1) {
              return (
                <h2
                  key={key}
                  className="pt-2 font-display text-3xl font-black tracking-wide text-night uppercase"
                >
                  {renderInline(block.text, key)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3
                  key={key}
                  className="pt-2 font-display text-2xl font-extrabold tracking-wide text-azure uppercase"
                >
                  {renderInline(block.text, key)}
                </h3>
              );
            }
            return (
              <h4 key={key} className="pt-1 text-lg font-bold text-deep">
                {renderInline(block.text, key)}
              </h4>
            );

          case "paragraph":
            return (
              <p key={key} className="text-text/90">
                {renderInline(block.text, key)}
              </p>
            );

          case "ul":
            return (
              <ul
                key={key}
                className="list-disc space-y-1.5 pl-6 text-text/90 marker:text-azure"
              >
                {block.items.map((item, idx) => (
                  <li key={`${key}-li-${idx}`}>
                    {renderInline(item, `${key}-li-${idx}`)}
                  </li>
                ))}
              </ul>
            );

          case "ol":
            return (
              <ol
                key={key}
                className="list-decimal space-y-1.5 pl-6 text-text/90 marker:font-bold marker:text-azure"
              >
                {block.items.map((item, idx) => (
                  <li key={`${key}-ol-${idx}`}>
                    {renderInline(item, `${key}-ol-${idx}`)}
                  </li>
                ))}
              </ol>
            );

          case "blockquote":
            return (
              <blockquote
                key={key}
                className="rounded-r-lg border-l-4 border-azure bg-pale/70 px-4 py-3 text-sm text-deep"
              >
                {block.lines.map((line, idx) => (
                  <p key={`${key}-bq-${idx}`}>
                    {renderInline(line, `${key}-bq-${idx}`)}
                  </p>
                ))}
              </blockquote>
            );

          case "code":
            return (
              <pre
                key={key}
                className="overflow-x-auto rounded-lg bg-night p-4 font-mono text-sm text-ice"
              >
                <code>{block.lines.join("\n")}</code>
              </pre>
            );

          case "hr":
            return <hr key={key} className="border-t border-azure/15" />;
        }
      })}
    </div>
  );
}
