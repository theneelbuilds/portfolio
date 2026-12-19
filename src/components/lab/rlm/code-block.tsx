import { cn } from "@/lib/utils";

type PythonTokenKind =
  | "plain"
  | "keyword"
  | "builtin"
  | "string"
  | "comment"
  | "number"
  | "function"
  | "operator";

interface PythonToken {
  text: string;
  kind: PythonTokenKind;
}

const KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "async", "await", "break",
  "class", "continue", "def", "del", "elif", "else", "except", "finally",
  "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
  "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
]);

const BUILTINS = new Set([
  "abs", "all", "any", "bool", "dict", "dir", "enumerate", "filter", "float",
  "format", "frozenset", "getattr", "hasattr", "hash", "input", "int", "isinstance",
  "iter", "len", "list", "map", "max", "min", "next", "object", "open", "print",
  "range", "repr", "reversed", "round", "set", "setattr", "sorted", "str", "sum",
  "super", "tuple", "type", "zip", "__import__",
]);

function isIdentifierStart(ch: string): boolean {
  return /[A-Za-z_]/.test(ch);
}

function isIdentifierPart(ch: string): boolean {
  return /[A-Za-z0-9_]/.test(ch);
}

/**
 * Small, dependency-free Python tokenizer for the REPL cell viewer. It never
 * interprets code; it only splits text into spans for safe React rendering.
 */
export function tokenizePython(code: string): PythonToken[] {
  const tokens: PythonToken[] = [];
  let i = 0;
  let lastWord = "";

  function push(text: string, kind: PythonTokenKind) {
    if (!text) return;
    const previous = tokens[tokens.length - 1];
    if (previous && previous.kind === "plain" && kind === "plain") {
      previous.text += text;
    } else {
      tokens.push({ text, kind });
    }
  }

  while (i < code.length) {
    const ch = code[i];

    if (ch === "#") {
      let end = code.indexOf("\n", i);
      if (end === -1) end = code.length;
      push(code.slice(i, end), "comment");
      i = end;
      continue;
    }

    if (ch === "'" || ch === '"') {
      const triple = code.slice(i, i + 3) === ch.repeat(3);
      const quote = triple ? ch.repeat(3) : ch;
      let end = i + quote.length;
      while (end < code.length) {
        if (code[end] === "\\") {
          end += 2;
          continue;
        }
        if (code.startsWith(quote, end)) {
          end += quote.length;
          break;
        }
        if (!triple && code[end] === "\n") break;
        end += 1;
      }
      push(code.slice(i, Math.min(end, code.length)), "string");
      i = Math.min(end, code.length);
      lastWord = "";
      continue;
    }

    if (/[0-9]/.test(ch)) {
      const match = code.slice(i).match(
        /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d[\d_]*)?)/,
      );
      const text = match?.[0] ?? ch;
      push(text, "number");
      i += text.length;
      lastWord = "";
      continue;
    }

    if (isIdentifierStart(ch)) {
      let end = i + 1;
      while (end < code.length && isIdentifierPart(code[end])) end += 1;
      const word = code.slice(i, end);
      if (KEYWORDS.has(word)) {
        push(word, "keyword");
      } else if (BUILTINS.has(word)) {
        push(word, "builtin");
      } else if (lastWord === "def" || lastWord === "class") {
        push(word, "function");
      } else {
        push(word, "plain");
      }
      lastWord = word;
      i = end;
      continue;
    }

    if (ch === "\n") {
      push(ch, "plain");
      i += 1;
      if (lastWord !== "def" && lastWord !== "class") lastWord = "";
      continue;
    }

    if (/\s/.test(ch)) {
      let end = i + 1;
      while (end < code.length && /\s/.test(code[end]) && code[end] !== "\n") end += 1;
      push(code.slice(i, end), "plain");
      i = end;
      continue;
    }

    push(ch, "operator");
    i += 1;
    if (ch !== ".") lastWord = "";
  }

  return tokens;
}

const TOKEN_CLASSES: Record<PythonTokenKind, string> = {
  plain: "text-foreground",
  keyword: "text-violet-700 dark:text-violet-300",
  builtin: "text-cyan-700 dark:text-cyan-300",
  string: "text-emerald-700 dark:text-emerald-300",
  comment: "italic text-muted-foreground",
  number: "text-amber-700 dark:text-amber-300",
  function: "text-sky-700 dark:text-sky-300",
  operator: "text-muted-foreground",
};

export function PythonCodeBlock({
  code,
  className,
  ariaLabel = "Python code",
}: {
  code: string;
  className?: string;
  ariaLabel?: string;
}) {
  const tokens = tokenizePython(code);
  return (
    <pre
      tabIndex={0}
      aria-label={ariaLabel}
      className={cn(
        "overflow-x-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-[11.5px] leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        className,
      )}
    >
      <code>
        {tokens.map((token, index) => (
          <span key={index} className={TOKEN_CLASSES[token.kind]}>
            {token.text}
          </span>
        ))}
      </code>
    </pre>
  );
}
