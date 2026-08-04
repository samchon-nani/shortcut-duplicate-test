"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createClient } from "@/lib/supabase/client";
import { CARD_STATUSES, type Board, type Card as CardType, type CardStatus } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QuickAddCard } from "@/components/quick-add-card";
import { CardDetailDialog } from "@/components/card-detail-dialog";
import { toast } from "sonner";

type Columns = Record<CardStatus, CardType[]>;

function groupCards(cards: CardType[]): Columns {
  const grouped: Columns = { icebox: [], backlog: [], in_progress: [], done: [] };
  for (const card of [...cards].sort((a, b) => a.position - b.position)) {
    grouped[card.status].push(card);
  }
  return grouped;
}

export function KanbanBoard({
  board,
  initialCards,
}: {
  board: Board;
  initialCards: CardType[];
}) {
  const [columns, setColumns] = useState<Columns>(() => groupCards(initialCards));
  const [activeCard, setActiveCard] = useState<CardType | null>(null);
  const [selectedCard, setSelectedCard] = useState<CardType | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  function findColumnOf(id: string): CardStatus | undefined {
    return (Object.keys(columns) as CardStatus[]).find((status) =>
      columns[status].some((c) => c.id === id)
    );
  }

  function handleDragStart(event: DragStartEvent) {
    const status = findColumnOf(event.active.id as string);
    if (!status) return;
    setActiveCard(columns[status].find((c) => c.id === event.active.id) ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCard(null);
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const sourceStatus = findColumnOf(activeId);
    if (!sourceStatus) return;

    const isOverColumn = CARD_STATUSES.some((s) => s.key === overId);
    const destStatus = isOverColumn ? (overId as CardStatus) : findColumnOf(overId);
    if (!destStatus) return;
    if (sourceStatus === destStatus && activeId === overId) return;

    setColumns((prev) => {
      const next: Columns = {
        icebox: [...prev.icebox],
        backlog: [...prev.backlog],
        in_progress: [...prev.in_progress],
        done: [...prev.done],
      };

      const sourceIndex = next[sourceStatus].findIndex((c) => c.id === activeId);
      const [movedCard] = next[sourceStatus].splice(sourceIndex, 1);

      let destIndex = isOverColumn
        ? next[destStatus].length
        : next[destStatus].findIndex((c) => c.id === overId);
      if (destIndex < 0) destIndex = next[destStatus].length;

      const before = destIndex > 0 ? next[destStatus][destIndex - 1] : undefined;
      const after = next[destStatus][destIndex];

      let position: number;
      if (!before && !after) position = 1000;
      else if (!before) position = after.position - 1;
      else if (!after) position = before.position + 1;
      else position = (before.position + after.position) / 2;

      const updatedCard: CardType = { ...movedCard, status: destStatus, position };
      next[destStatus].splice(destIndex, 0, updatedCard);

      void persistCardPosition(updatedCard);

      return next;
    });
  }

  async function persistCardPosition(card: CardType) {
    const supabase = createClient();
    const { error } = await supabase
      .from("cards")
      .update({ status: card.status, position: card.position })
      .eq("id", card.id);
    if (error) toast.error(error.message);
  }

  function handleCardCreated(card: CardType) {
    setColumns((prev) => ({ ...prev, [card.status]: [...prev[card.status], card] }));
  }

  function replaceCardEverywhere(updated: CardType) {
    setColumns((prev) => {
      const next: Columns = {
        icebox: prev.icebox.filter((c) => c.id !== updated.id),
        backlog: prev.backlog.filter((c) => c.id !== updated.id),
        in_progress: prev.in_progress.filter((c) => c.id !== updated.id),
        done: prev.done.filter((c) => c.id !== updated.id),
      };
      next[updated.status] = [...next[updated.status], updated].sort(
        (a, b) => a.position - b.position
      );
      return next;
    });
  }

  function handleCardDeleted(cardId: string) {
    setColumns((prev) => ({
      icebox: prev.icebox.filter((c) => c.id !== cardId),
      backlog: prev.backlog.filter((c) => c.id !== cardId),
      in_progress: prev.in_progress.filter((c) => c.id !== cardId),
      done: prev.done.filter((c) => c.id !== cardId),
    }));
    setSelectedCard(null);
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid flex-1 grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          {CARD_STATUSES.map(({ key, label }) => (
            <Column
              key={key}
              status={key}
              label={label}
              cards={columns[key]}
              onCardClick={setSelectedCard}
              boardId={board.id}
              onCardCreated={handleCardCreated}
            />
          ))}
        </div>
        <DragOverlay>{activeCard ? <CardPreview card={activeCard} /> : null}</DragOverlay>
      </DndContext>

      <CardDetailDialog
        card={selectedCard}
        onOpenChange={(open) => !open && setSelectedCard(null)}
        onCardSaved={replaceCardEverywhere}
        onCardDeleted={handleCardDeleted}
      />
    </>
  );
}

function Column({
  status,
  label,
  cards,
  onCardClick,
  boardId,
  onCardCreated,
}: {
  status: CardStatus;
  label: string;
  cards: CardType[];
  onCardClick: (card: CardType) => void;
  boardId: string;
  onCardCreated: (card: CardType) => void;
}) {
  const { setNodeRef } = useDroppable({ id: status });

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted/40 p-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{label}</h2>
        <Badge variant="secondary">{cards.length}</Badge>
      </div>
      <div ref={setNodeRef} className="flex min-h-16 flex-col gap-2">
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <SortableCardItem key={card.id} card={card} onClick={() => onCardClick(card)} />
          ))}
        </SortableContext>
      </div>
      <QuickAddCard boardId={boardId} status={status} onCreated={onCardCreated} />
    </div>
  );
}

function SortableCardItem({ card, onClick }: { card: CardType; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} onClick={onClick}>
      <CardPreview card={card} />
    </div>
  );
}

function CardPreview({ card }: { card: CardType }) {
  return (
    <Card className="cursor-grab gap-2 py-3 shadow-sm active:cursor-grabbing">
      <CardContent className="flex flex-col gap-1 px-3">
        <p className="text-sm leading-snug font-medium">{card.title}</p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">#{card.card_number}</span>
          {card.client_name && (
            <span className="text-xs text-muted-foreground">{card.client_name}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
