import ServerCopy from "@/components/i18n/ServerCopy";
export default function SnapRow({ children }: { children: React.ReactNode }) {
  return <ServerCopy><div className="mobile-snap px-4">{children}</div></ServerCopy>;
}
