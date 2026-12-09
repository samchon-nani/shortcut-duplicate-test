import { expect, test } from "vitest";
import { GUEST_LIMITS, SAMPLE_BOARDS } from "@/lib/demo/sample-data";

test("there are three sample boards in order", () => {
  expect(SAMPLE_BOARDS.map((b) => b.name)).toEqual([
    "Start here",
    "Client website launch",
    "Mobile app bug fixes",
  ]);
});

test("each board has enough cards, within the guest limit", () => {
  const [start, site, mobile] = SAMPLE_BOARDS;
  expect(start.cards.length).toBeGreaterThanOrEqual(5);
  expect(site.cards.length).toBeGreaterThanOrEqual(8);
  expect(mobile.cards.length).toBeGreaterThanOrEqual(5);
  for (const b of SAMPLE_BOARDS) {
    expect(b.cards.length).toBeLessThanOrEqual(GUEST_LIMITS.cardsPerBoard);
  }
});

test("the client website board uses all four columns", () => {
  const statuses = new Set(SAMPLE_BOARDS[1].cards.map((c) => c.status));
  expect(statuses).toEqual(new Set(["icebox", "backlog", "in_progress", "done"]));
});

test("guest limits match the design", () => {
  expect(GUEST_LIMITS).toEqual({ boards: 10, cardsPerBoard: 100, maxAgeHours: 24 });
});
