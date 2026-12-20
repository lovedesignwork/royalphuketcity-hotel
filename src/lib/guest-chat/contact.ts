import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import type { ChatMessage } from "./types";

export function prepareConversation(messages: ChatMessage[], latest: string) {
  const contacts: { channel: string; value: string }[] = [];
  function redact(text: string) {
    return text.replace(
      /[\p{L}\d._%+-]+@[a-z\d.-]+\.[a-z]{2,63}\b|(?<!\d)(?:\+|00)\s*\d(?:[ .()\-]*\d){6,14}(?!\d)|(?<!\d)0\d(?:[ .-]*\d){7,9}(?!\d)/giu,
      (value, offset: number) => {
        if (value.includes("@")) {
          if (
            value.length > 254 ||
            value.startsWith(".") ||
            value.includes("..") ||
            value.includes(".@") ||
            !/^[^@]{1,64}@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(
              value,
            )
          )
            return "[invalid email]";
          contacts.push({ channel: "email", value });
        } else {
          if (!/^(\+|00)/.test(value))
            return "[local number missing country code]";
          const phone = parsePhoneNumberFromString(value.replace(/^00/, "+"), {
            extract: false,
          });
          if (!phone?.isValid()) return "[invalid international number]";
          const before = text.slice(0, offset).slice(-72);
          const label = before
            .match(
              /whats\s?app|วอตส์แอป|call me|phone|mobile|telephone|โทรกลับ|โทรหา|โทรศัพท์|เบอร์โทร/gi,
            )
            ?.at(-1);
          contacts.push({
            channel:
              label && !/whats\s?app|วอตส์แอป/i.test(label)
                ? "phone"
                : "WhatsApp",
            value: phone.number,
          });
        }
        return (
          "[" +
          contacts.at(-1)!.channel +
          " contact index " +
          (contacts.length - 1) +
          "]"
        );
      },
    );
  }
  const history = messages
    .slice(-16)
    .map((m) => (m.role === "guest" ? { ...m, text: redact(m.text) } : m));
  return { history, question: redact(latest), contacts };
}

export type GuestContact = Partial<
  Record<"name" | "email" | "phone" | "WhatsApp", string>
>;

// Only the indices come from the model. Values must be present in guest turns.
export function guestContact(
  prepared: ReturnType<typeof prepareConversation>,
  reply: {
    guestName?: unknown;
    contactIndex?: unknown;
    otherContactIndices?: unknown;
  },
  previous: GuestContact | null,
) {
  const details: GuestContact = { ...previous };
  const name =
    typeof reply.guestName === "string" ? reply.guestName.trim() : "";
  const turns = [
    ...prepared.history.filter((m) => m.role === "guest").map((m) => m.text),
    prepared.question,
  ];
  if (
    /^[\p{L}\p{M}][\p{L}\p{M} .’'-]{0,99}$/u.test(name) &&
    !/^(?:guest|website guest|unknown|not provided|anonymous|ผู้เข้าพัก)$/i.test(
      name,
    ) &&
    turns.some((t) =>
      t
        .replace(/\[.*?\]/g, "")
        .toLowerCase()
        .includes(name.toLowerCase()),
    )
  )
    details.name = name;
  const indices = Array.isArray(reply.otherContactIndices)
    ? reply.otherContactIndices
    : [];
  const primary =
    typeof reply.contactIndex === "number" ? reply.contactIndex : -1;
  if (prepared.contacts[primary]) {
    // A newly chosen contact replaces previously offered methods unless
    // the guest explicitly offered them together.
    delete details.email;
    delete details.WhatsApp;
    delete details.phone;
  }
  for (const i of [...indices, primary]) {
    if (!Number.isInteger(i)) continue;
    const item = prepared.contacts[i];
    if (!item || !["email", "phone", "WhatsApp"].includes(item.channel))
      continue;
    if (
      i !== primary &&
      (!prepared.question.includes(`[${item.channel} contact index ${i}]`) ||
        prepared.history.some((m) =>
          m.text.includes(`[${item.channel} contact index ${i}]`),
        ))
    )
      continue;
    details[item.channel as "email" | "phone" | "WhatsApp"] = item.value;
  }
  return details;
}
