import { expect, test } from "vitest";
import { seedGuest, type SeedDb } from "@/lib/demo/seed";
import { SAMPLE_BOARDS } from "@/lib/demo/sample-data";

function fakeDb(existingBoards = 0) {
  const boards: { id: string; userId: string; name: string }[] = [];
  const cards: { id: string; boardId: string; title: string; status: string; position: number; client_name: string | null; description: string }[] = [];
  const entries: { card_id: string; body: string }[] = [];
  let n = 0;
  const db: SeedDb = {
    async countBoards() {
      return existingBoards + boards.length;
    },
    async insertBoard(userId, name) {
      const id = `b${++n}`;
      boards.push({ id, userId, name });
      return id;
    },
    async insertCards(boardId, rows) {
      return rows.map((r) => {
        const id = `c${++n}`;
        cards.push({ id, boardId, ...r });
        return id;
      });
    },
    async insertEntries(rows) {
      entries.push(...rows);
    },
  };
  return { db, boards, cards, entries };
}

test("a new guest gets every sample board, card and note", async () => {
  const { db, boards, cards, entries } = fakeDb();
  expect(await seedGuest(db, "u1")).toBe("seeded");
  expect(boards.map((b) => b.name)).toEqual(SAMPLE_BOARDS.map((b) => b.name));
  expect(boards.every((b) => b.userId === "u1")).toBe(true);
  const total = SAMPLE_BOARDS.reduce((s, b) => s + b.cards.length, 0);
  expect(cards).toHaveLength(total);
  const notes = SAMPLE_BOARDS.flatMap((b) => b.cards.flatMap((c) => c.notes));
  expect(entries.map((e) => e.body)).toEqual(notes);
});

test("cards keep their sample order within each board", async () => {
  const { db, boards, cards } = fakeDb();
  await seedGuest(db, "u1");
  const site = cards.filter((c) => c.boardId === boards[1].id);
  expect(site.map((c) => c.title)).toEqual(SAMPLE_BOARDS[1].cards.map((c) => c.title));
  const positions = site.map((c) => c.position);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  expect(new Set(positions).size).toBe(positions.length);
});

test("notes are attached to the card they belong to", async () => {
  const { db, cards, entries } = fakeDb();
  await seedGuest(db, "u1");
  const card = cards.find((c) => c.title === "Open me to see notes and history")!;
  expect(entries.filter((e) => e.card_id === card.id)).toHaveLength(2);
});

test("a guest who already has boards is not seeded again", async () => {
  const { db, boards, cards } = fakeDb(1);
  expect(await seedGuest(db, "u1")).toBe("already-seeded");
  expect(boards).toHaveLength(0);
  expect(cards).toHaveLength(0);
});
