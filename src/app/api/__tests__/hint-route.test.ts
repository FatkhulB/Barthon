import { describe, expect, it } from "vitest";
import { POST } from "../coach/hint/route";

describe("POST /api/coach/hint", () => {
  it("returns stage-1 Socratic hint for a valid mission without leaking solution", async () => {
    const req = new Request("http://localhost/api/coach/hint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        missionId: "t0-01-variabel-aritmetika",
        code: "ringkasan = {}",
        stage: 1,
        diagnosticCodes: ["D1_VALUE_MISMATCH"],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      stage: number;
      hintText: string;
      antiSpoilerVerified: boolean;
      capsAtTwoStars: boolean;
    };
    expect(data.stage).toBe(1);
    expect(data.hintText.length).toBeGreaterThan(5);
    expect(data.antiSpoilerVerified).toBe(true);
    expect(data.capsAtTwoStars).toBe(false);
  });

  it("marks capsAtTwoStars true on stage 3", async () => {
    const req = new Request("http://localhost/api/coach/hint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        missionId: "t0-01-variabel-aritmetika",
        code: "",
        stage: 3,
        diagnosticCodes: [],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { capsAtTwoStars: boolean; hintText: string };
    expect(data.capsAtTwoStars).toBe(true);
    expect(data.hintText.length).toBeGreaterThan(5);
  });

  it("returns 404 on unknown missionId", async () => {
    const req = new Request("http://localhost/api/coach/hint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ missionId: "does-not-exist", stage: 1 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(404);
  });
});
