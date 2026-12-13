"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import type { ActiveLocale } from "@/config/locales";
import { prefixHrefWithLocale, useLocale } from "@/context/LocaleContext";

export interface LocaleLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">,
    Omit<LinkProps, "href"> {
  href: string;
  localeOverride?: ActiveLocale;
  children: ReactNode;
}

export function LocaleLink({
  href,
  localeOverride,
  children,
  ...rest
}: LocaleLinkProps) {
  const { locale } = useLocale();
  const targetLocale = localeOverride ?? locale;
  const localizedHref = prefixHrefWithLocale(href, targetLocale);

  return (
    <Link href={localizedHref} {...rest}>
      {children}
    </Link>
  );
}
