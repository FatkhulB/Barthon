"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { MissionCatalog } from "@/lib/catalog";
import { emptySyncBundle, type LocalState } from "@/lib/entities";
import { DexieLocalStore, type LocalStore } from "@/lib/storage";
import {
  deriveProgressSummary,
  recordProgressEvent,
  type DerivedProgressSummary,
  type ProgressEvent,
} from "./progress";

export interface ProgressContextValue {
  hydrated: boolean;
  state: LocalState;
  summary: DerivedProgressSummary;
  record: (event: ProgressEvent) => void;
  replaceState: (nextState: LocalState) => void;
  resetAll: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export interface ProgressProviderProps {
  catalog: MissionCatalog;
  store?: LocalStore;
  children: React.ReactNode;
}

export function ProgressProvider({
  catalog,
  store,
  children,
}: ProgressProviderProps) {
  const activeStore = useMemo(() => store ?? new DexieLocalStore(), [store]);
  const [state, setState] = useState<LocalState>(() => emptySyncBundle());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    activeStore
      .load()
      .then((loaded) => {
        if (!active) return;
        setState(loaded);
        setHydrated(true);
      })
      .catch(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [activeStore]);

  const record = useCallback(
    (event: ProgressEvent) => {
      setState((prev) => {
        const next = recordProgressEvent(prev, event, catalog, new Date());
        if (next !== prev) {
          void activeStore.save(next);
        }
        return next;
      });
    },
    [activeStore, catalog],
  );

  const replaceState = useCallback(
    (nextState: LocalState) => {
      setState(nextState);
      void activeStore.save(nextState);
    },
    [activeStore],
  );

  const resetAll = useCallback(async () => {
    await activeStore.clear();
    setState(emptySyncBundle());
  }, [activeStore]);

  const summary = useMemo(
    () => deriveProgressSummary(state, catalog, new Date()),
    [state, catalog],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      hydrated,
      state,
      summary,
      record,
      replaceState,
      resetAll,
    }),
    [hydrated, state, summary, record, replaceState, resetAll],
  );

  return (
    <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error("useProgress must be used within a ProgressProvider");
  }
  return ctx;
}
