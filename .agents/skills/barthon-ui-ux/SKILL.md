---
name: barthon-ui-ux
description: >-
  Use when styling Barthon pages, applying Tailwind v4 tokens, building the resizable Python Studio,
  PythonEditor, OutputInspector, DataFrameGrid, DatasetExplorer, Tutorial Popup with Bari, SVG Data-Flow
  Connectors, Keyboard Dojo, Mobile Python Snippet Deck, Bento charts, or auditing WCAG 2.2 AA contrast.
---

# Barthon Dynamic UI/UX & Accessibility

Spec: [`design-system/barthon/MASTER.md`](../../../design-system/barthon/MASTER.md), `tokens.css`, `pages/*.md`; [`PRD.md §8–§9`](../../../PRD.md).

## Quick Reference
| Rule | Standard |
|---|---|
| Contrast Light | Primary `#0369A1`/`#FFFFFF` (5.93:1), Accent `#B45309`/`#FFFFFF` (5.02:1); never white text on `--color-primary-bright` |
| Contrast Dark | Primary `#38BDF8`/`#031525` (8.62:1), Accent `#FBBF24`/`#1C1917` (10.48:1) |
| Type | Plus Jakarta Sans + JetBrains Mono `tabular-nums` |
| Icons | `lucide-react` only, no emoji |
| Lineage | hue + dash + `[1..6]` badge, never color alone |
| Mobile | Snippet Deck targets ≥ 44×44px, `env(safe-area-inset-bottom)`, includes `Tab` 4-space indent button |
| Editor | `<textarea>` + `aria-hidden` highlight overlay; DataFrame grid `role="grid"` |

## Invariants
1. `F6`/`Shift+F6`/`Esc` always escape the editor; ≥ 2px visible focus ring.
2. Every drag has a button/keyboard equivalent (WCAG 2.5.7): Field-Zones, Applied Steps, split divider.
3. Skill Radar has a "Lihat sebagai tabel" toggle.
4. `<MotionConfig reducedMotion>` honors OS + Settings; motion stays outside virtualized rows.
5. Consume semantic CSS variables only; no raw hex in components.
6. Toolbars never overlap: single row of 32px controls that wraps or collapses into an overflow menu.
