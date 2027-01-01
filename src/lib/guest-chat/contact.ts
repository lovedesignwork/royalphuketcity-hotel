import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import type { ChatMessage } from "./types";

type Channel = "email" | "WhatsApp" | "phone";
export type GuestContact = Partial<Record<"name" | Channel, string>>;
export type KnownContact = GuestContact & {
  channels: Channel[];
  indices: Partial<Record<Channel, number>>;
  localPhone?: string;
  hasAny: boolean;
  hasLocalOnly: boolean;
  countryCodeAsked: boolean;
  confirmationAsked: boolean;
  confirmed: boolean;
  acceptedIndex?: number;
};
type Saved = GuestContact & {
  guest_contact?: GuestContact | null;
  requested?: boolean;
  chatwootContact?: GuestContact & { localPhone?: string };
};

function validName(name: string) {
  return (
    /^[\p{L}\p{M}][\p{L}\p{M} .’'-]{0,99}$/u.test(name) &&
    !/^(?:guest|website guest|unknown|not provided|anonymous|ผู้เข้าพัก)$/i.test(
      name,
    )
  );
}

function validEmail(value: string) {
  return (
    value.length <= 254 &&
    !value.startsWith(".") &&
    !value.includes("..") &&
    !value.includes(".@") &&
    /^[\p{L}\d._%+-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/iu.test(
      value,
    )
  );
}

function international(value: string) {
  const phone = parsePhoneNumberFromString(value.replace(/^00/, "+"), {
    extract: false,
  });
  return phone?.isValid() ? phone.number : undefined;
}
const local = /^0[1-9](?:[ .()\-]*\d){7,9}$/;
const countryCode =
  /country (?:calling |dialling |dialing )?code|รหัสประเทศ|国番号/i;
const affirmative =
  /^(?:yes(?:,? please)?|this one|sure|ok(?:ay)?|ได้|ใช่|ใช้เบอร์นี้ได้เลย|はい|お願いします)(?:ค่ะ|ครับ|คะ)?[.!。\s]*$/i;

export function validatedContact(data: GuestContact) {
  const result: GuestContact & { localPhone?: string } = {};
  if (typeof data.name === "string" && validName(data.name.trim()))
    result.name = data.name.trim();
  if (typeof data.email === "string" && validEmail(data.email.trim()))
    result.email = data.email.trim();
  for (const channel of ["phone", "WhatsApp"] as const) {
    const raw = data[channel];
    if (typeof raw !== "string" || !raw.trim()) continue;
    const value = raw.trim();
    if (local.test(value)) result.localPhone = value.replace(/\D/g, "");
    else {
      const phone = international(value);
      if (phone) result[channel] = phone;
    }
  }
  return result;
}

function confirmationChannel(text: string): Channel | undefined {
  if (
    countryCode.test(text) ||
    !/[?？]|ไหม|มั้ย|หรือเปล่า|よろしいですか/.test(text) ||
    !/on file|best way|use (?:this|that|your|the)|(?:reach|contact|message|call) you|ที่มีอยู่|ที่เราได้รับ|เบอร์นี้|อีเมลนี้|ติดต่อกลับทาง|よろしいですか/i.test(
      text,
    )
  )
    return;
  const email = /e-?mail|อีเมล|メール/i.test(text);
  const whatsapp = /whats\s?app/i.test(text);
  const phone = /phone|\bcall\b|เบอร์|โทรศัพท์|電話/i.test(text);
  if (email && !whatsapp && !phone) return "email";
  if (!email && whatsapp && !/\bor (?:phone|call)\b|หรือโทร/i.test(text))
    return "WhatsApp";
  if (!email && !whatsapp && (phone || /number/i.test(text))) return "phone";
}

export function prepareConversation(
  messages: ChatMessage[],
  latest: string,
  saved: Saved = {},
) {
  const profile = validatedContact(saved.chatwootContact ?? {});
  const record = validatedContact(saved);
  const details = validatedContact(saved.guest_contact ?? {});
  const contacts: { channel: Channel; value: string }[] = [];
  const known: KnownContact = {
    name: details.name ?? record.name ?? profile.name,
    localPhone:
      record.localPhone ??
      details.localPhone ??
      profile.localPhone ??
      saved.chatwootContact?.localPhone,
    channels: [],
    indices: {},
    hasAny: false,
    hasLocalOnly: false,
    confirmed: false,
    confirmationAsked: false,
    countryCodeAsked: false,
  };
  function remember(channel: Channel, value: string, reuse = false) {
    let index = reuse
      ? contacts.findIndex((c) => c.channel === channel && c.value === value)
      : -1;
    if (index < 0) index = contacts.push({ channel, value }) - 1;
    known[channel] = value;
    known.indices[channel] = index;
    known.channels = [channel, ...known.channels.filter((c) => c !== channel)];
    return `[${channel} contact index ${index}]`;
  }
  function redact(text: string, guest: boolean, previous?: ChatMessage) {
    if (
      guest &&
      known.localPhone &&
      previous?.role === "assistant" &&
      countryCode.test(previous.text)
    ) {
      const code = text.trim().match(/^\+?(\d{1,3})$/);
      const number =
        code && international("+" + code[1] + known.localPhone.slice(1));
      if (number) return remember("phone", number);
    }
    // Literal markers from the guest must never authorize a saved method.
    return text
      .replace(
        /\[(?:email|phone|WhatsApp) contact index \d+\]/gi,
        "[unverified]",
      )
      .replace(
        /[\p{L}\d._%+-]+@[a-z\d.-]+\.[a-z]{2,63}\b|(?<!\d)(?:\+\s*)?\d(?:[ .()\-]*\d){6,}(?!\d)/giu,
        (value, offset: number, source: string) => {
          if (
            /^(?:\d{4}[-.]\d{1,2}[-.]\d{1,2}|\d{1,2}[-.]\d{1,2}[-.]\d{4})$/.test(
              value,
            )
          )
            return value;
          const before = source.slice(0, offset).slice(-72);
          if (
            !guest ||
            /(?:my (?:friend|wife|husband|colleague)(?:'s|’s)?|passport|\bid (?:card|number)|do not (?:call|contact|use)|don['’]t (?:call|contact|use)|ของเพื่อน|เลขบัตร|ไม่ต้องโทร)[^.!?]*$/i.test(
              before,
            )
          )
            return "[details omitted]";
          if (value.includes("@"))
            return validEmail(value)
              ? remember("email", value)
              : "[invalid email]";
          if (local.test(value)) {
            known.localPhone = value.replace(/\D/g, "");
            return "[local number missing country code]";
          }
          const phone = international(value);
          if (!phone) return "[invalid international number]";
          const label = before
            .match(
              /whats\s?app|วอตส์แอป|call me|phone|mobile|telephone|โทรกลับ|โทรหา|โทรศัพท์|เบอร์โทร/gi,
            )
            ?.at(-1);
          return remember(
            label && !/whats\s?app|วอตส์แอป/i.test(label)
              ? "phone"
              : "WhatsApp",
            phone,
          );
        },
      );
  }
  const history = messages
    .map((m, i) => {
      if (
        m.role === "assistant" &&
        countryCode.test(m.text) &&
        known.localPhone
      )
        known.countryCodeAsked = true;
      return {
        ...m,
        text: redact(m.text, m.role === "guest", messages[i - 1]),
      };
    })
    .slice(-16);
  // A saved WhatsApp number also occupies the legacy phone column.
  for (const data of [profile, details, record]) {
    for (const channel of ["email", "phone", "WhatsApp"] as const) {
      const value = data[channel];
      if (!value) continue;
      if (
        data === record &&
        channel === "phone" &&
        known.WhatsApp === value &&
        details.phone !== value
      ) {
        remember("WhatsApp", value, true);
      } else remember(channel, value, true);
    }
  }
  const last = messages.at(-1);
  const offered =
    last?.role === "assistant" ? confirmationChannel(last.text) : undefined;
  if (
    offered &&
    known[offered] &&
    !(offered === "email" && latest.includes("เบอร์")) &&
    !saved.requested &&
    affirmative.test(latest.trim())
  ) {
    known.acceptedIndex = known.indices[offered];
    known.channels = [offered, ...known.channels.filter((c) => c !== offered)];
  }
  const priorChannel = known.channels[0];
  const priorValue = known[priorChannel];
  const question = redact(latest, true, last);
  known.hasAny = known.channels.length > 0;
  known.hasLocalOnly = !!known.localPhone && !known.hasAny;
  known.confirmed =
    known.acceptedIndex !== undefined ||
    (!!saved.requested &&
      !!priorValue &&
      priorValue === known[priorChannel] &&
      priorChannel === known.channels[0]);
  known.confirmationAsked =
    known.hasAny &&
    messages.some(
      (m) =>
        m.role === "assistant" &&
        confirmationChannel(m.text) === known.channels[0],
    );
  return { history, question, contacts, knownContact: known };
}

export function knownContactPromptSummary(known?: KnownContact) {
  if (!known) return;
  const {
    channels,
    indices,
    confirmed,
    hasAny,
    hasLocalOnly,
    countryCodeAsked,
    confirmationAsked,
  } = known;
  return {
    channels,
    indices,
    confirmed,
    hasAny,
    hasLocalOnly,
    countryCodeAsked,
    confirmationAsked,
    hasName: !!known.name,
  };
}

export function detectLanguage(
  question: string,
  history: Pick<ChatMessage, "role" | "text">[],
) {
  for (const text of [
    question,
    ...history
      .filter((m) => m.role === "guest")
      .reverse()
      .map((m) => m.text),
  ]) {
    const words = text
      .replace(
        /\[.*?\]|(?:https?:\/\/|www\.)\S+|\S+@\S+|\b[a-z]+[-_]?\d[\w-]*\b/gi,
        " ",
      )
      .replace(/[^\p{L}\p{M}]+/gu, " ")
      .trim();
    if (/[ก-ฮ]/.test(words)) return "th";
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(words)) return "ja";
    if (/[가-힣]/.test(words)) return "ko";
    if (/\p{Script=Han}/u.test(words)) return "zh";
    if (
      words &&
      !/^(?:ok|okay|yes|sure|this one)$/i.test(words) &&
      (/^(?:hello|thanks|help|hi|book|price|breakfast|hours|when|why|where|how|what|english)$/i.test(
        words,
      ) ||
        !/^(?:[A-Z]{1,6}|[A-Z][a-z]{1,7})$/.test(words))
    )
      return "en";
  }
  return "en";
}
// Only the indices come from the model. Values come from validated guest turns or saved contact fields.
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
    validName(name) &&
    turns.some(
      (t) =>
        !/\b(?:friend|wife|husband|colleague|owner|booking holder)\b|เพื่อน|เจ้าของ/i.test(
          t,
        ) &&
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
    if (!item) continue;
    if (
      i !== primary &&
      (!prepared.question.includes(`[${item.channel} contact index ${i}]`) ||
        prepared.history.some((m) =>
          m.text.includes(`[${item.channel} contact index ${i}]`),
        ))
    )
      continue;
    details[item.channel] = item.value;
  }
  return details;
}
