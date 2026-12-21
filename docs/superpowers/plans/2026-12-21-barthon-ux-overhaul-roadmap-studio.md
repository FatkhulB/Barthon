# Barthon UX Overhaul — Roadmap-First, Simple Nav, Focused Studio & Movable Tutorial

**Goal:** Implement the exact Barcell & Barquery UX concept in Barthon while keeping 100% of Python curriculum, grading, Pyodide engine, storage, sync, DB schemas, and Barthon's Sky Blue (`#0369A1`/`#38BDF8`) + Warm Python Gold (`#B45309`/`#FBBF24`) palette intact.

## Hard Scope Boundaries (DO NOT TOUCH)
- `src/data/**`, `src/lib/python/**`, `src/lib/entities/**`, `src/lib/storage/**`, `src/lib/sync/**`, `src/lib/progress/**`, `src/lib/dojo/**`, `src/lib/exam/**`, `src/lib/leaderboard/**`, `src/lib/catalog/**`, `src/lib/studio/**`, `src/db/**`, `supabase/**`, `src/app/api/**`, `src/app/auth/**`, `scripts/**`.
- Zero `@/data` imports inside `src/lib/**`.

## Slices
1. **Nav & WCAG (`tokens.css`, `src/lib/learning/chapter-labels.ts`, `src/components/layout/AppNavbar.tsx`, `src/components/layout/BottomTabBar.tsx`, `src/components/layout/AppShell.tsx`):**
   - Fix dark mode `--color-on-accent-soft` (`#FFFFFF` -> `#1C1917`, 5.55:1).
   - 4 primary Duolingo-like tabs (`Belajar`, `Latihan`, `Peringkat`, `Profil`), desktop active bottom underline bar, mobile fixed `BottomTabBar` (`h-14 grid-cols-4`, safe-area).
   - Single `role="menu"` `Akun` popover (`Cloud`, `Cari`, `Bab 1–6` jump links, `Tema`, `Audio`, `Pengaturan`, `Tes Penempatan`) with `role="menuitemcheckbox"` + `aria-checked`.
   - Slim `h-11` top bar on focused routes (`/learn/[tier]/[missionSlug]`, `/capstone/[slug]`, `/clinic/[missionSlug]`, `/exam`) hiding `BottomTabBar`.
2. **Continuous Winding Roadmap (`src/lib/learning/roadmap-layout.ts`, `src/components/roadmap/ChapterProgressRing.tsx`, `src/components/roadmap/ContinuousRoadmap.tsx`, `src/app/tracks/page.tsx`, `src/app/learn/page.tsx`):**
   - All 6 chapters (`BAB 1`–`BAB 6`, stripping `Tier N —` prefix) and 38 missions on ONE vertical SVG Bezier winding path with `KAMU DI SINI · MULAI` marker and sticky `Lanjutkan` pill.
   - Desktop 3-col layout (sticky left chapter rail with `ChapterProgressRing`, center winding path, right sidebar with 4 Career Labs & arena links); mobile sticky chapter chip + `role="dialog"` bottom sheet (`overscroll-contain`).
   - Pure `left`/`top` positioning on nodes (no CSS `transform`), `>= 44px` hit targets, `border border-transparent` layered shadows.
3. **Focused Studio (`src/lib/learning/lesson-position.ts`, `src/components/studio/StudioMissionHeader.tsx`, `src/components/studio/StudioToolbar.tsx`, `src/components/studio/PythonStudio.tsx`, `src/app/learn/[tier]/[missionSlug]/LearnMissionClient.tsx`):**
   - `StudioMissionHeader`: `✕` back to `/tracks`, segmented `role="progressbar"`, 1-indexed `Bab {n} › Misi {m}` breadcrumb + prev/next chevrons, branch switcher, Tutorial/Challenge toggle, primary `Periksa` CTA, `min-h-[44px]` mobile targets.
   - `StudioToolbar`: `Jalankan`, `Periksa`, `X-Ray`, `F4`, `Petunjuk` + single `Lainnya` `role="menu"` popover (`Typed`/`Concise` `menuitemcheckbox`, `Rapikan Kode`, `Undo`, `Redo`, `Reset`, panel toggle).
   - Collapsible left panel persisted in `localStorage` (`barthon-studio-left-collapsed`) using existing CSS grid (`lg:grid-cols-[260px_minmax(0,1fr)]`, no `react-resizable-panels`).
4. **Draggable Opaque Tutorial Overlay (`src/lib/ui/draggable-position.ts`, `src/components/studio/TutorialPopup.tsx`):**
   - Port pointer-threshold (`4px`) + keyboard (`Arrow`/`Shift+Arrow`/`Home`) draggable helper (`barthon-` keys in `sessionStorage`).
   - Solid opaque `bg-[var(--color-card)]`, `isolate`, no opacity fade, `maxHeight: 460px`, `flex-1 min-h-0 overflow-y-auto overscroll-contain`, `aria-expanded` details accordion, `Re-anchor` & `Minimize` buttons (`data-no-drag="true"`).
   - Mobile `<768px` defaults to `minimized = true` (one-shot mount effect) with Bari pill at `bottom-[84px] right-3 md:bottom-4 md:right-4` clearing `MobileSnippetDeck`.
   - Desktop defaults to bottom-right corner so editor & dataset panels stay unobstructed.
5. **Calm Hubs & Indonesian Labels (`src/components/home/HomeExperience.tsx`, `src/app/labs/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/playbook/page.tsx`, `src/app/placement/page.tsx`, `src/components/charts/SkillRadarChart.tsx`):**
   - Calm hero card + 1 primary CTA + secondary `Tes Penempatan` + 3 big cards (`Belajar`, `Latihan`, `Peringkat`) + interactive mini Python demo + collapsed `<details>` overview.
   - `/labs` surfaces big 2-col Arena cards (`/dojo`, `/clinic`, `/drill`, `/capstone`, `/exam`, `/playbook`) plus all 3 Lab hubs (19 labs) so nothing is orphaned on mobile.
   - `/dashboard`: profile header w/ `/settings` & `/placement`, 4-metric row, `Lanjutkan Belajar`, Indonesian `SkillRadarChart` labels, collapsed `Bab 1–6` summary.
   - `/playbook` & `/placement`: 1-indexed `Bab {tier+1}` labels everywhere (no raw `Tier 0`–`Tier 5`).
