import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import DashboardPage from "@/app/dashboard/page";
import TracksPage from "@/app/tracks/page";
import LearnIndexPage from "@/app/learn/page";
import LearnMissionPage from "@/app/learn/[tier]/[missionSlug]/page";
import PlacementPage from "@/app/placement/page";
import SettingsPage from "@/app/settings/page";
import DojoPage from "@/app/dojo/page";
import ClinicPage from "@/app/clinic/page";
import ClinicDetailPage from "@/app/clinic/[missionSlug]/page";
import DrillPage from "@/app/drill/page";
import PlaybookPage from "@/app/playbook/page";
import PlaybookDetailPage from "@/app/playbook/[fn]/page";
import CapstonePage from "@/app/capstone/page";
import CapstoneDetailPage from "@/app/capstone/[slug]/page";
import ExamPage from "@/app/exam/page";
import LeaderboardPage from "@/app/leaderboard/page";
import LabsHubPage from "@/app/labs/page";
import AnalyticsLabPage from "@/app/labs/analytics/page";
import EtlLabPage from "@/app/labs/etl/page";
import EngineLabPage from "@/app/labs/engine/page";

describe("App Router routes smoke check", () => {
  const routes: Array<[string, unknown]> = [
    ["/", HomePage],
    ["/dashboard", DashboardPage],
    ["/tracks", TracksPage],
    ["/learn", LearnIndexPage],
    ["/learn/[tier]/[missionSlug]", LearnMissionPage],
    ["/placement", PlacementPage],
    ["/settings", SettingsPage],
    ["/dojo", DojoPage],
    ["/clinic", ClinicPage],
    ["/clinic/[missionSlug]", ClinicDetailPage],
    ["/drill", DrillPage],
    ["/playbook", PlaybookPage],
    ["/playbook/[fn]", PlaybookDetailPage],
    ["/capstone", CapstonePage],
    ["/capstone/[slug]", CapstoneDetailPage],
    ["/exam", ExamPage],
    ["/leaderboard", LeaderboardPage],
    ["/labs", LabsHubPage],
    ["/labs/analytics", AnalyticsLabPage],
    ["/labs/etl", EtlLabPage],
    ["/labs/engine", EngineLabPage],
  ];

  it("exports a default component function for every Barthon route", () => {
    for (const [, comp] of routes) {
      expect(typeof comp).toBe("function");
    }
    expect(routes.length).toBe(21);
  });
});
