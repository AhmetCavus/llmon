import type { MouseEvent } from "react";

/** The lime mark from the design kit. Decorative: the wordmark or context names it. */
export function BrandMark({ size = 32 }: { size?: number }) {
  return <img className="ll-mark" src="/brand/lime.png" width={size} height={size} alt="" />;
}

export function Wordmark({
  href = "/",
  onClick,
}: {
  href?: string;
  onClick?: (event: MouseEvent) => void;
}) {
  return (
    <a className="brand" href={href} onClick={onClick} aria-label="llmon">
      <BrandMark size={32} />
      <span>llmon</span>
    </a>
  );
}
