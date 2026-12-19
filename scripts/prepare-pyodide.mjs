import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const PYODIDE_SRC_DIR = path.join(ROOT_DIR, "node_modules", "pyodide");
const PUBLIC_PYODIDE_DIR = path.join(ROOT_DIR, "public", "pyodide");
const WHEEL_CACHE_DIR = path.join(ROOT_DIR, ".cache", "pyodide-wheels");

const RUNTIME_FILES = [
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide.mjs",
  "pyodide.js",
  "python_stdlib.zip",
  "pyodide-lock.json",
];

const SEED_PACKAGES = ["numpy", "pandas"];

function sha256Hex(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function collectTransitivePackages(lockPackages, seeds) {
  const seen = new Set();
  const queue = [...seeds];
  while (queue.length > 0) {
    const name = queue.shift();
    if (!name || seen.has(name)) continue;
    const pkg = lockPackages[name];
    if (!pkg) {
      throw new Error(`Package "${name}" not found in pyodide-lock.json`);
    }
    seen.add(name);
    for (const dep of pkg.depends ?? []) {
      if (!seen.has(dep)) queue.push(dep);
    }
  }
  return [...seen].map((name) => lockPackages[name]);
}

async function fileMatchesSha256(filePath, expectedSha256) {
  if (!existsSync(filePath)) return false;
  const buf = await readFile(filePath);
  return sha256Hex(buf) === expectedSha256;
}

async function ensureWheelCached(pkg, version) {
  const cachePath = path.join(WHEEL_CACHE_DIR, pkg.file_name);
  if (await fileMatchesSha256(cachePath, pkg.sha256)) {
    return cachePath;
  }

  const url = `https://cdn.jsdelivr.net/pyodide/v${version}/full/${pkg.file_name}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuffer);
  const actualSha = sha256Hex(buf);
  if (actualSha !== pkg.sha256) {
    throw new Error(
      `SHA-256 mismatch for ${pkg.file_name}: expected ${pkg.sha256}, got ${actualSha}`,
    );
  }
  const tmpPath = `${cachePath}.tmp-${process.pid}`;
  await writeFile(tmpPath, buf);
  await rename(tmpPath, cachePath);
  return cachePath;
}

async function main() {
  if (!existsSync(PYODIDE_SRC_DIR)) {
    console.warn(`[prepare-pyodide] Skipping: ${PYODIDE_SRC_DIR} not found.`);
    return;
  }

  await mkdir(PUBLIC_PYODIDE_DIR, { recursive: true });
  await mkdir(WHEEL_CACHE_DIR, { recursive: true });

  const pkgJson = JSON.parse(
    await readFile(path.join(PYODIDE_SRC_DIR, "package.json"), "utf8"),
  );
  const lockJson = JSON.parse(
    await readFile(path.join(PYODIDE_SRC_DIR, "pyodide-lock.json"), "utf8"),
  );

  for (const file of RUNTIME_FILES) {
    const src = path.join(PYODIDE_SRC_DIR, file);
    const dest = path.join(PUBLIC_PYODIDE_DIR, file);
    if (!existsSync(src)) {
      throw new Error(`Missing Pyodide runtime asset: ${src}`);
    }
    await copyFile(src, dest);
  }

  const packages = collectTransitivePackages(lockJson.packages, SEED_PACKAGES);
  for (const pkg of packages) {
    const cachedWheel = await ensureWheelCached(pkg, pkgJson.version);
    const destWheel = path.join(PUBLIC_PYODIDE_DIR, pkg.file_name);
    await copyFile(cachedWheel, destWheel);
  }

  console.log(
    `[prepare-pyodide] Ready: ${RUNTIME_FILES.length} runtime files + ${packages.length} wheels (${packages.map((p) => p.name).join(", ")}) in public/pyodide/`,
  );
}

main().catch((err) => {
  console.error("[prepare-pyodide] Failed:", err);
  process.exitCode = 1;
});
