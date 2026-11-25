"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { CARD_STATUSES, type Card, type CardActivity, type CardEntry, type CardStatus } from "@/lib/types";

export function CardDetailDialog({
  card,
  onOpenChange,
  onCardSaved,
  onCardDeleted,
}: {
  card: Card | null;
  onOpenChange: (open: boolean) => void;
  onCardSaved: (card: Card) => void;
  onCardDeleted: (cardId: string) => void;
}) {
  return (
    <Dialog open={!!card} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Card details{card ? ` · #${card.card_number}` : ""}
          </DialogTitle>
        </DialogHeader>

        {card && (
          <CardDetailForm
            key={card.id}
            card={card}
            onCardSaved={onCardSaved}
            onCardDeleted={onCardDeleted}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CardDetailForm({
  card,
  onCardSaved,
  onCardDeleted,
}: {
  card: Card;
  onCardSaved: (card: Card) => void;
  onCardDeleted: (cardId: string) => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? "");
  const [clientName, setClientName] = useState(card.client_name ?? "");
  const [status, setStatus] = useState<CardStatus>(card.status);
  const [entries, setEntries] = useState<CardEntry[]>([]);
  const [activity, setActivity] = useState<CardActivity[]>([]);
  const [newEntry, setNewEntry] = useState("");
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [savingEntry, setSavingEntry] = useState(false);

  const refreshActivity = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("card_activity")
      .select("*")
      .eq("card_id", card.id)
      .order("created_at", { ascending: false })
      .returns<CardActivity[]>();

    setLoadingActivity(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setActivity(data ?? []);
  }, [card.id]);

  useEffect(() => {
    let cancelled = false;

    async function loadEntries() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("card_entries")
        .select("*")
        .eq("card_id", card.id)
        .order("created_at", { ascending: false })
        .returns<CardEntry[]>();

      if (cancelled) return;
      setLoadingEntries(false);
      if (error) {
        toast.error(error.message);
        return;
      }
      setEntries(data ?? []);
    }

    async function loadActivity() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("card_activity")
        .select("*")
        .eq("card_id", card.id)
        .order("created_at", { ascending: false })
        .returns<CardActivity[]>();

      if (cancelled) return;
      setLoadingActivity(false);
      if (error) {
        toast.error(error.message);
        return;
      }
      setActivity(data ?? []);
    }

    void loadEntries();
    void loadActivity();
    return () => {
      cancelled = true;
    };
  }, [card.id]);

  async function saveFields(fields: Partial<Pick<Card, "title" | "description" | "client_name" | "status">>) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("cards")
      .update(fields)
      .eq("id", card.id)
      .select()
      .single<Card>();

    if (error || !data) {
      toast.error(error?.message ?? "Failed to save card");
      return false;
    }
    onCardSaved(data);
    if (fields.status || fields.title) {
      void refreshActivity();
    }
    return true;
  }

  async function handleStatusChange(next: CardStatus) {
    if (next === status) return;
    const previous = status;
    setStatus(next);
    if (!(await saveFields({ status: next }))) setStatus(previous);
  }

  function handleTitleBlur() {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(card.title);
      toast.error("A card needs a title.");
      return;
    }
    if (trimmed !== card.title) void saveFields({ title: trimmed });
  }

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!newEntry.trim()) return;

    setSavingEntry(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("card_entries")
      .insert({ card_id: card.id, body: newEntry.trim() })
      .select()
      .single<CardEntry>();
    setSavingEntry(false);

    if (error || !data) {
      toast.error(error?.message ?? "Failed to add entry");
      return;
    }

    setEntries((prev) => [data, ...prev]);
    setNewEntry("");
  }

  async function handleDeleteCard() {
    if (!confirm(`Delete "${card.title}"? This removes its notes too.`)) return;

    const supabase = createClient();
    const { error } = await supabase.from("cards").delete().eq("id", card.id);

    if (error) {
      toast.error(error.message);
      return;
    }
    onCardDeleted(card.id);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="card-title">Title</Label>
        <Input
          id="card-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={handleTitleBlur}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Status</Label>
        <Select
          items={CARD_STATUSES.map((s) => ({ value: s.key, label: s.label }))}
          value={status}
          onValueChange={(v) => handleStatusChange(v as CardStatus)}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CARD_STATUSES.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="card-description">Description</Label>
        <Textarea
          id="card-description"
          placeholder="Optional — what is this card about?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() =>
            description.trim() !== (card.description ?? "") &&
            saveFields({ description: description.trim() || null })
          }
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="card-client">Client</Label>
        <Input
          id="card-client"
          placeholder="Optional"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          onBlur={() =>
            clientName.trim() !== (card.client_name ?? "") &&
            saveFields({ client_name: clientName.trim() || null })
          }
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Notes</Label>
        <form onSubmit={handleAddEntry} className="flex flex-col gap-2">
          <Textarea
            placeholder="What did you do? What changed?"
            value={newEntry}
            onChange={(e) => setNewEntry(e.target.value)}
          />
          <Button
            type="submit"
            size="sm"
            className="self-start"
            disabled={savingEntry || !newEntry.trim()}
          >
            Add note
          </Button>
        </form>

        <div className="mt-2 flex flex-col gap-3">
          {loadingEntries && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!loadingEntries && entries.length === 0 && (
            <p className="text-sm text-muted-foreground">No notes yet.</p>
          )}
          {entries.map((entry) => (
            <div key={entry.id} className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">
                {new Date(entry.created_at).toLocaleString()}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{entry.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Activity</Label>
        <div className="flex flex-col gap-2">
          {loadingActivity && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!loadingActivity && activity.length === 0 && (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          )}
          {activity.map((event) => (
            <div key={event.id} className="flex items-baseline justify-between gap-3 text-sm">
              <span>{event.message}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {new Date(event.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Button
        type="button"
        variant="destructive"
        size="sm"
        className="self-start"
        onClick={handleDeleteCard}
      >
        Delete card
      </Button>
    </div>
  );
}
