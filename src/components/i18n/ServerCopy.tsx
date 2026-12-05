import type { ReactNode } from "react";
import { getPageTranslator } from "@/lib/i18n/server-copy";
import { translateTree } from "@/lib/i18n/copy";

export default async function ServerCopy({ children }: { children: ReactNode }) {
  const translate = await getPageTranslator();
  return translate ? translateTree(children, translate) : children;
}
