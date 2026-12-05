"use client";

import type { ReactNode } from "react";
import { translateTree } from "@/lib/i18n/copy";
import { useCopy } from "./LocaleProvider";

export default function ClientCopy({ children }: { children: ReactNode }) {
  const translate = useCopy();
  return translate ? translateTree(children, translate) : children;
}
