"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { defaultCatalog } from "@/data";
import { ProgressProvider } from "@/lib/progress";
import { AppShell } from "@/components/layout/AppShell";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <MotionConfig reducedMotion="user">
        <ProgressProvider catalog={defaultCatalog}>
          <AppShell>{children}</AppShell>
        </ProgressProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
