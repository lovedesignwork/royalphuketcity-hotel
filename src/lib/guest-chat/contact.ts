import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import type { ChatMessage } from "./types";

export function prepareConversation(messages: ChatMessage[], latest: string) {
  const contacts: { channel: string; value: string }[] = [];
  function redact(text: string) {
    return text.replace(
      /[\p{L}\d._%+-]+@[a-z\d.-]+\.[a-z]{2,63}\b|(?<!\d)(?:\+|00)\s*\d(?:[ .()\-]*\d){6,14}(?!\d)|(?<!\d)0\d(?:[ .-]*\d){7,9}(?!\d)/giu,
      (value) => {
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
          contacts.push({
            channel: /call me|phone call|โทรกลับ|โทรหา/i.test(text)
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
