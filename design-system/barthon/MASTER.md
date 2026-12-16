# Barthon Design System Master Specification

> **LOGIC:** When building or reviewing a specific page, first check `design-system/barthon/pages/[page-name].md`.
> If that file exists, its layout/density rules **override** this Master file.
> All color, typography, accessibility, and motion invariants below apply across every route unless explicitly overridden.

---

**Project:** Barthon — Personal Interactive Python Bootcamp & Practice Lab  
**Visual Direction:** *Precision REPL × Tactile Mastery* (Dual Light/Dark) — sibling of Barcell's *Precision Studio* (Emerald) and Barquery's *Precision Terminal* (Indigo); same structure, tokens, motion, and component grammar, re-tinted **Python Cobalt-Cyan & Warm Gold** so all three sibling apps are immediately distinct.  
**Authoritative Token Files:** [`tokens.css`](./tokens.css) | [`tokens.json`](./tokens.json)  
**Design Intelligence Dials:** Variance `6/10` | Motion `6/10` (`prefers-reduced-motion` safe) | Density `6/10` (Hub) / `8/10` (Python Studio & Labs)

---

## 1. Dual-Theme Color Architecture (WCAG 2.2 AA)

Light **"Precision Paper REPL"** and Dark **"Slate/OLED REPL"**, switched via `next-themes` (`attribute="class"`).

| Role | Light | Dark | Variable | Contrast | Usage |
|---|---|---|---|---|---|
| App Background | `#F8FAFC` | `#020617` | `--color-background` | — | Hub, Roadmap, Labs shell |
| Editor Surface | `#FFFFFF` | `#0B1120` | `--color-editor-surface` | — | Python Editor, Output Inspector |
| Chrome | `#F1F5F9` | `#0F172A` | `--color-header-surface` | — | Headers, toolbars, DataFrame headers |
| Foreground | `#0F172A` | `#F8FAFC` | `--color-foreground` | ≥ 15:1 | Prose, Python code, values |
| Muted Ink | `#475569` | `#94A3B8` | `--color-muted-foreground` | ≥ 7.2:1 | Secondary labels, line numbers |
| **Primary (Cobalt-Cyan)** | `#0369A1` | `#38BDF8` | `--color-primary` | **5.93:1** on `#FFF` / **8.62:1** on `#031525` | CTA, mastery progress, brand |
| On Primary | `#FFFFFF` | `#031525` | `--color-on-primary` | 5.93 / 8.62 | Text on primary fill |
| Primary Bright | `#0284C7` | `#0EA5E9` | `--color-primary-bright` | ≥ 3:1 (non-text) | Rings, icons, progress fills |
| **Accent (Warm Python Gold)** | `#B45309` | `#FBBF24` | `--color-accent` | **5.02:1** on `#FFF` / **10.48:1** on `#1C1917` | Streak, ★ rubric, Dojo combo |
| Selection Ring | `#0369A1` | `#38BDF8` | `--color-selection-ring` | ≥ 3:1 | Active line/cell ring |
| Success / Destructive | `#15803D` / `#DC2626` | `#4ADE80` / `#F87171` | `--color-success` / `--color-destructive` | ≥ 4.5 | Pass ★ / Python exception |

### Colorblind-Safe Reference Tokens (6 Slots)
Never convey variable/column lineage by color alone: every connector pairs **hue + dash pattern + `[1]..[6]` badge** (`--color-ref-N`, `--dash-ref-N`).

## 2. Typography & Tabular Precision
- UI/Headings: `Plus Jakarta Sans` (400–700). Python code, identifiers, line numbers, DataFrame values, timers, XP: `JetBrains Mono` (400–600) with `font-variant-numeric: tabular-nums`.
- Body prose `>= 14px`; Python editor `14px/1.6`; dense DataFrame cells `13px/1.4`, row height `30px`.

## 3. Component & Interaction Architecture
1. **Icons:** `lucide-react` only; never emoji as UI icons.
2. **Command Palette (`Cmd/Ctrl+K`)** via `cmdk`: missions, 90+ Playbook entries, Labs, Dojo, Clinic, toggles (theme, styleMode concise/typed, keymap).
3. **Live Keystroke HUD:** keycap pill (`Ctrl` `Enter`, `Tab`, `F4`), `aria-hidden` outside Dojo, `aria-live="polite"` inside.
4. **Mobile Snippet Deck (`<768px`):** sticky bottom keypad, targets `>= 44×44px`, 8px gap, `env(safe-area-inset-bottom)`, `Tab` (4 spaces), `:`, `[]`, `()`, `{}`, `F4` cycler, tap-to-insert dataset/column.
5. **Tutorial Popup (Bari):** anchored callout pointing at the editor line **and** the Dataset Explorer variable/column to use; ghost **Shadow Text** (`opacity .45`) shows the expected Python code.
6. **Execution X-Ray / Heap Graph:** step chips in trace order with locals diff & `id()` aliasing graph; connectors respect `prefers-reduced-motion`.
