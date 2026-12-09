import type { SupabaseClient } from "@supabase/supabase-js";
import type { CardStatus } from "@/lib/types";
import { SAMPLE_BOARDS } from "@/lib/demo/sample-data";

type CardRow = {
  title: string;
  description: string;
  client_name: string | null;
  status: CardStatus;
  position: number;
};

/** The few database writes seeding needs, so tests can use an in-memory fake. */
export interface SeedDb {
  countBoards(userId: string): Promise<number>;
  insertBoard(userId: string, name: string): Promise<string>;
  /** Returns the new card ids in the same order as `rows`. */
  insertCards(boardId: string, rows: CardRow[]): Promise<string[]>;
  insertEntries(rows: { card_id: string; body: string }[]): Promise<void>;
}

/** Copies the sample boards into a guest's account, once. */
export async function seedGuest(db: SeedDb, userId: string): Promise<"seeded" | "already-seeded"> {
  if ((await db.countBoards(userId)) > 0) return "already-seeded";

  const base = Date.now();
  for (const board of SAMPLE_BOARDS) {
    const boardId = await db.insertBoard(userId, board.name);
    const ids = await db.insertCards(
      boardId,
      board.cards.map((c, i) => ({
        title: c.title,
        description: c.description,
        client_name: c.client_name,
        status: c.status,
        position: base + i,
      }))
    );
    const notes = board.cards.flatMap((c, i) => c.notes.map((body) => ({ card_id: ids[i], body })));
    if (notes.length) await db.insertEntries(notes);
  }
  return "seeded";
}

/** SeedDb backed by a Supabase client that is signed in as the guest. */
export function supabaseSeedDb(supabase: SupabaseClient): SeedDb {
  return {
    async countBoards(userId) {
      const { count, error } = await supabase
        .from("boards")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      if (error) throw error;
      return count ?? 0;
    },
    async insertBoard(userId, name) {
      const { data, error } = await supabase
        .from("boards")
        .insert({ name, user_id: userId })
        .select("id")
        .single<{ id: string }>();
      if (error) throw error;
      return data.id;
    },
    async insertCards(boardId, rows) {
      const { data, error } = await supabase
        .from("cards")
        .insert(rows.map((r) => ({ ...r, board_id: boardId })))
        .select("id, position")
        .returns<{ id: string; position: number }[]>();
      if (error) throw error;
      // Match ids back to rows by position, since insert order isn't guaranteed in the response.
      const byPosition = new Map(data.map((d) => [d.position, d.id]));
      return rows.map((r) => byPosition.get(r.position)!);
    },
    async insertEntries(rows) {
      const { error } = await supabase.from("card_entries").insert(rows);
      if (error) throw error;
    },
  };
}
