import ServerCopy from "@/components/i18n/ServerCopy";
import WebsiteChat from "@/components/WebsiteChat";
import { getLocale } from "@/lib/i18n/get-locale";
import { guestChatEnabled } from "@/lib/guest-chat/enabled";
import BottomTabBar from "./BottomTabBar";
import MobileAppBodyClass from "./MobileAppBodyClass";
import MobileHeader from "./MobileHeader";

export default async function MobileAppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    <ServerCopy><div className="mobile-app">
      <MobileAppBodyClass />
      <div className="mobile-app-frame">
        <MobileHeader />
        <main>{children}</main>
        <BottomTabBar />
        {guestChatEnabled && <WebsiteChat thai={locale === "th"} />}
      </div>
    </div></ServerCopy>
  );
}
