import { localizeMetadata } from "@/lib/i18n/metadata-copy";
import ServerCopy from "@/components/i18n/ServerCopy";
import StayFeedbackForm from "@/components/mobile/StayFeedbackForm";
import { mobileMetadata } from "@/lib/mobile";

export function generateMetadata() {
  return localizeMetadata(mobileMetadata(
    "Feedback",
    "/feedback",
    "Tell Royal Phuket City Hotel about your stay."
  ));
}

export default function MobileFeedbackPage() {
  return (
    <ServerCopy><div className="mobile-content px-4 pt-[calc(3.5rem+env(safe-area-inset-top,0px)+12px)]">
      <StayFeedbackForm />
    </div></ServerCopy>
  );
}
