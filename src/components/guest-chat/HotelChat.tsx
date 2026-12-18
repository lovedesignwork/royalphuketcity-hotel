"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChatCircleDots,
  X,
  ArrowUp,
  ArrowRight,
  CaretDown,
} from "@phosphor-icons/react";
import Image from "next/image";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { greeting, type ChatView } from "@/lib/guest-chat/types";
import s from "./hotel-chat.module.css";

export default function HotelChat() {
  const th = useLocale().locale === "th";
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  const [chat, setChat] = useState<ChatView | null>(null),
    [newChat, setNewChat] = useState(false);
  const [message, setMessage] = useState(""),
    input = useRef<HTMLInputElement>(null),
    [pending, setPending] = useState("");
  const panel = useRef<HTMLDialogElement>(null),
    launcher = useRef<HTMLButtonElement>(null),
    log = useRef<HTMLDivElement>(null);
  const turn = useRef({ id: "", text: "" }),
    lock = useRef(false);
  useEffect(() => {
    const button = launcher.current;
    if (!button) return;
    let raf = 0;
    const sizes = new ResizeObserver(() => schedule());
    const position = () => {
      let bottom = 16;
      let hidden = false;
      for (const el of document.querySelectorAll<HTMLElement>(
        '[role="dialog"],dialog[open],.mobile-tabbar,[data-chat-obstacle]',
      )) {
        if (
          el === panel.current ||
          el.closest("[data-hotel-chat]") ||
          !el.getClientRects().length
        )
          continue;
        sizes.observe(el);
        const r = el.getBoundingClientRect();
        if (el.matches('[aria-modal="true"],dialog[open]')) {
          hidden = true;
          break;
        }
        if (
          r.right > innerWidth - (button.offsetWidth || 160) - 26 &&
          r.left < innerWidth &&
          r.bottom > innerHeight / 2
        )
          bottom = Math.max(
            bottom,
            innerHeight - r.top + 10,
            (parseFloat(getComputedStyle(el).bottom) || 0) +
              el.offsetHeight +
              10,
          );
      }
      if (document.body.classList.contains("mobile-app-body"))
        bottom = Math.max(bottom, 85);
      button.style.bottom =
        "max(" + bottom + "px, env(safe-area-inset-bottom))";
      button.hidden = hidden || bottom > innerHeight - 90;
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(position);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open", "aria-modal", "class"],
    });
    window.addEventListener("resize", schedule);
    window.addEventListener("animationend", schedule);
    schedule();
    return () => {
      sizes.disconnect();
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("animationend", schedule);
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    let active = true;
    panel.current?.showModal();
    if (lock.current) return;
    fetch("/api/guest-chat", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const d = await r.json();
        if (active) {
          setChat(d.chat);
          setNewChat(false);
          setBusy("");
        }
      })
      .catch(() => {
        if (active) {
          setError(
            "Could not reconnect. Close and reopen the chat to try again.",
          );
          setBusy("offline");
        }
      });
    return () => {
      active = false;
    };
  }, [open]);
  useEffect(() => {
    if (open && !busy && !pending)
      input.current?.focus({ preventScroll: true });
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat, pending, busy, open]);
  function close() {
    if (busy === "loading") setBusy("");
    panel.current?.close();
    setOpen(false);
    launcher.current?.focus();
  }
  async function submit(action: string, detail: Record<string, string> = {}) {
    if (lock.current) return;
    lock.current = true;
    setBusy(action);
    setError("");
    try {
      const started = performance.now();
      const result = await fetch("/api/guest-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          chatId: newChat ? undefined : chat?.id,
          ...detail,
        }),
      });
      const data = await result.json();
      if (!result.ok) throw Error(data.error || "Please try again.");
      if (
        action === "message" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        await new Promise((r) =>
          setTimeout(r, Math.max(0, 620 - (performance.now() - started))),
        );
      setChat(data.chat);
      setNewChat(false);
      if (action === "message") {
        setMessage("");
        turn.current = { id: "", text: "" };
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to reconnect. Please try again.",
      );
    } finally {
      setBusy("");
      setPending("");
      lock.current = false;
    }
  }
  const activeChat = newChat ? null : chat;
  return (
    <div data-hotel-chat>
      <button
        type="button"
        className={s.launch}
        ref={launcher}
        aria-label={th ? "แชตกับเรา" : "Chat with us"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setError("");
          if (!lock.current) setBusy("loading");
          setOpen(true);
        }}
      >
        <ChatCircleDots size={24} weight="duotone" aria-hidden="true" />
        <span>{th ? "แชตกับเรา" : "Chat with us"}</span>
      </button>
      {open && (
        <dialog
          data-guest-chat-panel
          ref={panel}
          className={s.panel}
          aria-labelledby="rpc-chat-title"
          onCancel={close}
          onClick={(e) => {
            if (e.target === panel.current) {
              const r = panel.current.getBoundingClientRect();
              if (
                e.clientX < r.left ||
                e.clientX > r.right ||
                e.clientY < r.top ||
                e.clientY > r.bottom
              )
                close();
            }
          }}
        >
          <div className={s.shell}>
            <header className={s.head}>
              <div className={s.brand}>
                <Image
                  src="/images/rpc-icon.svg"
                  width={38}
                  height={38}
                  alt=""
                />
                <div>
                  <h2 id="rpc-chat-title">Royal Phuket City</h2>
                  <p>{th ? "บริการผู้เข้าพัก" : "Guest services"}</p>
                </div>
              </div>
              <button
                aria-label={th ? "ย่อแชต" : "Minimize chat"}
                onClick={close}
              >
                <CaretDown size={21} />
              </button>
            </header>
            {busy === "loading" ? (
              <p className={s.pad} role="status">
                {th ? "กำลังเปิดแชต…" : "Opening your chat…"}
              </p>
            ) : (
              <>
                <div
                  className={s.messages}
                  ref={log}
                  role="log"
                  aria-live="polite"
                >
                  <div className={s.person}>
                    <Image
                      src="/images/lisa-guest-assistant.webp"
                      width={36}
                      height={36}
                      alt=""
                    />
                    <div>
                      <b>Siriya (New)</b>
                      <small>
                        {th ? "ผู้ช่วย AI ของโรงแรม" : "Hotel AI assistant"}
                      </small>
                    </div>
                  </div>
                  <p className={s.bubble}>
                    {th ? "สวัสดีค่ะ Siriya (New) ค่ะ มีอะไรให้ช่วยไหมคะ" : greeting}
                  </p>
                  {activeChat?.messages.map((m, i) => (
                    <div
                      key={m.turn + i}
                      className={m.role === "guest" ? s.mine : s.bubble}
                    >
                      <span className="sr-only">
                        {m.role === "guest" ? "You" : "Siriya (New)"}:{" "}
                      </span>
                      {m.text}
                    </div>
                  ))}
                  {pending && <p className={s.mine}>{pending}</p>}
                  {busy === "message" && (
                    <div role="status" className={s.typing}>
                      {th ? "Siriya (New) กำลังพิมพ์" : "Siriya (New) is writing"} <i />
                      <i />
                      <i />
                    </div>
                  )}
                  {activeChat?.ended_at && (
                    <p className={s.note}>
                      {th ? "จบการสนทนาแล้ว" : "This conversation has ended."}
                    </p>
                  )}
                </div>
                {activeChat?.ended_at ? (
                  <button
                    className={s.primary}
                    onClick={() => {
                      setMessage("");
                      setNewChat(true);
                    }}
                  >
                    {th ? "เริ่มแชตใหม่" : "Start another chat"}{" "}
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <div className={s.compose}>
                    <div className={s.actions}>
                      <small className={s.note}>
                        {th
                          ? "โรงแรมเก็บประวัติแชตเพื่อดูแลคำขอของคุณ"
                          : "The hotel saves this chat for guest service."}{" "}
                        <a
                          href="/privacy-policy"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {th ? "ความเป็นส่วนตัว" : "Privacy"}
                        </a>
                      </small>
                      {activeChat && (
                        <button disabled={!!busy} onClick={() => submit("end")}>
                          {th ? "จบแชต" : "End chat"}
                        </button>
                      )}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = message.trim();
                        if (!text || busy) return;
                        if (turn.current.text !== text)
                          turn.current = { text, id: crypto.randomUUID() };
                        setPending(text);
                        void submit("message", {
                          message: text,
                          turn: turn.current.id,
                        });
                      }}
                    >
                      <input
                        ref={input}
                        aria-label={th ? "ข้อความของคุณ" : "Your message"}
                        placeholder={th ? "พิมพ์ข้อความ…" : "Write a message…"}
                        maxLength={1200}
                        value={pending ? "" : message}
                        onChange={(e) => setMessage(e.target.value)}
                        readOnly={!!busy}
                      />
                      <button
                        disabled={!message.trim() || !!busy}
                        aria-label={th ? "ส่งข้อความ" : "Send message"}
                      >
                        <ArrowUp size={20} />
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
            {error && (
              <div className={s.error} role="alert">
                {error}
                <button
                  aria-label="Dismiss message"
                  onClick={() => setError("")}
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
