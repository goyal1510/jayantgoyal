import type { DirectoryListingItem } from "@/lib/file-manager/types";
export interface Board {
  id: string;
  name: string;
  is_default: boolean;
}
export interface BoardColumn {
  id: string;
  board_id: string;
  name: string;
  color: string;
  position: number;
  icon?: string;
}
export interface BoardCard {
  id: string;
  board_id: string;
  status_id: string;
  due_date: string | null;
  due_time: string | null;
  due_timezone: string | null;
  title: string;
  content: string;
  entry_type: "text" | "code";
  language: string | null;
  position: number;
  archived: boolean;
  created_at: string;
  updated_at: string;
}
interface CardLink {
  entry_id: string;
  url: string;
}
interface CardAttachment {
  entry_id: string;
  file_id: string;
  file: DirectoryListingItem | null;
}
export interface BoardPreferences {
  view?: "board" | "list";
  time_zone?: string;
  selected_board?: string;
}
export interface BoardData {
  userId: string;
  boards: Board[];
  boardId: string | null;
  statuses: BoardColumn[];
  tags: BoardColumn[];
  cardTags: { entry_id: string; tag_id: string }[];
  cards: BoardCard[];
  links: CardLink[];
  attachments: CardAttachment[];
  files: DirectoryListingItem[];
  preferences: BoardPreferences;
  total: number;
  page: number;
}
