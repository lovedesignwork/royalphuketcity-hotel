export const categories = [
  "Hotel and contact",
  "Rooms and stays",
  "Dining",
  "Wellness and facilities",
  "Meetings and weddings",
  "Offers",
  "Getting around",
  "Policies",
  "Hotel stories",
] as const;
export type ChatMessage = {
  role: "guest" | "assistant";
  text: string;
  turn: string;
  source?: string;
  offer?: boolean;
};
export type ChatView = {
  id: string;
  messages: ChatMessage[];
  ended_at: string | null;
  follow_up: boolean;
};
export type Fact = {
  id: string;
  title: string;
  category: string;
  body: string;
  source: string | null;
  staff_edited: boolean;
  published: boolean;
  expires_at: string | null;
};
export const greeting =
  "Hello, I’m Siriya (New). How may I help you?";
