import { DomUtils, parseDocument } from "htmlparser2";
import { textAttributes, type TranslateText } from "./copy";

export function translateArticleHtml(html: string, translate: TranslateText): string {
  const document = parseDocument(html);
  const skipped = new Set(["script", "style", "pre", "code", "svg", "iframe", "textarea"]);

  function visit(node: (typeof document.children)[number]) {
    if (node.type === "text") {
      node.data = translate(node.data);
      return;
    }
    if (!DomUtils.isTag(node) || skipped.has(node.name) || node.attribs.translate === "no") return;
    for (const name of textAttributes) {
      if (node.attribs[name]) node.attribs[name] = translate(node.attribs[name]);
    }
    for (const child of node.children) visit(child);
  }

  for (const child of document.children) visit(child);
  return DomUtils.getOuterHTML(document.children);
}
