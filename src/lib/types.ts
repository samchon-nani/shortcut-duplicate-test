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

export type Role = "user" | "admin";

export type Profile = {
  id: string;
  email: string;
  role: Role;
  /** Guest demo account (migration 0004). Only loaded where needed. */
  is_guest?: boolean;
  created_at: string;
};

export type BoardMember = {
  board_id: string;
  user_id: string;
  created_at: string;
};

export type RequestStatus = "pending" | "approved" | "denied";

export type AccessRequest = {
  id: string;
  board_id: string;
  requester_id: string;
  status: RequestStatus;
  created_at: string;
  responded_at: string | null;
};
