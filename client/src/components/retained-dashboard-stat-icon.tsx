import type { ReactNode, SVGProps } from "react";

type RetainedDashboardStatIconName = "clock" | "workout" | "streak" | "mid-range";

const artwork: Record<RetainedDashboardStatIconName, ReactNode> = {
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
      <path d="M8 2.8h8" />
    </>
  ),
  workout: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4M8.5 9h7M8.5 13h3" />
      <path d="m13.5 16 1.6 1.6 3-3.2" />
    </>
  ),
  streak: (
    <>
      <path d="M13.1 3.5c.5 2.6-.4 4.1-2 5.7-.5-1.4-1.4-2.3-2.6-2.8.1 2-2.9 4.5-2.9 8.2a6.4 6.4 0 0 0 12.8 0c0-4.5-2.6-7.2-5.3-11.1Z" />
      <path d="M11 14.1c-1.1 1-1.8 2-1.8 3.3a2.8 2.8 0 0 0 5.6 0c0-1.1-.6-2.1-1.7-3.4-.3 1-.8 1.6-1.3 2-.1-.8-.4-1.4-.8-1.9Z" />
    </>
  ),
  "mid-range": (
    <>
      <path d="M4 20V12a8 8 0 0 1 16 0v8" />
      <path d="M7.5 20a4.5 4.5 0 0 1 9 0" />
      <circle cx="12" cy="10" r="1.7" />
    </>
  ),
};

export function RetainedDashboardStatIcon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: RetainedDashboardStatIconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {artwork[name]}
    </svg>
  );
}
