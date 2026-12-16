/**
 * Embedded CPython 3.12+ sandbox harness executed inside the Pyodide worker.
 * Handles AST security guards, `CodeShape` extraction, isolated namespace execution/forking,
 * `sys.settrace` Execution X-Ray, and Big-O benchmarking.
 */
export const BARTHON_HARNESS_PY = String.raw`
import ast
import builtins
import contextlib
import copy
import io
import json
import math
import operator as _real_operator
import os
import posixpath
import sys
import time
import traceback
import types

_SANDBOX_ROOT = "/sandbox"
_MAX_DF_FETCH_ROWS = 5000
_MAX_TRACE_STEPS = 100000
_MAX_LOOP_STEPS = 100000

_BLOCKED_MODULES = frozenset({
    "js",
    "pyodide",
    "pyodide_js",
    "micropip",
    "subprocess",
    "socket",
    "urllib",
    "http",
    "ctypes",
    "ftplib",
    "smtplib",
    "poplib",
    "imaplib",
    "telnetlib",
    "xmlrpc",
    "multiprocessing",
    "pty",
    "fcntl",
    "resource",
    "signal",
    "importlib",
    "builtins",
    "posix",
    "nt",
    "webbrowser",
    "shutil",
    "sys",
    "_io",
    "inspect",
    "pathlib",
    "tempfile",
    "glob",
    "zipfile",
    "tarfile",
    "sqlite3",
    "linecache",
    "runpy",
    "code",
    "pdb",
    "marshal",
    "pickle",
})

_BLOCKED_OS_ATTRS = frozenset({
    "system",
    "popen",
    "execv",
    "execl",
    "execlp",
    "execvp",
    "execve",
    "execvpe",
    "spawnl",
    "spawnle",
    "spawnlp",
    "spawnv",
    "spawnve",
    "spawnvp",
    "fork",
    "forkpty",
    "kill",
    "killpg",
    "remove",
    "unlink",
    "rmdir",
    "removedirs",
    "rename",
    "replace",
    "chmod",
    "chown",
    "environ",
    "getenv",
    "putenv",
    "unsetenv",
})

_BLOCKED_DUNDER_ATTRS = frozenset({
    "__subclasses__",
    "__globals__",
    "__builtins__",
    "f_globals",
    "f_builtins",
})

_BLOCKED_CALLS = frozenset({
    "__import__",
    "eval",
    "exec",
    "compile",
    "breakpoint",
})

_SHADOWABLE_BUILTINS = frozenset({
    "abs", "all", "any", "bool", "dict", "enumerate", "filter", "float",
    "format", "id", "input", "int", "isinstance", "len", "list", "map",
    "max", "min", "next", "object", "open", "pow", "print", "range",
    "repr", "reversed", "round", "set", "sorted", "str", "sum", "tuple",
    "type", "zip",
})


class BarthonBlockedError(PermissionError):
    pass


class _TraceLimitReached(BaseException):
    pass


def _is_sandbox_path(raw_path: str) -> bool:
    s = str(raw_path)
    if posixpath.isabs(s):
        norm = posixpath.normpath(s)
    else:
        norm = posixpath.normpath(posixpath.join(_SANDBOX_ROOT, s))
    return norm == _SANDBOX_ROOT or norm.startswith(_SANDBOX_ROOT + "/")


def _safe_open(file, mode="r", *args, **kwargs):
    if isinstance(file, int):
        raise BarthonBlockedError("BLOCKED_PATH:file_descriptor_not_allowed")
    path_str = os.fspath(file) if hasattr(os, "fspath") else str(file)
    if not _is_sandbox_path(path_str):
        raise BarthonBlockedError(f"BLOCKED_PATH:{path_str}")
    norm = posixpath.normpath(path_str) if posixpath.isabs(path_str) else posixpath.normpath(posixpath.join(_SANDBOX_ROOT, path_str))
    return builtins.open(norm, mode, *args, **kwargs)


class _SafeOsPathProxy:
    sep = "/"
    join = staticmethod(posixpath.join)
    normpath = staticmethod(posixpath.normpath)
    basename = staticmethod(posixpath.basename)
    dirname = staticmethod(posixpath.dirname)
    splitext = staticmethod(posixpath.splitext)
    split = staticmethod(posixpath.split)
    isabs = staticmethod(posixpath.isabs)
    commonpath = staticmethod(posixpath.commonpath)

    def __getattr__(self, name):
        raise BarthonBlockedError(f"BLOCKED_OS_PATH:{name}")


_SAFE_OS_PATH_PROXY = _SafeOsPathProxy()


def _make_safe_os():
    safe_os = types.SimpleNamespace(
        path=_SAFE_OS_PATH_PROXY,
        sep="/",
        linesep="\n",
        curdir=".",
        pardir="..",
        getcwd=lambda: _SANDBOX_ROOT,
        listdir=lambda p=_SANDBOX_ROOT: os.listdir(p) if _is_sandbox_path(p) else (_ for _ in ()).throw(BarthonBlockedError("BLOCKED_PATH")),
        makedirs=lambda p, exist_ok=False: os.makedirs(p, exist_ok=exist_ok) if _is_sandbox_path(p) else (_ for _ in ()).throw(BarthonBlockedError("BLOCKED_PATH")),
    )
    return safe_os


_SAFE_OS_PROXY = _make_safe_os()

_SAFE_IO_EXPORTS = frozenset({
    "StringIO",
    "BytesIO",
    "TextIOBase",
    "BufferedIOBase",
    "IOBase",
})


class _SafeIoProxy:
    StringIO = io.StringIO
    BytesIO = io.BytesIO
    TextIOBase = io.TextIOBase
    BufferedIOBase = io.BufferedIOBase
    IOBase = io.IOBase

    def __getattr__(self, name):
        raise BarthonBlockedError(f"BLOCKED_IO:{name}")


_SAFE_IO_PROXY = _SafeIoProxy()


def _check_attr_name(name: str):
    s = str(name)
    for part in s.split("."):
        if part.startswith("_") or part in _BLOCKED_DUNDER_ATTRS or part in _BLOCKED_OS_ATTRS:
            raise BarthonBlockedError("BLOCKED: restricted attribute")


def _safe_attrgetter(*attrs):
    for attr in attrs:
        _check_attr_name(attr)
    return _real_operator.attrgetter(*attrs)


def _safe_methodcaller(name, *args, **kwargs):
    _check_attr_name(name)
    return _real_operator.methodcaller(name, *args, **kwargs)


def _make_safe_operator():
    ns = {}
    for name in dir(_real_operator):
        if name.startswith("_") or name in ("attrgetter", "methodcaller"):
            continue
        ns[name] = getattr(_real_operator, name)
    ns["attrgetter"] = _safe_attrgetter
    ns["methodcaller"] = _safe_methodcaller
    return types.SimpleNamespace(**ns)


_SAFE_OPERATOR_PROXY = _make_safe_operator()


def _safe_getattr(obj, name, *default):
    s = str(name)
    if s.startswith("__") or s in _BLOCKED_DUNDER_ATTRS or s in _BLOCKED_OS_ATTRS:
        raise BarthonBlockedError("BLOCKED: restricted attribute")
    if len(default) > 0:
        return builtins.getattr(obj, name, default[0])
    return builtins.getattr(obj, name)


def _safe_hasattr(obj, name):
    s = str(name)
    if s.startswith("__") or s in _BLOCKED_DUNDER_ATTRS or s in _BLOCKED_OS_ATTRS:
        raise BarthonBlockedError("BLOCKED: restricted attribute")
    return builtins.hasattr(obj, name)


def _safe_setattr(obj, name, value):
    s = str(name)
    if s.startswith("__") or s in _BLOCKED_DUNDER_ATTRS or s in _BLOCKED_OS_ATTRS:
        raise BarthonBlockedError("BLOCKED: restricted attribute")
    return builtins.setattr(obj, name, value)


def _safe_delattr(obj, name):
    s = str(name)
    if s.startswith("__") or s in _BLOCKED_DUNDER_ATTRS or s in _BLOCKED_OS_ATTRS:
        raise BarthonBlockedError("BLOCKED: restricted attribute")
    return builtins.delattr(obj, name)


def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = str(name).split(".")[0]
    if root in _BLOCKED_MODULES:
        raise BarthonBlockedError(f"BLOCKED_IMPORT:{name}")
    if root == "os":
        if name != "os" and name != "os.path":
            raise BarthonBlockedError(f"BLOCKED_OS:{name}")
        if fromlist:
            for item in fromlist:
                if item == "*" or item in _BLOCKED_OS_ATTRS:
                    raise BarthonBlockedError(f"BLOCKED_OS:{item}")
        if name == "os.path":
            return _SAFE_OS_PATH_PROXY
        return _SAFE_OS_PROXY
    if root == "io":
        if fromlist:
            for item in fromlist:
                if item not in _SAFE_IO_EXPORTS:
                    raise BarthonBlockedError(f"BLOCKED_IO:{item}")
        return _SAFE_IO_PROXY
    if root == "operator":
        if fromlist:
            for item in fromlist:
                if item == "*" or item.startswith("_"):
                    raise BarthonBlockedError(f"BLOCKED_OPERATOR:{item}")
        return _SAFE_OPERATOR_PROXY
    return builtins.__import__(name, globals, locals, fromlist, level)


def _build_sandbox_builtins():
    b = dict(vars(builtins))
    for blocked in ("eval", "exec", "compile", "breakpoint", "exit", "quit"):
        b.pop(blocked, None)
    b["__import__"] = _safe_import
    b["open"] = _safe_open
    b["getattr"] = _safe_getattr
    b["hasattr"] = _safe_hasattr
    b["setattr"] = _safe_setattr
    b["delattr"] = _safe_delattr
    return b


_SANDBOX_BUILTINS = _build_sandbox_builtins()


def _empty_shape(parse_failed: bool, line_count: int):
    return {
        "parseFailed": parse_failed,
        "hasFunctionDef": False,
        "functionNames": [],
        "hasClassDef": False,
        "hasComprehension": False,
        "hasGenerator": False,
        "hasDecorator": False,
        "hasTryExcept": False,
        "hasBareExcept": False,
        "hasMutableDefault": False,
        "hasEqNone": False,
        "hasNanEquality": False,
        "hasRangeLen": False,
        "shadowedBuiltins": [],
        "usesIterrows": False,
        "usesPandas": False,
        "usesNumpy": False,
        "imports": [],
        "calls": [],
        "maxIfDepth": 0,
        "onlyConstants": False,
        "constants": [],
        "lineCount": line_count,
    }


def _is_nan_expr(node) -> bool:
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name) and node.func.id == "float" and len(node.args) == 1:
            arg = node.args[0]
            if isinstance(arg, ast.Constant) and isinstance(arg.value, str) and arg.value.lower() == "nan":
                return True
    if isinstance(node, ast.Attribute) and node.attr == "nan":
        if isinstance(node.value, ast.Name) and node.value.id in ("math", "np", "numpy"):
            return True
    return False


def _is_mutable_default_expr(node) -> bool:
    if node is None:
        return False
    if isinstance(node, (ast.List, ast.Dict, ast.Set)):
        return True
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in ("list", "dict", "set"):
        return True
    return False


def _call_target_name(node: ast.Call):
    fn = node.func
    if isinstance(fn, ast.Name):
        return fn.id
    if isinstance(fn, ast.Attribute):
        if isinstance(fn.value, ast.Name):
            return f"{fn.value.id}.{fn.attr}"
        return fn.attr
    return None


def _compute_max_if_depth(stmts, depth=0) -> int:
    best = depth
    for stmt in stmts:
        if isinstance(stmt, ast.If):
            cur = stmt
            while cur is not None:
                best = max(best, _compute_max_if_depth(cur.body, depth + 1))
                if (
                    len(cur.orelse) == 1
                    and isinstance(cur.orelse[0], ast.If)
                    and cur.orelse[0].col_offset == cur.col_offset
                ):
                    cur = cur.orelse[0]
                else:
                    if cur.orelse:
                        best = max(best, _compute_max_if_depth(cur.orelse, depth + 1))
                    cur = None
        else:
            for attr in ("body", "orelse", "finalbody"):
                sub = getattr(stmt, attr, None)
                if isinstance(sub, list):
                    best = max(best, _compute_max_if_depth(sub, depth))
            handlers = getattr(stmt, "handlers", None)
            if isinstance(handlers, list):
                for h in handlers:
                    best = max(best, _compute_max_if_depth(h.body, depth))
    return best


def _collect_assigned_names(target, out: list):
    if isinstance(target, ast.Name):
        out.append(target.id)
    elif isinstance(target, (ast.Tuple, ast.List)):
        for elt in target.elts:
            _collect_assigned_names(elt, out)
    elif isinstance(target, ast.Starred):
        _collect_assigned_names(target.value, out)


def _check_only_constants(tree: ast.Module) -> bool:
    stmts = [s for s in tree.body if not isinstance(s, ast.Pass)]
    if not stmts:
        return False
    for node in ast.walk(tree):
        if isinstance(node, (
            ast.For, ast.AsyncFor, ast.While, ast.If, ast.FunctionDef, ast.AsyncFunctionDef,
            ast.ClassDef, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp,
            ast.Import, ast.ImportFrom, ast.Attribute, ast.Subscript, ast.Lambda, ast.Try,
        )):
            return False
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load):
            if node.id != "print":
                return False
        if isinstance(node, ast.Call):
            if not (isinstance(node.func, ast.Name) and node.func.id == "print"):
                return False
    return True


def _analyze_ast(code: str):
    line_count = len(code.splitlines()) if code else 0
    if code and not code.endswith("\n") and line_count == 0:
        line_count = 1
    try:
        tree = ast.parse(code, "<barthon_user>", "exec")
    except SyntaxError:
        return {"allowed": True, "shape": _empty_shape(True, line_count)}

    reason = None
    shape = _empty_shape(False, line_count)
    imports_seen = []
    calls_seen = []
    fn_names = []
    shadowed = []
    constants = []

    def add_unique(lst, item):
        if item not in lst:
            lst.append(item)

    def check_shadow(name: str):
        if name in _SHADOWABLE_BUILTINS:
            add_unique(shadowed, name)

    for node in ast.walk(tree):
        if reason is None:
            if isinstance(node, ast.Import):
                for alias in node.names:
                    root = alias.name.split(".")[0]
                    if root in _BLOCKED_MODULES:
                        reason = f"BLOCKED_IMPORT:{alias.name}"
                        break
            elif isinstance(node, ast.ImportFrom):
                mod = node.module or ""
                root = mod.split(".")[0]
                if root in _BLOCKED_MODULES:
                    reason = f"BLOCKED_IMPORT:{mod}"
                elif root == "os":
                    for alias in node.names:
                        if alias.name == "*" or alias.name in _BLOCKED_OS_ATTRS:
                            reason = f"BLOCKED_OS:{alias.name}"
                            break
                elif root == "io":
                    for alias in node.names:
                        if alias.name not in _SAFE_IO_EXPORTS:
                            reason = f"BLOCKED_IO:{alias.name}"
                            break
                elif root == "operator":
                    for alias in node.names:
                        if alias.name == "*" or alias.name.startswith("_"):
                            reason = f"BLOCKED_OPERATOR:{alias.name}"
                            break
            elif isinstance(node, ast.Attribute):
                if node.attr in _BLOCKED_DUNDER_ATTRS:
                    reason = f"BLOCKED_ATTR:{node.attr}"
                elif isinstance(node.value, ast.Name) and node.value.id == "os" and node.attr in _BLOCKED_OS_ATTRS:
                    reason = f"BLOCKED_OS:{node.attr}"
                elif isinstance(node.value, ast.Name) and node.value.id == "io" and node.attr not in _SAFE_IO_EXPORTS:
                    reason = f"BLOCKED_IO:{node.attr}"
                elif (
                    isinstance(node.value, ast.Attribute)
                    and isinstance(node.value.value, ast.Name)
                    and node.value.value.id == "os"
                    and node.value.attr == "path"
                    and node.attr == "os"
                ):
                    reason = "BLOCKED_OS:path.os"
            elif isinstance(node, ast.Call):
                if isinstance(node.func, ast.Name):
                    if node.func.id in _BLOCKED_CALLS:
                        reason = f"BLOCKED_CALL:{node.func.id}"
                    elif node.func.id in ("getattr", "hasattr", "setattr", "delattr") and len(node.args) >= 2:
                        attr_arg = node.args[1]
                        if isinstance(attr_arg, ast.Constant) and isinstance(attr_arg.value, str):
                            av = attr_arg.value
                            if av.startswith("__") or av in _BLOCKED_DUNDER_ATTRS or av in _BLOCKED_OS_ATTRS:
                                reason = f"BLOCKED_ATTR:{av}"
                    elif node.func.id == "open":
                        target_arg = node.args[0] if node.args else None
                        if target_arg is None:
                            for kw in node.keywords:
                                if kw.arg == "file":
                                    target_arg = kw.value
                                    break
                        if isinstance(target_arg, ast.Constant) and isinstance(target_arg.value, str):
                            if not _is_sandbox_path(target_arg.value):
                                reason = f"BLOCKED_PATH:{target_arg.value}"

        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            shape["hasFunctionDef"] = True
            fn_names.append(node.name)
            check_shadow(node.name)
            if node.decorator_list:
                shape["hasDecorator"] = True
            all_args = list(node.args.posonlyargs) + list(node.args.args) + list(node.args.kwonlyargs)
            if node.args.vararg:
                all_args.append(node.args.vararg)
            if node.args.kwarg:
                all_args.append(node.args.kwarg)
            for a in all_args:
                check_shadow(a.arg)
            for d in list(node.args.defaults) + list(node.args.kw_defaults):
                if _is_mutable_default_expr(d):
                    shape["hasMutableDefault"] = True
        elif isinstance(node, ast.ClassDef):
            shape["hasClassDef"] = True
            check_shadow(node.name)
            if node.decorator_list:
                shape["hasDecorator"] = True
        elif isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp)):
            shape["hasComprehension"] = True
        elif isinstance(node, ast.GeneratorExp):
            shape["hasComprehension"] = True
            shape["hasGenerator"] = True
        elif isinstance(node, (ast.Yield, ast.YieldFrom)):
            shape["hasGenerator"] = True
        elif isinstance(node, ast.Try) or (hasattr(ast, "TryStar") and isinstance(node, ast.TryStar)):
            shape["hasTryExcept"] = True
        elif isinstance(node, ast.ExceptHandler):
            if node.type is None:
                shape["hasBareExcept"] = True
            if node.name:
                check_shadow(node.name)
        elif isinstance(node, ast.Assign):
            names = []
            for t in node.targets:
                _collect_assigned_names(t, names)
            for nm in names:
                check_shadow(nm)
        elif isinstance(node, (ast.AugAssign, ast.AnnAssign)):
            names = []
            _collect_assigned_names(node.target, names)
            for nm in names:
                check_shadow(nm)
        elif isinstance(node, (ast.For, ast.AsyncFor)):
            names = []
            _collect_assigned_names(node.target, names)
            for nm in names:
                check_shadow(nm)
        elif isinstance(node, ast.Import):
            for alias in node.names:
                add_unique(imports_seen, alias.name)
                if alias.asname:
                    check_shadow(alias.asname)
                else:
                    check_shadow(alias.name.split(".")[0])
                root = alias.name.split(".")[0]
                if root == "pandas":
                    shape["usesPandas"] = True
                elif root == "numpy":
                    shape["usesNumpy"] = True
        elif isinstance(node, ast.ImportFrom):
            if node.module:
                add_unique(imports_seen, node.module)
                root = node.module.split(".")[0]
                if root == "pandas":
                    shape["usesPandas"] = True
                elif root == "numpy":
                    shape["usesNumpy"] = True
            for alias in node.names:
                check_shadow(alias.asname or alias.name)
        elif isinstance(node, ast.Compare):
            is_eq_cmp = any(isinstance(op, (ast.Eq, ast.NotEq)) for op in node.ops)
            if is_eq_cmp:
                sides = [node.left] + list(node.comparators)
                for s in sides:
                    if isinstance(s, ast.Constant) and s.value is None:
                        shape["hasEqNone"] = True
                    if _is_nan_expr(s):
                        shape["hasNanEquality"] = True
        elif isinstance(node, ast.Call):
            target_name = _call_target_name(node)
            if target_name:
                add_unique(calls_seen, target_name)
            if isinstance(node.func, ast.Name) and node.func.id == "range":
                for arg in node.args:
                    if isinstance(arg, ast.Call) and isinstance(arg.func, ast.Name) and arg.func.id == "len":
                        shape["hasRangeLen"] = True
        elif isinstance(node, ast.Attribute):
            if node.attr == "iterrows":
                shape["usesIterrows"] = True
            if isinstance(node.value, ast.Name):
                if node.value.id in ("pd", "pandas"):
                    shape["usesPandas"] = True
                elif node.value.id in ("np", "numpy"):
                    shape["usesNumpy"] = True
        elif isinstance(node, ast.Constant):
            v = node.value
            if isinstance(v, (bool, int, float, str)) and len(constants) < 50:
                if not (isinstance(v, float) and (math.isnan(v) or math.isinf(v))):
                    if v not in constants:
                        constants.append(v)

    shape["functionNames"] = fn_names
    shape["shadowedBuiltins"] = shadowed
    shape["imports"] = imports_seen
    shape["calls"] = calls_seen
    shape["maxIfDepth"] = _compute_max_if_depth(tree.body)
    shape["onlyConstants"] = _check_only_constants(tree)
    shape["constants"] = constants

    out = {"allowed": reason is None, "shape": shape}
    if reason is not None:
        out["reason"] = reason
    return out


def _is_dataframe(obj) -> bool:
    pd_mod = sys.modules.get("pandas")
    if pd_mod is None:
        return False
    return isinstance(obj, pd_mod.DataFrame)


def _to_json_safe(val, depth=0):
    if depth > 6:
        return repr(val)
    if val is None or isinstance(val, (bool, str)):
        return val
    if isinstance(val, int):
        return val
    if isinstance(val, float):
        if math.isnan(val) or math.isinf(val):
            return None
        return val
    np_mod = sys.modules.get("numpy")
    if np_mod is not None:
        if isinstance(val, np_mod.integer):
            return int(val)
        if isinstance(val, np_mod.floating):
            f = float(val)
            return None if (math.isnan(f) or math.isinf(f)) else f
        if isinstance(val, np_mod.bool_):
            return bool(val)
        if isinstance(val, np_mod.ndarray):
            return [_to_json_safe(x, depth + 1) for x in val.tolist()[:200]]
    pd_mod = sys.modules.get("pandas")
    if pd_mod is not None:
        if val is pd_mod.NA or val is pd_mod.NaT:
            return None
        if isinstance(val, pd_mod.Series):
            return [_to_json_safe(x, depth + 1) for x in val.tolist()[:200]]
        if isinstance(val, pd_mod.DataFrame):
            return _serialize_dataframe(val, 50)
    if isinstance(val, (list, tuple)):
        return [_to_json_safe(x, depth + 1) for x in val[:200]]
    if isinstance(val, dict):
        out = {}
        for idx, (k, v) in enumerate(val.items()):
            if idx >= 200:
                break
            out[str(k)] = _to_json_safe(v, depth + 1)
        return out
    if isinstance(val, set):
        return [_to_json_safe(x, depth + 1) for x in list(val)[:200]]
    if hasattr(val, "isoformat"):
        try:
            return val.isoformat()
        except Exception:
            pass
    return repr(val)


def _serialize_dataframe(df, max_rows=1000):
    limit = max(1, min(int(max_rows), _MAX_DF_FETCH_ROWS))
    total_rows = int(len(df))
    truncated = total_rows > limit
    head = df.iloc[:limit]
    columns = [str(c) for c in head.columns.tolist()]
    dtypes = {str(c): str(dt) for c, dt in zip(head.columns.tolist(), head.dtypes.tolist())}
    rows = []
    for rec in head.to_dict(orient="records"):
        rows.append({str(k): _to_json_safe(v) for k, v in rec.items()})
    return {
        "columns": columns,
        "dtypes": dtypes,
        "rows": rows,
        "totalRows": total_rows,
        "truncated": truncated,
    }


def _safe_repr(val, max_len=140) -> str:
    try:
        r = repr(val)
    except Exception:
        r = f"<{type(val).__name__}>"
    if len(r) > max_len:
        return r[: max_len - 3] + "..."
    return r


def _summarize_locals(ns: dict) -> list:
    summaries = []
    for name, val in ns.items():
        if name.startswith("_") or name == "__builtins__":
            continue
        if isinstance(val, types.ModuleType):
            continue
        size = None
        if isinstance(val, (str, bytes, list, tuple, dict, set, frozenset)) or _is_dataframe(val):
            try:
                size = int(len(val))
            except Exception:
                size = None
        entry = {
            "name": str(name),
            "typeName": type(val).__name__,
            "repr": _safe_repr(val),
            "id": str(id(val)),
        }
        if size is not None:
            entry["size"] = size
        summaries.append(entry)
    return summaries


def _clone_ns(ns: dict) -> dict:
    cloned = {}
    memo = {}
    for k, v in ns.items():
        if k == "__builtins__" or str(k).startswith("_barthon_"):
            continue
        if isinstance(v, (types.ModuleType, types.FunctionType, type)):
            cloned[k] = v
            continue
        try:
            cloned[k] = copy.deepcopy(v, memo)
        except Exception:
            cloned[k] = v
    cloned["__builtins__"] = _SANDBOX_BUILTINS
    return cloned


_base_ns = {}
_active_ns = {"__builtins__": _SANDBOX_BUILTINS}
_forks = {}


def barthon_init():
    os.makedirs(_SANDBOX_ROOT, exist_ok=True)
    os.chdir(_SANDBOX_ROOT)
    _base_ns.clear()
    _active_ns.clear()
    _active_ns["__builtins__"] = _SANDBOX_BUILTINS
    _forks.clear()
    return "ok"


def barthon_analyze(code: str) -> str:
    return json.dumps(_analyze_ast(code), allow_nan=False)


def barthon_reset(setup_code: str, mutation_code: str = "") -> str:
    os.makedirs(_SANDBOX_ROOT, exist_ok=True)
    os.chdir(_SANDBOX_ROOT)
    _base_ns.clear()
    exec_ns = {"__builtins__": vars(builtins)}
    if setup_code and setup_code.strip():
        exec(compile(setup_code, "<barthon_setup>", "exec"), exec_ns)
    if mutation_code and mutation_code.strip():
        exec(compile(mutation_code, "<barthon_mutation>", "exec"), exec_ns)
    for k, v in exec_ns.items():
        if k != "__builtins__":
            _base_ns[k] = v
    _active_ns.clear()
    _active_ns.update(_clone_ns(_base_ns))
    return "ok"


def barthon_create_fork(
    fork_id: str,
    source: str = "active",
    mutation_code: str = "",
    replay_writes=None,
    base_setup_code: str = "",
    base_mutation_code: str = "",
) -> str:
    if source == "active":
        base = _active_ns
    elif source == "base":
        base = _base_ns
    elif source == "empty":
        base = {}
    elif source == "snapshot":
        exec_ns = {"__builtins__": vars(builtins)}
        if base_setup_code and base_setup_code.strip():
            exec(compile(base_setup_code, "<barthon_setup>", "exec"), exec_ns)
        if base_mutation_code and base_mutation_code.strip():
            exec(compile(base_mutation_code, "<barthon_mutation>", "exec"), exec_ns)
        base = {k: v for k, v in exec_ns.items() if k != "__builtins__"}
    else:
        base = _forks[source]
    ns = _clone_ns(base)
    if replay_writes:
        for w in replay_writes:
            if w and str(w).strip():
                exec(compile(str(w), "<barthon_replay>", "exec"), ns)
    if mutation_code and mutation_code.strip():
        ns["__builtins__"] = vars(builtins)
        exec(compile(mutation_code, "<barthon_mutation>", "exec"), ns)
        ns["__builtins__"] = _SANDBOX_BUILTINS
    _forks[fork_id] = ns
    return "ok"


def barthon_drop_fork(fork_id: str) -> str:
    _forks.pop(fork_id, None)
    return "ok"


def _extract_user_error_location(exc: BaseException):
    tb_list = traceback.extract_tb(exc.__traceback__)
    lineno = None
    col_offset = None
    for frame in reversed(tb_list):
        if frame.filename == "<barthon_user>":
            lineno = frame.lineno
            col_offset = getattr(frame, "colno", None)
            break
    return lineno, col_offset


def _err_payload(code_str: str, err_type: str, msg: str, duration_ms: int, lineno=None, col_offset=None):
    err = {
        "code": code_str,
        "type": err_type,
        "message": msg,
    }
    if lineno is not None:
        err["lineno"] = int(lineno)
    if col_offset is not None:
        err["colOffset"] = int(col_offset)
    return json.dumps({"ok": False, "durationMs": duration_ms, "error": err}, allow_nan=False)


def barthon_run(code: str, target: str = "active", max_rows: int = 1000, expr_only: bool = False, count_ops: bool = True) -> str:
    t0 = time.perf_counter()
    target_ns = _active_ns if target == "active" else _forks.get(target)
    if target_ns is None:
        return _err_payload("RUNTIME", "KeyError", f"FORK_NOT_FOUND:{target}", 0)
    ns = _clone_ns(target_ns) if expr_only else target_ns

    analysis = _analyze_ast(code)
    if not analysis["allowed"]:
        duration_ms = int(round((time.perf_counter() - t0) * 1000))
        return _err_payload("BLOCKED", "BlockedPrimitiveError", analysis.get("reason", "BLOCKED"), duration_ms)

    try:
        tree = ast.parse(code, "<barthon_user>", "exec")
    except SyntaxError as exc:
        duration_ms = int(round((time.perf_counter() - t0) * 1000))
        return _err_payload("SYNTAX", type(exc).__name__, exc.msg or str(exc), duration_ms, exc.lineno, exc.offset)

    ns["__builtins__"] = _SANDBOX_BUILTINS
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    last_value = None
    has_expr_value = False
    assigned_df = None
    op_count = 0

    def _op_tracer(frame, event, arg):
        nonlocal op_count
        if frame.f_code.co_filename != "<barthon_user>":
            return None
        if event == "line":
            op_count += 1
            if op_count > _MAX_LOOP_STEPS:
                raise _TraceLimitReached()
        return _op_tracer

    prev_trace = sys.gettrace()
    try:
        with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
            if tree.body:
                if count_ops:
                    sys.settrace(_op_tracer)
                last_stmt = tree.body[-1]
                if isinstance(last_stmt, ast.Expr):
                    prefix = ast.Module(body=tree.body[:-1], type_ignores=[])
                    if prefix.body:
                        exec(compile(prefix, "<barthon_user>", "exec"), ns)
                    expr = ast.Expression(body=last_stmt.value)
                    last_value = eval(compile(expr, "<barthon_user>", "eval"), ns)
                    has_expr_value = True
                else:
                    exec(compile(tree, "<barthon_user>", "exec"), ns)
                    if isinstance(last_stmt, ast.Assign) and len(last_stmt.targets) == 1 and isinstance(last_stmt.targets[0], ast.Name):
                        candidate = ns.get(last_stmt.targets[0].id)
                        if _is_dataframe(candidate):
                            assigned_df = candidate
    except _TraceLimitReached:
        duration_ms = int(round((time.perf_counter() - t0) * 1000))
        return _err_payload("TIMEOUT", "StepLimitError", f"STEP_LIMIT:{_MAX_LOOP_STEPS}", duration_ms)
    except BarthonBlockedError as exc:
        duration_ms = int(round((time.perf_counter() - t0) * 1000))
        lineno, col_offset = _extract_user_error_location(exc)
        return _err_payload("BLOCKED", type(exc).__name__, str(exc), duration_ms, lineno, col_offset)
    except Exception as exc:
        duration_ms = int(round((time.perf_counter() - t0) * 1000))
        lineno, col_offset = _extract_user_error_location(exc)
        return _err_payload("RUNTIME", type(exc).__name__, str(exc), duration_ms, lineno, col_offset)
    finally:
        if count_ops:
            sys.settrace(prev_trace)

    duration_ms = int(round((time.perf_counter() - t0) * 1000))
    df_preview = None
    truncated = False
    value_json = None
    value_type = "NoneType"

    if has_expr_value:
        value_type = type(last_value).__name__
        if _is_dataframe(last_value):
            df_preview = _serialize_dataframe(last_value, max_rows)
            truncated = df_preview["truncated"]
            value_json = json.dumps(df_preview["rows"], allow_nan=False)
        elif last_value is not None:
            value_json = json.dumps(_to_json_safe(last_value), allow_nan=False, separators=(",", ":"))
    elif assigned_df is not None:
        df_preview = _serialize_dataframe(assigned_df, max_rows)
        truncated = df_preview["truncated"]

    result = {
        "ok": True,
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "valueJson": value_json,
        "valueType": value_type,
        "locals": _summarize_locals(ns),
        "opCount": op_count,
        "durationMs": duration_ms,
        "truncated": truncated,
    }
    if df_preview is not None:
        result["dataframe"] = df_preview
    return json.dumps(result, allow_nan=False)


def barthon_trace_xray(code: str, max_steps: int = 200) -> str:
    analysis = _analyze_ast(code)
    if not analysis["allowed"]:
        return json.dumps({
            "ok": False,
            "error": {"code": "BLOCKED", "type": "BlockedPrimitiveError", "message": analysis.get("reason", "BLOCKED")},
        }, allow_nan=False)

    try:
        compiled = compile(code, "<barthon_user>", "exec")
    except SyntaxError as exc:
        return json.dumps({
            "ok": False,
            "error": {
                "code": "SYNTAX",
                "type": type(exc).__name__,
                "message": exc.msg or str(exc),
                "lineno": exc.lineno,
                "colOffset": exc.offset,
            },
        }, allow_nan=False)

    cap = max(1, min(int(max_steps), _MAX_TRACE_STEPS))
    lines = code.splitlines()
    ns = _clone_ns(_active_ns)
    stdout_buf = io.StringIO()
    steps = []
    initial_module_reprs = {item["name"]: item["repr"] for item in _summarize_locals(ns)}
    prev_reprs_by_scope = {}
    prev_stdout_len = 0
    truncated = False

    def tracer(frame, event, arg):
        nonlocal prev_stdout_len, truncated
        if frame.f_code.co_filename != "<barthon_user>":
            return None
        if event not in ("line", "call", "return", "exception"):
            return tracer
        if len(steps) >= cap:
            truncated = True
            raise _TraceLimitReached()

        lineno = frame.f_lineno
        code_line = lines[lineno - 1] if 1 <= lineno <= len(lines) else ""
        scope_name = frame.f_code.co_name
        if scope_name == "<module>":
            scope_name = "module"
        local_dict = ns if frame.f_locals is ns else frame.f_locals
        cur_locals = _summarize_locals(local_dict)
        cur_reprs = {item["name"]: item["repr"] for item in cur_locals}
        frame_key = id(frame)
        if frame_key not in prev_reprs_by_scope:
            prev_reprs_by_scope[frame_key] = initial_module_reprs if scope_name == "module" else {}
        prev_reprs = prev_reprs_by_scope[frame_key]
        changed = [k for k, v in cur_reprs.items() if prev_reprs.get(k) != v]
        prev_reprs_by_scope[frame_key] = cur_reprs

        cur_out = stdout_buf.getvalue()
        stdout_delta = cur_out[prev_stdout_len:]
        prev_stdout_len = len(cur_out)

        step = {
            "stepIndex": len(steps),
            "line": lineno,
            "codeLine": code_line,
            "event": event,
            "scopeName": scope_name,
            "locals": cur_locals,
            "changedKeys": changed,
            "stdoutDelta": stdout_delta,
            "explanationKey": f"xray.{event}",
        }
        for name in changed:
            val = local_dict.get(name)
            if _is_dataframe(val):
                step["dataframePreview"] = _serialize_dataframe(val, 10)
                break
        steps.append(step)
        return tracer

    prev_trace = sys.gettrace()
    try:
        with contextlib.redirect_stdout(stdout_buf):
            sys.settrace(tracer)
            exec(compiled, ns)
    except _TraceLimitReached:
        truncated = True
    except BarthonBlockedError as exc:
        lineno, col_offset = _extract_user_error_location(exc)
        return json.dumps({
            "ok": False,
            "error": {"code": "BLOCKED", "type": type(exc).__name__, "message": str(exc), "lineno": lineno, "colOffset": col_offset},
        }, allow_nan=False)
    except Exception as exc:
        lineno, col_offset = _extract_user_error_location(exc)
        return json.dumps({
            "ok": False,
            "error": {"code": "RUNTIME", "type": type(exc).__name__, "message": str(exc), "lineno": lineno, "colOffset": col_offset},
        }, allow_nan=False)
    finally:
        sys.settrace(prev_trace)

    return json.dumps({"ok": True, "steps": steps, "truncated": truncated}, allow_nan=False)


def barthon_benchmark(setup_code: str, slow_code: str, fast_code: str, sizes: list) -> str:
    for part in (setup_code, slow_code, fast_code):
        if part and part.strip():
            analysis = _analyze_ast(part)
            if not analysis["allowed"]:
                return json.dumps({
                    "ok": False,
                    "error": {"code": "BLOCKED", "type": "BlockedPrimitiveError", "message": analysis.get("reason", "BLOCKED")},
                }, allow_nan=False)
    try:
        setup_c = compile(setup_code or "", "<barthon_bench_setup>", "exec")
        slow_c = compile(slow_code, "<barthon_bench_slow>", "exec")
        fast_c = compile(fast_code, "<barthon_bench_fast>", "exec")
    except SyntaxError as exc:
        return json.dumps({
            "ok": False,
            "error": {
                "code": "SYNTAX",
                "type": type(exc).__name__,
                "message": exc.msg or str(exc),
                "lineno": exc.lineno,
                "colOffset": exc.offset,
            },
        }, allow_nan=False)

    points = []
    try:
        for size in sizes:
            ns_slow = {"__builtins__": _SANDBOX_BUILTINS, "n": int(size)}
            exec(setup_c, ns_slow)
            with contextlib.redirect_stdout(io.StringIO()):
                t0 = time.perf_counter()
                exec(slow_c, ns_slow)
                slow_ms = (time.perf_counter() - t0) * 1000.0

            ns_fast = {"__builtins__": _SANDBOX_BUILTINS, "n": int(size)}
            exec(setup_c, ns_fast)
            with contextlib.redirect_stdout(io.StringIO()):
                t1 = time.perf_counter()
                exec(fast_c, ns_fast)
                fast_ms = (time.perf_counter() - t1) * 1000.0

            points.append({
                "size": int(size),
                "slowMs": round(slow_ms, 4),
                "fastMs": round(fast_ms, 4),
                "speedup": round(slow_ms / max(fast_ms, 1e-6), 2),
            })
    except Exception as exc:
        return json.dumps({
            "ok": False,
            "error": {"code": "RUNTIME", "type": type(exc).__name__, "message": str(exc)},
        }, allow_nan=False)

    return json.dumps({"ok": True, "points": points}, allow_nan=False)
`;
