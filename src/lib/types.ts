export type CardStatus = "icebox" | "backlog" | "in_progress" | "done";

export const CARD_STATUSES: { key: CardStatus; label: string }[] = [
  { key: "icebox", label: "Icebox" },
  { key: "backlog", label: "Backlog" },
  { key: "in_progress", label: "In Progress" },
  { key: "done", label: "Done" },
];

export type Board = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
};

export type Card = {
  id: string;
  card_number: number;
  board_id: string;
  title: string;
  description: string | null;
  client_name: string | null;
  status: CardStatus;
  position: number;
  created_at: string;
  updated_at: string;
};

export type CardEntry = {
  id: string;
  card_id: string;
  body: string;
  created_at: string;
};

export type CardActivity = {
  id: string;
  card_id: string;
  message: string;
  created_at: string;
};
