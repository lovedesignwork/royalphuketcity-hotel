import { localizeMetadata } from "@/lib/i18n/metadata-copy";
import ServerCopy from "@/components/i18n/ServerCopy";
import { Suspense } from "react";
import { mobileMetadata } from "@/lib/mobile";
import SpaBookingForm from "@/components/mobile/SpaBookingForm";

export function generateMetadata() {
  return localizeMetadata(mobileMetadata(
    "Book spa",
    "/spa/book",
    "Reserve a Royal Wellness Spa treatment during your stay."
  ));
}

export default function MobileSpaBookPage() {
  return (
    <ServerCopy><div className="mobile-content px-4 pt-[calc(3.5rem+env(safe-area-inset-top,0px)+12px)]">
      <Suspense fallback={<p className="text-sm text-[var(--m-muted)]">Loading booking form...</p>}>
        <SpaBookingForm />
      </Suspense>
    </div></ServerCopy>
  );
}
