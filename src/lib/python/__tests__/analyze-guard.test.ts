import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createNodeEngine, type PythonEngine } from "../index";

describe("analyze() AST CodeShape & CPython Sandbox Security Guard (Review Focus #3)", () => {
  let engine: PythonEngine;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 30_000);

  afterAll(async () => {
    await engine.dispose();
  });

  it("blocks hostile imports and outside-/sandbox file access via analyze() and run()", async () => {
    const hostileSnippets = [
      `import js`,
      `import pyodide_js`,
      `import micropip`,
      `import subprocess`,
      `import socket`,
      `import urllib.request`,
      `import http.client`,
      `import ctypes`,
      `import os\nos.system("echo pwn")`,
      `from os import system\nsystem("ls")`,
      `open("/etc/passwd").read()`,
      `p = "/etc/" + "passwd"\nopen(p).read()`,
      `__import__("subprocess").run(["ls"])`,
      `import sys`,
      `import pathlib`,
      `import importlib`,
      `import inspect`,
      `import tempfile`,
      `import glob`,
      `import shutil`,
      `import zipfile`,
      `import tarfile`,
      `import sqlite3`,
      `import pickle`,
      `import io\nio.open("/etc/passwd")`,
      `from io import open as io_open\nio_open("/etc/passwd")`,
      `import os\nos.path.os.system("ls")`,
      `getattr((), "__subclasses__")`,
      `hasattr((), "__class__")`,
      `import operator\noperator.attrgetter("__class__")(1)`,
      `import operator\noperator.methodcaller("__repr__")(1)`,
    ];

    for (const code of hostileSnippets) {
      const res = await engine.run(code);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.code).toBe("BLOCKED");
      }
    }

    // Safe curriculum modules: io.StringIO/BytesIO, operator arithmetic/itemgetter, os.path helpers
    const safeIoRes = await engine.run(`
import io
import operator
import os

buf = io.StringIO("a,b\\n1,2\\n")
lines = buf.read().strip().splitlines()
total = operator.add(10, 20)
getter = operator.itemgetter("b")
picked = getter({"a": 1, "b": 2})
joined = os.path.join("/sandbox", "data.csv")
(len(lines), total, picked, joined)
`);
    expect(safeIoRes.ok).toBe(true);
    if (safeIoRes.ok) {
      expect(safeIoRes.valueJson).toBe(`[2,30,2,"/sandbox/data.csv"]`);
    }

    const staticCheck = await engine.analyze(`import subprocess`);
    expect(staticCheck.allowed).toBe(false);
    expect(staticCheck.reason).toBeTruthy();

    // Engine must still be healthy and allow writing/reading inside /sandbox
    const safeFileRes = await engine.run(`
with open("/sandbox/nota.txt", "w") as f:
    f.write("Rp 15.000")
with open("/sandbox/nota.txt", "r") as f:
    isi = f.read()
isi
`);
    expect(safeFileRes.ok).toBe(true);
    if (safeFileRes.ok) {
      expect(safeFileRes.valueJson).toBe(`"Rp 15.000"`);
    }
  });

  it("extracts accurate CodeShape flags via CPython ast.parse()", async () => {
    const code = `
import pandas as pd
import numpy as np

@my_decorator
def proses(items=[], total=None):
    sum = 0
    try:
        for i in range(len(items)):
            if items[i] == None:
                if i == float("nan"):
                    pass
    except:
        pass
    hasil = [x * 2 for x in items]
    for _, row in df.iterrows():
        sum += row["val"]
    return sum
`;
    const analysis = await engine.analyze(code);
    expect(analysis.allowed).toBe(true);
    const { shape } = analysis;

    expect(shape.parseFailed).toBe(false);
    expect(shape.hasFunctionDef).toBe(true);
    expect(shape.functionNames).toEqual(["proses"]);
    expect(shape.hasDecorator).toBe(true);
    expect(shape.hasMutableDefault).toBe(true);
    expect(shape.hasTryExcept).toBe(true);
    expect(shape.hasBareExcept).toBe(true);
    expect(shape.hasRangeLen).toBe(true);
    expect(shape.hasEqNone).toBe(true);
    expect(shape.hasNanEquality).toBe(true);
    expect(shape.hasComprehension).toBe(true);
    expect(shape.shadowedBuiltins).toContain("sum");
    expect(shape.usesIterrows).toBe(true);
    expect(shape.usesPandas).toBe(true);
    expect(shape.usesNumpy).toBe(true);
    expect(shape.imports).toEqual(expect.arrayContaining(["pandas", "numpy"]));
    expect(shape.maxIfDepth).toBe(2);
    expect(shape.onlyConstants).toBe(false);
  });

  it("distinguishes if/elif/else depth (1) from nested if depth (4) and detects onlyConstants", async () => {
    const elifCode = `
if x > 10:
    y = 1
elif x > 5:
    y = 2
elif x > 0:
    y = 3
else:
    y = 4
`;
    const elifShape = (await engine.analyze(elifCode)).shape;
    expect(elifShape.maxIfDepth).toBe(1);

    const hardcoded = `result = 4500000\n`;
    const constShape = (await engine.analyze(hardcoded)).shape;
    expect(constShape.onlyConstants).toBe(true);
    expect(constShape.constants).toContain(4500000);

    const syntaxErr = await engine.analyze(`def broken(:`);
    expect(syntaxErr.allowed).toBe(true);
    expect(syntaxErr.shape.parseFailed).toBe(true);
  });
});
