import { Fragment, type ReactNode } from "react";
import { fmt, lookup } from "./catalog";

type Tag = (children: ReactNode) => ReactNode;

function render(template: string, tags: Record<number, Tag>, args: unknown[], locale: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /<(\d+)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(template))) {
    if (match.index > last) nodes.push(fmt(template.slice(last, match.index), args, locale));
    const tag = tags[Number(match[1])];
    const children = render(match[2], tags, args, locale, `${keyPrefix}${i}.`);
    nodes.push(<Fragment key={`${keyPrefix}${i++}`}>{tag ? tag(children) : children}</Fragment>);
    last = match.index + match[0].length;
  }
  if (last < template.length) nodes.push(fmt(template.slice(last), args, locale));
  return nodes;
}

/**
 * A sentence with inline markup in the page's language. Markup is written as
 * numbered tags (`<0>terms</0>`) that the caller renders; values as `{0}`.
 * Values are filled after the markup is read, so they can never inject markup.
 */
export function RichText({
  locale,
  en,
  pl,
  tags = {},
  args = [],
}: {
  locale: string;
  en: string;
  pl?: string;
  tags?: Record<number, Tag>;
  args?: unknown[];
}) {
  const template = locale === "en" ? en : locale === "pl" && pl !== undefined ? pl : (lookup(locale, en) ?? en);
  return <>{render(template, tags, args, locale, "")}</>;
}
