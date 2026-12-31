"use client";

import { useState } from "react";
import { StyledSelect } from "@/components/ui/StyledSelect";
import type { FestiveRecord } from "@/lib/twist-festive";

const filters = [
  { value: "confirmed", label: "Paid and staff bookings" },
  { value: "party", label: "Paid After Party tickets" },
  { value: "all", label: "All records" },
  { value: "pending", label: "Pending payment" },
  { value: "released", label: "Released" },
  { value: "paid_conflict", label: "Payment needs review" },
];

const statusLabels = {
  paid: "Paid", staff_confirmed: "Staff confirmed", pending: "Pending payment",
  released: "Released", paid_conflict: "Payment needs review",
};

const packages: Record<string, string> = {
  dj_free_flow: "After Party", after_party: "After Party",
  buffet_after_party: "Dinner and After Party", dinner: "Buffet dinner", buffet: "Buffet dinner",
};

export function FestiveHistory({ records }: { records: FestiveRecord[] }) {
  const [filter, setFilter] = useState("confirmed");
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const matches = records.filter(record => {
    if (term && ![record.guest_name, record.booking_reference, record.table_id]
      .some(field => field?.toLowerCase().includes(term))) return false;
    if (filter === "all") return true;
    if (filter === "confirmed") return record.status === "paid" ||
      (record.status === "staff_confirmed" && record.staff_source !== "house");
    if (filter === "party") return record.status === "paid" &&
      ["dj_free_flow", "after_party", "buffet_after_party"].includes(record.package_id ?? "");
    return record.status === filter;
  });

  return <details className="mb-6 min-w-0 rounded-xl border border-gray-200 bg-white">
    <summary className="cursor-pointer px-4 py-4 font-semibold sm:px-5">
      Booking history including After Party ({records.length} records)
    </summary>
    <div className="grid items-end gap-3 border-y border-gray-200 bg-[#faf9f6] p-4 sm:grid-cols-2">
      <label className="min-w-0 text-xs font-medium text-gray-600">
        Guest name, reference or table
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} autoComplete="off"
          className="mt-1.5 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus-visible:outline-2 focus-visible:outline-[#6d573e]" />
      </label>
      <StyledSelect label="Show" value={filter} options={filters} onChange={setFilter} />
    </div>
    <p role="status" className="px-4 py-3 text-sm text-gray-600">
      {matches.length} of {records.length} records
    </p>
    <ul aria-label="Booking history" className="max-h-[55dvh] divide-y divide-gray-200 overflow-y-auto border-t border-gray-200">
      {matches.map(record => <li key={record.id}
        className="grid min-w-0 gap-2 px-4 py-3 text-sm sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="font-semibold">{record.guest_name || (record.staff_source === "house" ? "House block" : "No guest name")}</p>
          {record.booking_reference && <p className="text-xs text-gray-600">{record.booking_reference}</p>}
        </div>
        <div>
          <p>{packages[record.package_id ?? ""] ?? "Table reservation"}</p>
          <p className="text-xs text-gray-600">
            {record.table_id && <span className="mr-2">Table {record.table_id}</span>}
            {record.guests != null && <span>{record.guests} {record.guests === 1 ? "guest" : "guests"}</span>}
          </p>
        </div>
        <p className={record.status === "paid" ? "font-semibold text-emerald-800" : "font-medium text-gray-700"}>
          {record.staff_source === "house" && record.status === "staff_confirmed" ? "Held by staff" : statusLabels[record.status]}
        </p>
      </li>)}
    </ul>
  </details>;
}
