import { useEffect, useState } from "react";
import { ChatText } from "@phosphor-icons/react";
import type { BrandAnalyticsReport } from "@/lib/ga4-types";

const date = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export function ChatGPTTraffic({ report }: { report: BrandAnalyticsReport }) {
  const { chatgptSessions: sessions, chatgptEngagedSessions: engaged } = report;
  if (sessions == null || engaged == null) return null;
  const detail = report.diningTraffic;
  const conversions = [
    ["reservation_click", "Reserve clicks"], ["reservation_request", "Table requests"],
    ...(report.brand === "twist" ? [["festive_booking_confirmed", "Paid event bookings"]] : []), ["phone_click", "Calls clicked"],
    ["line_click", "LINE clicks"], ["contact_inquiry", "Enquiries"],
  ];
  const peak = Math.max(1, ...(detail?.daily.map(row => row.value) ?? []));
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
        {detail && <div><dt>Key events</dt><dd>{detail.keyEvents.toLocaleString()}</dd></div>}
      </dl>
      {detail && <div className="ga-twist">
        <p>Complete days in {report.timeZone}. Sessions from chatgpt.com, www.chatgpt.com and chat.openai.com are included in overall traffic. No crawler or raw referral counts are added.</p>
        <h4>Daily ChatGPT sessions</h4>
        <div className="ga-bars" aria-hidden="true">{detail.daily.map(row => <span key={row.name} title={date(row.name) + " · " + row.value} style={{height: (100 * row.value / peak) + "%"}} />)}</div>
        <details><summary>Daily figures</summary>{detail.daily.map(row => <p key={row.name}>{date(row.name)} · {row.value}</p>)}</details>
        <div className="ga-twist-grid">
          <div><h4>Top ChatGPT landing pages</h4>
            {detail.landing.length ? detail.landing.map(row => <p key={row.name}>{row.name} · {row.value} sessions</p>) : <p>No landing pages reported.</p>}
            <h4>Other assistant sessions by source</h4>
            {detail.other.length ? detail.other.map(row => <p key={row.name}>{row.name} · {row.value}</p>) : <p>No other recognized sources reported.</p>}
          </div>
          <div><h4>Reservation and contact events</h4>
            <table><thead><tr><th>Action</th><th>ChatGPT</th><th>All sources</th></tr></thead>
            <tbody>{conversions.map(([name,label]) => <tr key={name}><th scope="row">{label}</th>
              {[detail.actions,detail.allActions].map((rows,i) => <td key={i}>{rows.find(row => row.name === name)?.value ?? 0}</td>)}</tr>)}</tbody></table>
            <p>Requests await staff confirmation. {report.brand === "yanlong" ? "Confirmed bookings are not measured. Action tracking began on 16 December 2026." : "Paid event bookings require a successful payment return. Tracking began in December 2026."} Earlier activity is unavailable.</p>
          </div>
        </div>
      </div>}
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
