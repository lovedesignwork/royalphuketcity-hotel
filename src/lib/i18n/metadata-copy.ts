import type { Metadata } from "next";
import { getPageTranslator } from "./server-copy";
import type { TranslateText } from "./copy";

function translateTitle<T extends Metadata["title"]>(title: T, translate: TranslateText): T {
  if (typeof title === "string") return translate(title) as T;
  if (!title) return title;
  const result = { ...(title as Exclude<Metadata["title"], string | null | undefined>) };
  if ("default" in result) result.default = translate(result.default);
  if ("absolute" in result) result.absolute = translate(result.absolute);
  if ("template" in result && result.template) result.template = translate(result.template);
  return result as T;
}

export async function localizeMetadata(metadata: Metadata): Promise<Metadata> {
  const translate = await getPageTranslator();
  if (!translate) return metadata;
  const { title, description, openGraph, twitter } = metadata;
  const text = (value: string | null | undefined) => typeof value === "string" ? translate(value) : value;
  return {
    ...metadata,
    title: translateTitle(title, translate),
    description: text(description),
    openGraph: openGraph && {
      ...openGraph,
      title: translateTitle(openGraph.title, translate),
      description: text(openGraph.description) ?? undefined,
    },
    twitter: twitter && {
      ...twitter,
      title: translateTitle(twitter.title, translate),
      description: text(twitter.description) ?? undefined,
    },
  };
}
