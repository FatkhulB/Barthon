import { describe, expect, it } from "vitest";
import { applyPythonStyle, formatPython, scanPython } from "../index";

describe("scanPython (lossless UI lexer)", () => {
  it("reproduces arbitrary Python code byte-for-byte", () => {
    const samples = [
      "",
      "x = 1 + 2 * 3\nprint(x)",
      `'it\\'s def f(x):'\nf"Rp {x:,.0f}"\n"""def fake(): pass"""\nr"\\d+"\n# def g(a: int):`,
      `# komentar dengan emoji 🐍 dan spasi   \r\n@dataclass(frozen=True)\nclass Transaksi:\n    harga: int = 15_000\n`,
      `f"nested {d['key']} and {sum([1, 2])}"`,
      `b"raw\\x00bytes" + fr"combo {val!r}"`,
    ];

    for (const code of samples) {
      const tokens = scanPython(code);
      expect(tokens.map((t) => t.text).join("")).toBe(code);
      let cursor = 0;
      for (const tok of tokens) {
        expect(tok.start).toBe(cursor);
        expect(tok.end).toBe(cursor + tok.text.length);
        cursor = tok.end;
      }
      expect(cursor).toBe(code.length);
    }
  });

  it("never throws on unterminated strings, f-strings, triple quotes, or brackets", () => {
    const brokenSamples = [
      `'unterminated single`,
      `"unterminated double\\`,
      `"""unterminated triple`,
      `'''unterminated triple single`,
      `f"Rp {x:,.0f`,
      `f"nested {d['key'`,
      `def broken(a: int, b=[1, 2`,
      `x = (1 + [2 * {3:`,
      `\\`,
    ];

    for (const code of brokenSamples) {
      expect(() => scanPython(code)).not.toThrow();
      const tokens = scanPython(code);
      expect(tokens.map((t) => t.text).join("")).toBe(code);
    }
  });

  it("classifies keywords, builtins, strings, fstrings, comments, numbers, and decorators", () => {
    const code = `@dataclass\ndef hitung(items: list) -> int:\n    # hitung total\n    n = len(items)\n    label = f"Total: {n}"\n    return 42_000\n`;
    const tokens = scanPython(code);

    expect(tokens.some((t) => t.kind === "decorator" && t.text === "@dataclass")).toBe(true);
    expect(tokens.some((t) => t.kind === "keyword" && t.text === "def")).toBe(true);
    expect(tokens.some((t) => t.kind === "keyword" && t.text === "return")).toBe(true);
    expect(tokens.some((t) => t.kind === "builtin" && t.text === "len")).toBe(true);
    expect(tokens.some((t) => t.kind === "comment" && t.text === "# hitung total")).toBe(true);
    expect(tokens.some((t) => t.kind === "fstring" && t.text.startsWith('f"Total:'))).toBe(true);
    expect(tokens.some((t) => t.kind === "number" && t.text === "42_000")).toBe(true);
  });
});

describe("applyPythonStyle & formatPython (Review Focus #1)", () => {
  it("keeps single-quoted, f-strings, triple-quoted, raw strings, and comments byte-identical", () => {
    const protectedCode = [
      `s1 = 'it\\'s def f(x):'`,
      `s2 = f"Rp {x:,.0f}"`,
      `s3 = """def fake(): pass"""`,
      `s4 = r"\\d+"`,
      `# def g(a: int):`,
      `def real(a, b=10):`,
      `    return a + b`,
    ].join("\n");

    const typed = applyPythonStyle(protectedCode, "typed", {
      real: { params: { a: "int", b: "int" }, returns: "int" },
    });

    expect(typed).toContain(`'it\\'s def f(x):'`);
    expect(typed).toContain(`f"Rp {x:,.0f}"`);
    expect(typed).toContain(`"""def fake(): pass"""`);
    expect(typed).toContain(`r"\\d+"`);
    expect(typed).toContain(`# def g(a: int):`);
    expect(typed).toContain(`def real(a: int, b: int = 10) -> int:`);

    const concise = applyPythonStyle(typed, "concise");
    expect(concise).toContain(`'it\\'s def f(x):'`);
    expect(concise).toContain(`f"Rp {x:,.0f}"`);
    expect(concise).toContain(`"""def fake(): pass"""`);
    expect(concise).toContain(`r"\\d+"`);
    expect(concise).toContain(`# def g(a: int):`);
    expect(concise).toContain(`def real(a, b=10):`);
  });

  it("handles nested bracket annotations and self/cls parameters cleanly", () => {
    const src = `class Kas:\n    def rekap(self, rows: list[dict[str, int]], ppn: float = 0.11) -> tuple[int, float]:\n        return 0, 0.0\n`;
    const concise = applyPythonStyle(src, "concise");
    expect(concise).toContain("def rekap(self, rows, ppn=0.11):");

    const retyped = applyPythonStyle(concise, "typed", {
      rekap: { params: { rows: "list[dict[str, int]]", ppn: "float" }, returns: "tuple[int, float]" },
    });
    expect(retyped).toContain(
      "def rekap(self, rows: list[dict[str, int]], ppn: float = 0.11) -> tuple[int, float]:",
    );
  });

  it("never crashes on incomplete def signatures or unterminated literals", () => {
    const incomplete = `def unfinished(a: int, b="oops\n    return a`;
    expect(() => applyPythonStyle(incomplete, "concise")).not.toThrow();
    expect(() => applyPythonStyle(incomplete, "typed")).not.toThrow();
    expect(() => formatPython(incomplete)).not.toThrow();
  });

  it("formatPython normalizes spacing without mutating string literals or comments", () => {
    const messy = `total=harga*qty+1000   # harga="a+b"\npesan=f"Rp {total:,.0f}"\n`;
    const formatted = formatPython(messy);
    expect(formatted).toContain(`total = harga * qty + 1000`);
    expect(formatted).toContain(`# harga="a+b"`);
    expect(formatted).toContain(`f"Rp {total:,.0f}"`);
  });

  it("formatPython preserves spaces after closing brackets, kwarg unary minus, and annotated defaults", () => {
    expect(formatPython("(a)and(b)")).toBe("(a) and (b)");
    expect(formatPython("len(x)in y")).toBe("len(x) in y");
    expect(formatPython("[1]if c else[2]")).toBe("[1] if c else [2]");
    expect(formatPython("f(a=-1, b=+2)")).toBe("f(a=-1, b=+2)");
    expect(formatPython("def f(a: int = 10, b=20) -> int:\n    return a + b\n")).toBe(
      "def f(a: int = 10, b=20) -> int:\n    return a + b\n",
    );
  });
});
