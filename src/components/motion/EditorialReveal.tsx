import type { ReactNode } from "react";

export interface EditorialRevealProps {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}

/** Plain wrapper: content is never hidden behind a scroll animation. */
export function EditorialReveal({
  children,
  className,
  as: Tag = "div",
}: EditorialRevealProps) {
  return <Tag className={className}>{children}</Tag>;
}
