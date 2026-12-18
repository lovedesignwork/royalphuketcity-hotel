"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { StyledSelect } from "@/components/ui/StyledSelect";
import { type Fact, type ChatMessage } from "@/lib/guest-chat/types";
import {
  brandOptions,
  brandCategories,
  brands,
  isBrand,
  type Brand,
} from "@/lib/guest-chat/brands";
import styles from "./page.module.css";
type Entry = Fact & { updated_at: string; brand: Brand };
type Thread = {
  id: string;
  name: string;
  created_at: string;
  ended_at: string | null;
  summary: string;
  follow_up: boolean;
  chat_channel?: string;
  chatwoot_conversation_id?: number;
  handled: boolean;
  email?: string;
  phone?: string;
  messages?: ChatMessage[];
};
const fresh = {
  brand: "hotel",
  id: "",
  category: "",
  title: "",
  body: "",
  published: false,
  expires_at: null,
  source: null,
  staff_edited: false,
  updated_at: "",
} satisfies Entry;

const time = (v: string) =>
  new Date(v).toLocaleString("en-GB", { timeZone: "Asia/Bangkok" });
async function request(path: string, body?: unknown) {
  const res = await fetch("/api/admin/guest-chat" + path, {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Unable to load.");
  return data;
}
export default function GuestChatAdmin() {
  const [brand, setBrand] = useState<Brand>("hotel");
  const latest = useRef(0);
  const [loading, setLoading] = useState(true);
  const [tab, T] = useState("Conversations"),
    [entries, E] = useState<Entry[]>([]),
    [threads, H] = useState<Thread[]>([]),
    [selected, S] = useState<Thread | null>(null),
    [edit, F] = useState<Entry | null>(null),
    [query, Q] = useState(""),
    [error, A] = useState(""),
    [page, P] = useState(0),
    [total, N] = useState(0),
    [busy, B] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("brand");
    if (isBrand(value)) setBrand(value);
    if (window.location.hash === "#knowledge") T("Guest information");
  }, []);
  const current = edit?.brand ?? brand;
  const categories = brandCategories[current];
  const options = categories.map((value) => ({ value, label: value }));
  function chooseBrand(value: string) {
    if (!isBrand(value) || value === brand) return;
    latest.current++;
    setBrand(value);
    Q("");
    E([]);
    A("");
    setLoading(true);
    window.history.replaceState(
      window.history.state,
      "",
      "?brand=" + value + "#knowledge",
    );
  }
  const load = useCallback(async () => {
    const id = ++latest.current;
    try {
      const data = await request(
        tab === "Conversations"
          ? "?page=" + page
          : "?section=knowledge&brand=" + brand,
      );
      if (id !== latest.current) return;
      if (tab === "Conversations") {
        H(data.items);
        N(data.total);
      } else E(data.items);
    } catch (e) {
      if (id === latest.current) A(String(e));
    } finally {
      if (id === latest.current && tab !== "Conversations") setLoading(false);
    }
  }, [tab, page, brand]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (tab !== "Conversations") return;
    const timer = setInterval(() => void load(), 20000);
    return () => clearInterval(timer);
  }, [tab, load]);
  async function detail(id: string) {
    try {
      S((await request("?id=" + id)).item);
    } catch (e) {
      A(String(e));
    }
  }
  async function save(body: unknown) {
    B(true);
    A("");
    try {
      await request("", body);
      F(null);
      S(null);
      await load();
    } catch (e) {
      A(String(e));
    } finally {
      B(false);
    }
  }
  return (
    <section className={styles.page}>
      <h1>Royal Phuket City live chat</h1>
      <div className={styles.bar}>
        {["Conversations", "Guest information"].map((v) => (
          <button
            key={v}
            disabled={busy}
            aria-pressed={tab === v}
            onClick={() => {
              T(v);
              window.history.replaceState(
                window.history.state,
                "",
                "?brand=" + brand + (v === "Conversations" ? "" : "#knowledge"),
              );
              F(null);
              S(null);
              A("");
            }}
          >
            {v}
          </button>
        ))}
        <Link href={"/admin/guest-chat/test?brand=" + current}>
          Test Siriya (New)
        </Link>
      </div>
      {error && <p role="alert">{error}</p>}
      {tab === "Conversations" ? (
        selected ? (
          <article>
            <button onClick={() => S(null)}>Back to conversations</button>
            <h2>{selected.name}</h2>
            {selected.chat_channel && (
              <p>
                {selected.chat_channel} · Chatwoot #
                {selected.chatwoot_conversation_id}
              </p>
            )}
            <p>
              {[selected.email, selected.phone].filter(Boolean).join(" · ") ||
                "No contact details shared"}
            </p>
            <p>{selected.summary}</p>
            {selected.follow_up && !selected.handled && (
              <button
                disabled={busy}
                onClick={() => save({ action: "handled", id: selected.id })}
              >
                Mark follow-up handled
              </button>
            )}
            <h3>Transcript</h3>
            {selected.messages?.map((m, i) => (
              <p key={i}>
                <b>{m.role === "guest" ? selected.name : "Siriya (New)"}</b>
                <br />
                {m.text}
              </p>
            ))}
          </article>
        ) : (
          <>
            <h2>Conversations</h2>
            {!threads.length && <p>No conversations on this page.</p>}
            {threads.map((t) => (
              <button
                className={styles.row}
                key={t.id}
                onClick={() => detail(t.id)}
              >
                <b>{t.name}</b>
                <small>
                  {t.chat_channel && t.chat_channel + " · "}
                  {time(t.created_at)} ·{" "}
                  {t.follow_up
                    ? t.handled
                      ? "Handled"
                      : "Follow-up requested"
                    : t.ended_at
                      ? "Ended"
                      : "Open"}
                </small>
                <span>{t.summary || "Chat started"}</span>
              </button>
            ))}
            <div className={styles.bar}>
              <button disabled={!page} onClick={() => P(page - 1)}>
                Previous
              </button>
              <button
                disabled={(page + 1) * 30 >= total}
                onClick={() => P(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )
      ) : edit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save(edit);
          }}
        >
          <h2>
            {edit.id ? "Edit guest information" : "Add guest information"}
          </h2>
          <div className={styles.fields}>
            <StyledSelect
              label="Brand"
              value={current}
              options={brandOptions}
              disabled={!!edit.id || busy}
              onChange={(value) => {
                if (!edit.id && isBrand(value) && value !== current) {
                  chooseBrand(value);
                  F({ ...edit, brand: value, category: "", published: false });
                }
              }}
            />
            <StyledSelect
              label="Category"
              value={edit.category}
              options={options}
              onChange={(category) => F({ ...edit, category })}
            />
          </div>
          <label>
            Title
            <input
              required
              value={edit.title}
              onChange={(e) => F({ ...edit, title: e.target.value })}
            />
          </label>
          <label>
            Information for guests
            <textarea
              rows={10}
              maxLength={current === "hotel" ? 150000 : 6000}
              required
              value={edit.body}
              onChange={(e) => F({ ...edit, body: e.target.value })}
            />
          </label>
          {edit.source && (
            <a href={edit.source} target="_blank" rel="noreferrer">
              View source page
            </a>
          )}
          <StyledSelect
            label="Availability"
            value={edit.expires_at ? "temporary" : "ongoing"}
            options={[
              { value: "ongoing", label: "Ongoing" },
              { value: "temporary", label: "Until midnight in Phuket today" },
            ]}
            onChange={(v) => {
              const date = new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Bangkok",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
              }).format(new Date());
              F({
                ...edit,
                expires_at:
                  v === "temporary"
                    ? new Date(date + "T23:59:59+07:00").toISOString()
                    : null,
              });
            }}
          />
          {edit.expires_at && (
            <small>Expires {time(edit.expires_at)} Phuket time</small>
          )}
          <label>
            <input
              type="checkbox"
              checked={edit.published}
              onChange={(e) => F({ ...edit, published: e.target.checked })}
            />{" "}
            Published for guest answers at {brands[current]} only
          </label>
          <div className={styles.bar}>
            <button
              type="submit"
              disabled={
                busy ||
                !edit.category ||
                (current !== "hotel" && edit.body.length > 6000)
              }
            >
              Save information
            </button>
            <button type="button" disabled={busy} onClick={() => F(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className={styles.filters}>
            <StyledSelect
              label="Brand"
              value={brand}
              options={brandOptions}
              onChange={chooseBrand}
            />
            <label>
              Search guest information
              <input
                aria-label="Search guest information"
                placeholder="Search guest information"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
            </label>
            <button
              className={styles.add}
              onClick={() => F({ ...fresh, brand })}
            >
              Add information
            </button>
          </div>
          <p className={styles.note} role="status">
            {loading
              ? "Loading information…"
              : brand === "hotel"
                ? "These entries are used by Royal Phuket City Hotel only."
                : (entries.length ? "" : "No staff entries yet. ") +
                  brands[brand] +
                  " also uses its website " +
                  (brand === "spa" ? "treatment list." : "menu.")}
          </p>
          {!loading &&
            query &&
            !entries.some((x) =>
              (x.title + " " + x.body)
                .toLowerCase()
                .includes(query.toLowerCase()),
            ) && <p>No matching information for {brands[brand]}.</p>}
          {categories.map((c) => {
            const rows = entries.filter(
              (x) =>
                x.brand === brand &&
                x.category === c &&
                (x.title + " " + x.body)
                  .toLowerCase()
                  .includes(query.toLowerCase()),
            );
            return (
              rows.length > 0 && (
                <details key={c} open={query ? true : undefined}>
                  <summary>
                    {c} ({rows.length})
                  </summary>
                  {rows.map((x) => (
                    <button
                      key={x.id}
                      className={styles.row}
                      onClick={() => F(x)}
                    >
                      <b>{x.title}</b>
                      <small>
                        {!x.published
                          ? "Draft"
                          : x.expires_at &&
                              Date.parse(x.expires_at) <= Date.now()
                            ? "Expired"
                            : "Published"}
                      </small>
                    </button>
                  ))}
                </details>
              )
            );
          })}
        </>
      )}
    </section>
  );
}
