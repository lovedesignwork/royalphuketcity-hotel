// Public deployments require an explicit opt-in. Local development can still exercise the widget.
export const guestChatEnabled =
  process.env.NEXT_PUBLIC_GUEST_CHAT_ENABLED === "true" ||
  (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_GUEST_CHAT_ENABLED !== "false");
