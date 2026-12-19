import type { DatasetSpec, SeedKind, SeedMutation } from "./types";

/**
 * Computes an unsigned 32-bit FNV-1a hash from a string seed.
 */
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic 32-bit PRNG (mulberry32) producing floats in `[0, 1)`.
 */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function collectTargets(dataset: DatasetSpec): {
  tableNames: string[];
  factTableNames: string[];
  varNames: string[];
  nullableMap: Record<string, string[]>;
} {
  const tableNames = dataset.tables.map((t) => t.name);
  const factTableNames = dataset.tables
    .filter((t) => t.role === "fact")
    .map((t) => t.name);
  const tableSet = new Set(tableNames);
  const varNames = dataset.variables
    .map((v) => v.name)
    .filter((name) => !tableSet.has(name));

  const nullableMap: Record<string, string[]> = {};
  for (const t of dataset.tables) {
    nullableMap[t.name] = t.columns
      .filter((c) => c.nullable !== false)
      .map((c) => c.name);
  }
  return { tableNames, factTableNames, varNames, nullableMap };
}

function buildPythonMutationScript(
  kind: SeedKind,
  dataset: DatasetSpec,
  rng: () => number,
): string {
  const { tableNames, factTableNames, varNames, nullableMap } = collectTargets(dataset);
  if (tableNames.length === 0 && varNames.length === 0) {
    return "";
  }

  const pickSeed = Math.floor(rng() * 0x7fffffff);
  const delta = 1 + Math.floor(rng() * 5);
  const tag = Math.floor(rng() * 1295 + 36).toString(36);
  const dirtyVariant = Math.floor(rng() * 3);
  const outlierFactor = 500 + Math.floor(rng() * 500);

  const tablesJson = JSON.stringify(tableNames);
  const factTablesJson = JSON.stringify(factTableNames);
  const varsJson = JSON.stringify(varNames);
  const nullableJson = JSON.stringify(nullableMap);

  return `
def _bt_apply_seed():
    import copy as _bt_copy
    _tables = ${tablesJson}
    _fact_tables = ${factTablesJson}
    _vars = ${varsJson}
    _nullable = ${nullableJson}
    _seed = ${pickSeed}
    _delta = ${delta}
    _tag = ${JSON.stringify(tag)}
    _kind = ${JSON.stringify(kind)}
    _dirty_v = ${dirtyVariant}
    _outlier_f = ${outlierFactor}
    _g = globals()

    def _is_df(o):
        return hasattr(o, "iloc") and hasattr(o, "columns") and hasattr(o, "dtypes")

    def _is_id_key(k):
        kl = str(k).lower()
        return kl == "id" or kl.endswith("_id") or kl in ("kode", "sku", "nik")

    def _next_int(state):
        return (state * 1103515245 + 12345) & 0x7FFFFFFF

    def _mutate_dict_row(d, mode, idx_seed):
        out = dict(d)
        keys = list(out.keys())
        if not keys:
            return out
        if mode == "extra_rows":
            for k in keys:
                v = out[k]
                if _is_id_key(k):
                    if isinstance(v, (int, float)) and not isinstance(v, bool):
                        out[k] = v + _delta + 100
                    elif isinstance(v, str):
                        out[k] = f"{v}_{_tag}"
                elif isinstance(v, (int, float)) and not isinstance(v, bool):
                    out[k] = v + _delta
        elif mode == "none_nan":
            cands = [k for k in keys if not _is_id_key(k)] or keys
            target = cands[idx_seed % len(cands)]
            out[target] = None
        elif mode == "dirty_text":
            cands = [k for k in keys if isinstance(out[k], str) and not _is_id_key(k)]
            if not cands:
                cands = [k for k in keys if isinstance(out[k], str)]
            if cands:
                target = cands[idx_seed % len(cands)]
                s = out[target]
                if _dirty_v == 0:
                    out[target] = "  " + s.lower() + "  "
                elif _dirty_v == 1:
                    out[target] = " " + s.upper() + " "
                else:
                    out[target] = "  " + s[:1].upper() + s[1:].lower() + "  "
        elif mode == "extreme_outlier":
            cands = [k for k in keys if isinstance(out[k], (int, float)) and not isinstance(out[k], bool) and not _is_id_key(k)]
            if not cands:
                cands = [k for k in keys if isinstance(out[k], (int, float)) and not isinstance(out[k], bool)]
            if cands:
                target = cands[idx_seed % len(cands)]
                val = out[target]
                out[target] = (abs(val) + 1000) * _outlier_f
        return out

    def _mutate_df(name, df, mode):
        import pandas as _bt_pd
        n = len(df)
        if mode == "empty_input":
            _g[name] = df.iloc[0:0].copy()
            return
        if n == 0:
            return
        row_idx = _seed % n
        if mode in ("extra_rows", "duplicate_keys", "fanout"):
            extra = df.iloc[[row_idx]].copy()
            if mode == "extra_rows":
                for c in extra.columns:
                    val = extra[c].iloc[0]
                    if _is_id_key(c):
                        if isinstance(val, str):
                            extra[c] = f"{val}_{_tag}"
                        elif _bt_pd.api.types.is_numeric_dtype(extra[c]):
                            extra[c] = val + _delta + 100
                    elif _bt_pd.api.types.is_numeric_dtype(extra[c]) and not _bt_pd.api.types.is_bool_dtype(extra[c]):
                        extra[c] = val + _delta
            _g[name] = _bt_pd.concat([df, extra], ignore_index=True)
        elif mode == "none_nan":
            df_copy = df.copy()
            pref = [c for c in _nullable.get(name, []) if c in df_copy.columns]
            cands = pref or [c for c in df_copy.columns if not _is_id_key(c)] or list(df_copy.columns)
            col = cands[_seed % len(cands)]
            col_pos = list(df_copy.columns).index(col)
            if _bt_pd.api.types.is_integer_dtype(df_copy[col].dtype):
                df_copy[col] = df_copy[col].astype("float64")
            if _bt_pd.api.types.is_float_dtype(df_copy[col].dtype):
                df_copy.iat[row_idx, col_pos] = float("nan")
            else:
                df_copy.iat[row_idx, col_pos] = None
            _g[name] = df_copy
        elif mode == "dirty_text":
            df_copy = df.copy()
            str_cols = [c for c in df_copy.columns if (_bt_pd.api.types.is_string_dtype(df_copy[c].dtype) or df_copy[c].dtype == object) and not _is_id_key(c)]
            if not str_cols:
                str_cols = [c for c in df_copy.columns if _bt_pd.api.types.is_string_dtype(df_copy[c].dtype) or df_copy[c].dtype == object]
            if str_cols:
                col = str_cols[_seed % len(str_cols)]
                col_pos = list(df_copy.columns).index(col)
                cur = df_copy.iat[row_idx, col_pos]
                if isinstance(cur, str):
                    if _dirty_v == 0:
                        df_copy.iat[row_idx, col_pos] = "  " + cur.lower() + "  "
                    elif _dirty_v == 1:
                        df_copy.iat[row_idx, col_pos] = " " + cur.upper() + " "
                    else:
                        df_copy.iat[row_idx, col_pos] = "  " + cur[:1].upper() + cur[1:].lower() + "  "
            _g[name] = df_copy
        elif mode == "extreme_outlier":
            df_copy = df.copy()
            num_cols = [c for c in df_copy.columns if _bt_pd.api.types.is_numeric_dtype(df_copy[c].dtype) and not _bt_pd.api.types.is_bool_dtype(df_copy[c].dtype) and not _is_id_key(c)]
            if not num_cols:
                num_cols = [c for c in df_copy.columns if _bt_pd.api.types.is_numeric_dtype(df_copy[c].dtype) and not _bt_pd.api.types.is_bool_dtype(df_copy[c].dtype)]
            if num_cols:
                col = num_cols[_seed % len(num_cols)]
                col_pos = list(df_copy.columns).index(col)
                cur = df_copy.iat[row_idx, col_pos]
                if _bt_pd.notna(cur):
                    df_copy.iat[row_idx, col_pos] = (abs(cur) + 1000) * _outlier_f
            _g[name] = df_copy
        elif mode == "shuffle_order" and n >= 2:
            perm = list(range(n))
            st = _seed
            for i in range(n - 1, 0, -1):
                st = _next_int(st)
                j = st % (i + 1)
                perm[i], perm[j] = perm[j], perm[i]
            if perm[0] == 0 or perm == list(range(n)):
                perm = perm[1:] + perm[:1]
            _g[name] = df.iloc[perm].reset_index(drop=True)

    df_targets = [t for t in _tables if t in _g and _is_df(_g[t])]
    if _kind == "fanout":
        fan_dfs = [t for t in df_targets if t in _fact_tables] if _fact_tables else (df_targets[1:] if len(df_targets) > 1 else df_targets)
        for t in fan_dfs:
            _mutate_df(t, _g[t], "fanout")
    else:
        for t in df_targets:
            _mutate_df(t, _g[t], _kind)

    list_vars = [v for v in _vars if v in _g and isinstance(_g[v], list)]
    dict_vars = [v for v in _vars if v in _g and isinstance(_g[v], dict)]
    df_extra_vars = [v for v in _vars if v in _g and _is_df(_g[v])]
    for v in df_extra_vars:
        _mutate_df(v, _g[v], _kind)

    target_lists = (list_vars[1:] if len(list_vars) > 1 else list_vars) if _kind == "fanout" else list_vars
    for vname in target_lists:
        lst = _g[vname]
        if _kind == "empty_input":
            lst.clear()
            continue
        if len(lst) == 0:
            continue
        idx = _seed % len(lst)
        if _kind in ("extra_rows", "duplicate_keys", "fanout"):
            item = _bt_copy.deepcopy(lst[idx])
            if _kind == "extra_rows":
                if isinstance(item, dict):
                    item = _mutate_dict_row(item, "extra_rows", _seed)
                elif isinstance(item, (int, float)) and not isinstance(item, bool):
                    item = item + _delta
                elif isinstance(item, str):
                    item = f"{item}_{_tag}"
            lst.append(item)
        elif _kind == "none_nan":
            if isinstance(lst[idx], dict):
                lst[idx] = _mutate_dict_row(lst[idx], "none_nan", _seed)
            else:
                lst[idx] = None
        elif _kind == "dirty_text":
            if isinstance(lst[idx], dict):
                lst[idx] = _mutate_dict_row(lst[idx], "dirty_text", _seed)
            elif isinstance(lst[idx], str):
                s = lst[idx]
                lst[idx] = "  " + s.lower() + "  " if _dirty_v == 0 else (" " + s.upper() + " ")
        elif _kind == "extreme_outlier":
            if isinstance(lst[idx], dict):
                lst[idx] = _mutate_dict_row(lst[idx], "extreme_outlier", _seed)
            elif isinstance(lst[idx], (int, float)) and not isinstance(lst[idx], bool):
                lst[idx] = (abs(lst[idx]) + 1000) * _outlier_f
        elif _kind == "shuffle_order" and len(lst) >= 2:
            n = len(lst)
            perm = list(range(n))
            st = _seed
            for i in range(n - 1, 0, -1):
                st = _next_int(st)
                j = st % (i + 1)
                perm[i], perm[j] = perm[j], perm[i]
            if perm[0] == 0 or perm == list(range(n)):
                perm = perm[1:] + perm[:1]
            lst[:] = [lst[i] for i in perm]

    for vname in dict_vars:
        d = _g[vname]
        if _kind == "empty_input":
            d.clear()
        elif len(d) == 0:
            continue
        elif _kind == "extra_rows":
            first_key = next(iter(d.keys()))
            val = _bt_copy.deepcopy(d[first_key])
            if isinstance(val, (int, float)) and not isinstance(val, bool):
                val = val + _delta
            d[f"extra_{_tag}"] = val
        elif _kind == "none_nan":
            keys = list(d.keys())
            d[keys[_seed % len(keys)]] = None
        elif _kind == "dirty_text":
            str_keys = [k for k, v in d.items() if isinstance(v, str)]
            if str_keys:
                k = str_keys[_seed % len(str_keys)]
                d[k] = "  " + d[k].lower() + "  "
        elif _kind == "extreme_outlier":
            num_keys = [k for k, v in d.items() if isinstance(v, (int, float)) and not isinstance(v, bool)]
            if num_keys:
                k = num_keys[_seed % len(num_keys)]
                d[k] = (abs(d[k]) + 1000) * _outlier_f
        elif _kind == "shuffle_order" and len(d) >= 2:
            keys = list(d.keys())
            n = len(keys)
            perm = list(range(n))
            st = _seed
            for i in range(n - 1, 0, -1):
                st = _next_int(st)
                j = st % (i + 1)
                perm[i], perm[j] = perm[j], perm[i]
            if perm == list(range(n)):
                perm = perm[1:] + perm[:1]
            rebuilt = {keys[i]: d[keys[i]] for i in perm}
            d.clear()
            d.update(rebuilt)

_bt_apply_seed()
del _bt_apply_seed
`.trim();
}

/**
 * Deterministically synthesizes Python `SeedMutation[]` entries from `dataset` metadata.
 */
export function buildSeedMutations(
  dataset: DatasetSpec,
  kinds: SeedKind[],
  seed: string,
): SeedMutation[] {
  const rng = mulberry32(hashSeed(seed));
  return kinds.map((kind, idx) => {
    const mutationTag = Math.floor(rng() * 0xffffffff).toString(16);
    const setupCode = buildPythonMutationScript(kind, dataset, rng);
    return {
      id: `${dataset.id}:${kind}:${idx}:${mutationTag}`,
      kind,
      setupCode,
    };
  });
}
