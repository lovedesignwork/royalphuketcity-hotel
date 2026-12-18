"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { greeting } from "@/lib/guest-chat/types";
import {
  brandOptions,
  brands,
  isBrand,
  type Brand,
} from "@/lib/guest-chat/brands";
import { StyledSelect } from "@/components/ui/StyledSelect";
import styles from "../page.module.css";

type Turn = { question: string; text: string; source: string; offer: boolean };

export default function TestSiriyaPage() {
  const [brand, setBrand] = useState<Brand>("hotel");
  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get("brand");
    if (isBrand(b)) setBrand(b);
  }, []);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  async function ask(value: string, previous: Turn[]) {
    const message = value.trim();
    if (!message || lock.current) return;
    lock.current = true;
    setError("");
    setPending(message);
    try {
      const history = previous.slice(-5).flatMap((t) => [
        { role: "guest", text: t.question },
        { role: "assistant", text: t.text },
      ]);
      const res = await fetch("/api/admin/guest-chat", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          brand,
          question: message,
          history,
        }),
      });
      if (res.status === 401 || res.status === 403)
        throw Error(
          "Your dashboard session has expired. Sign in again to continue.",
        );
      const data = await res.json();
      if (!res.ok) throw Error(data.error || "Could not test this question.");
      setTurns([
        ...previous,
        {
          question: message,
          text: data.text,
          source: data.source,
          offer: data.offer,
        },
      ]);
      setQuestion("");
      input.current?.focus();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not reach Siriya (New). Please try again.",
      );
    } finally {
      lock.current = false;
      setPending("");
    }
  }

  return (
    <section className={styles.page}>
      <h1>Test Siriya (New)</h1>
      <div className={styles.testBrand}>
        <StyledSelect
          label="Brand"
          value={brand}
          options={brandOptions}
          disabled={!!pending}
          onChange={(value) => {
            if (!isBrand(value) || value === brand || lock.current) return;
            setBrand(value);
            setTurns([]);
            setQuestion("");
            setError("");
            window.history.replaceState(
              window.history.state,
              "",
              "?brand=" + value,
            );
          }}
        />
      </div>
      <p>
        Testing {brands[brand]} with its live guest information. Switching
        brands starts a new test. No staff notifications are sent.
      </p>
      <div className={styles.bar}>
        <Link
          href={"/admin/guest-chat?brand=" + brand + "#knowledge"}
          target="_blank"
          rel="noopener"
        >
          Edit guest information (opens a new tab)
        </Link>
        {turns.length > 0 && (
          <button
            disabled={!!pending}
            onClick={() => {
              setTurns([]);
              setQuestion("");
              setError("");
              input.current?.focus();
            }}
          >
            Start a new test
          </button>
        )}
      </div>
      <div
        className={styles.testLog}
        role="log"
        aria-label="Test conversation"
        aria-live="polite"
      >
        <p>
          <strong>Siriya (New)</strong>
          <br />
          {greeting}
        </p>
        {turns.map((t, i) => (
          <article key={i}>
            <p>
              <strong>You</strong>
              <br />
              {t.question}
            </p>
            <p>
              <strong>Siriya (New)</strong>
              <br />
              {t.text}
            </p>
            {t.source && (
              <a href={t.source} target="_blank" rel="noopener noreferrer">
                View source page
              </a>
            )}
            {t.offer && <small>Guest follow-up would be offered here.</small>}
          </article>
        ))}
        {pending && (
          <p role="status">
            <strong>You</strong>
            <br />
            {pending}
            <br />
            Siriya (New) is writing…
          </p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(question, turns);
        }}
      >
        <label htmlFor="lisa-test-question">Guest question</label>
        <input
          ref={input}
          id="lisa-test-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={1200}
          required
          readOnly={!!pending}
          autoComplete="off"
        />
        <div className={styles.bar}>
          <button type="submit" disabled={!!pending || !question.trim()}>
            Ask Siriya (New)
          </button>
          {turns.length > 0 && (
            <button
              type="button"
              disabled={!!pending}
              onClick={() =>
                void ask(turns[turns.length - 1].question, turns.slice(0, -1))
              }
            >
              Retry last question
            </button>
          )}
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
