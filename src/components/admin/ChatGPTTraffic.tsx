import { useEffect, useState } from "react";
import { ChatText } from "@phosphor-icons/react";
import type { BrandAnalyticsReport } from "@/lib/ga4-types";

const date = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export function ChatGPTTraffic({ report }: { report: BrandAnalyticsReport }) {
  const { chatgptSessions: sessions, chatgptEngagedSessions: engaged } = report;
  if (report.brand !== "hotel" || sessions == null || engaged == null) return null;
  return (
    <section aria-label="ChatGPT traffic" className="ga-chatgpt">
      <div>
        <h3><ChatText size={18} aria-hidden="true" />ChatGPT traffic</h3>
        <p>Google Analytics · {date(report.startDate)} – {date(report.endDate)}</p>
      </div>
      <dl>
        <div><dt>Sessions</dt><dd>{sessions.toLocaleString()}</dd></div>
        <div><dt>Engaged sessions</dt><dd>{engaged.toLocaleString()}</dd></div>
        <div><dt>Engagement rate</dt><dd>{sessions ? (engaged / sessions).toLocaleString("en-GB", { style: "percent", maximumFractionDigits: 2 }) : "N/A"}</dd></div>
      </dl>
    </section>
  );
}

// Keep Google's slower request separate from the overview's 30-second refresh.
export function OverviewChatGPT({ refresh }: { refresh: number }) {
  const [report, setReport] = useState<BrandAnalyticsReport | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/admin/analytics?brand=hotel&range=30d", {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) throw new Error("Report unavailable");
        const body: BrandAnalyticsReport = await response.json();
        if (body.brand !== "hotel" || body.range !== "30d" || body.chatgptSessions == null || body.chatgptEngagedSessions == null) {
          throw new Error("Incomplete report");
        }
        if (!controller.signal.aborted) {
          setReport(body);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [refresh]);

  if (failed) return <p className="ga-explanation" role="status">ChatGPT sessions are unavailable. Refresh the overview to retry.</p>;
  return report ? <ChatGPTTraffic report={report} /> : <p className="ga-explanation" role="status">Loading ChatGPT sessions…</p>;
}
