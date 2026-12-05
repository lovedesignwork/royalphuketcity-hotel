import { cloneElement, isValidElement, type ReactNode } from "react";

export type Catalog = Record<string, string>;
export type TranslateText = (text: string) => string;

export const normalizeCopy = (text: string) => text.replace(/\s+/g, " ").trim();
export const textAttributes = ["alt", "aria-label", "placeholder", "title"] as const;

const copyProps = ["description", "label", "subtitle", "imageAlt", "ariaLabel", "caption"];
const skipTags = new Set(["script", "style", "pre", "code", "svg", "iframe", "textarea"]);

export function createTranslator(catalog: Catalog): TranslateText {
  const caseInsensitive = new Map(Object.entries(catalog).map(([key, value]) => [key.toLowerCase(), value]));
  return (text) => {
    if (!/[A-Za-z]{2}/.test(text)) return text;
    const key = normalizeCopy(text);
    const translated = Object.hasOwn(catalog, key) ? catalog[key] : caseInsensitive.get(key.toLowerCase());
    if (!translated) return text;
    return text.slice(0, text.length - text.trimStart().length) + translated + text.slice(text.trimEnd().length);
  };
}

export function translateTree(node: ReactNode, translate: TranslateText): ReactNode {
  if (typeof node === "string") return translate(node);
  if (Array.isArray(node)) {
    const children = node.map((child) => translateTree(child, translate));
    return children.some((child, index) => child !== node[index]) ? children : node;
  }
  if (!isValidElement<Record<string, unknown>>(node)) return node;
  const { type, props } = node;
  const intrinsic = typeof type === "string";
  if (props.translate === "no" || props.contentEditable || (intrinsic && skipTags.has(type))) return node;

  let changes: Record<string, unknown> | undefined;
  for (const name of intrinsic ? textAttributes : [...textAttributes, ...copyProps]) {
    const value = props[name];
    if (typeof value !== "string") continue;
    const result = translate(value);
    if (result !== value) (changes ??= {})[name] = result;
  }
  if (props.children !== undefined) {
    const result = translateTree(props.children as ReactNode, translate);
    if (result !== props.children) {
      (changes ??= {}).children = result;
      if (type === "option" && props.value === undefined && typeof props.children === "string") {
        changes.value = props.children;
      }
    }
  }
  return changes ? cloneElement(node, changes) : node;
}
