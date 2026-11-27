import { BRAND } from "../../shared/brand";

// The DEPLOYED mark: a box with a check whose long arm leaves through the open corner.
// The build passed and the product left the box.
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg data-mark className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {/* the box, open at the top right */}
      <path
        d="M36 9H20A11 11 0 0 0 9 20v24a11 11 0 0 0 11 11h24a11 11 0 0 0 11-11V30"
        style={{ fill: "none", stroke: "var(--text)", strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" }}
      />
      {/* the check, shipping out */}
      <path d="M20 31.5 28.5 40 49 15.5" style={{ fill: "none", stroke: "var(--pass)", strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" }} />
      {/* the arrowhead at the open corner */}
      <path d="M41.5 8.5 57 6.8 55.3 22.3Z" style={{ fill: "var(--pass)" }} />
    </svg>
  );
}

export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <span className="wordmark">
      <Mark size={size} />
      <span>{BRAND.name.toLowerCase()}</span>
    </span>
  );
}
