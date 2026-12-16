# Page Override — Python Studio (`/learn/[tier]/[slug]`, `/clinic/[slug]`, `/capstone/[slug]`, `/playbook/[fn]` sandbox)

Overrides `MASTER.md` density to **8/10**: app-shell layout, no blur-heavy surfaces.

- `ResizablePanelGroup` split: **Left** = Brief / Materi & Logika / Steps (tabs); **Right** = `PythonEditor` (top, min 220px, smart 4-space indent) over `OutputInspector` (Return & Console / DataFrame `role="grid"` / Variables Watch / Execution X-Ray / Error Anatomy tabs, bottom); **Dataset Explorer** docks as a collapsible rail (≥ 1024px) or bottom sheet (< 1024px).
- Toolbar (32px controls, single row, wraps never overlaps): Run (`Ctrl/Cmd+Enter`), Format (`Ctrl+Shift+F`), X-Ray (`Ctrl+Shift+X`), Style (`concise`/`typed`), Mode (`Tutorial`/`Challenge`), Hint, Reset Data.
- Tutorial mode: Bari popup anchored to editor line + Dataset Explorer highlight ring (`--color-selection-ring`) + Shadow Text ghost code. Challenge mode: no ghost, no popup, spoilers masked.
- DataFrame grid: sticky header, row numbers `tabular-nums`, `None`/`NaN` rendered as muted italic token, numerics right-aligned, virtualized > 200 rows.
- Post-completion: Bari modal "Lanjut materi berikutnya atau latihan lagi?" (branch variants Dasar → Variasi → Kompleks → Mastery → Dinamis).
