import type { ReactNode, SVGProps } from "react";

export type BasketballStatIconName =
  | "whistle"
  | "clock"
  | "workout"
  | "rim"
  | "dribble"
  | "streak"
  | "net"
  | "three-fingers"
  | "free-throw"
  | "field-goal"
  | "mid-range"
  | "layup";

const iconArtwork: Record<BasketballStatIconName, ReactNode> = {
  whistle: (
    <>
      <path d="M4 10.5h3.8l2.1-2h4.2a4.5 4.5 0 1 1-4.4 5.4H4z" />
      <circle cx="13.6" cy="11.7" r="1.1" />
      <path d="m15.9 8.9 2.8-2v3.8" />
      <path d="M4 10.5V14" />
    </>
  ),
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
  rim: (
    <>
      <path d="M17 3.5v8" />
      <path d="M14.5 5h5" />
      <circle cx="7.5" cy="7.3" r="2.2" />
      <path d="M4 12h12.8c-1.3 2.5-3.5 3.8-6.4 3.8S5.3 14.5 4 12Z" />
      <path d="M10.5 15.8V20" />
    </>
  ),
  dribble: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M6.5 6.7c3.7 1.6 7.4 4.7 10 8M17.2 5.8c-3.3 2.1-6.5 5.4-8.2 9.7" />
      <path d="M8.5 18.5v2M15.5 18.5v2M12 17.5v3" />
    </>
  ),
  streak: (
    <>
      <path d="M13.1 3.5c.5 2.6-.4 4.1-2 5.7-.5-1.4-1.4-2.3-2.6-2.8.1 2-2.9 4.5-2.9 8.2a6.4 6.4 0 0 0 12.8 0c0-4.5-2.6-7.2-5.3-11.1Z" />
      <path d="M11 14.1c-1.1 1-1.8 2-1.8 3.3a2.8 2.8 0 0 0 5.6 0c0-1.1-.6-2.1-1.7-3.4-.3 1-.8 1.6-1.3 2-.1-.8-.4-1.4-.8-1.9Z" />
    </>
  ),
  net: (
    <>
      <path d="M17 3.2v7.3M14.5 4.8h5" />
      <path d="M4 11h12.8c-1.3 2.1-3.5 3.2-6.4 3.2S5.3 13.1 4 11Z" />
      <path d="m5.8 14.1 1.5 4.1 3.1-3.9 3.1 3.9 1.5-4.1M8.6 14.7l.4 4.6m6.4-4.6-.4 4.6M7.3 17.5h9.4" />
    </>
  ),
  "three-fingers": (
    <path
      d="M7.1 12.3V6.4a1.4 1.4 0 0 1 2.8 0v5.1V4.8a1.4 1.4 0 0 1 2.8 0v6.7V5.7a1.4 1.4 0 0 1 2.8 0v7.1l1-1a1.45 1.45 0 0 1 2.2 1.8l-2.1 3.1a4.5 4.5 0 0 1-3.7 2H10a4 4 0 0 1-3.8-2.7l-1.5-3.7a1.4 1.4 0 0 1 2.5-1.2l1.4 2.2"
      fill="currentColor"
      stroke="none"
    />
  ),
  "free-throw": (
    <>
      <circle cx="6.5" cy="16.5" r="2.4" />
      <path d="M8 14c2.5-4.1 5.1-5.7 8.1-6.4" />
      <path d="m14.4 6.3 2.3 1.1-1.5 2" />
      <path d="M18 3.5v7M15.5 5h5M13 12h7c-.7 1.4-1.9 2.1-3.5 2.1s-2.8-.7-3.5-2.1Z" />
    </>
  ),
  "field-goal": (
    <>
      <circle cx="7.5" cy="7.5" r="2" />
      <circle cx="16.5" cy="16.5" r="2" />
      <path d="M18.3 5.7 5.7 18.3" />
      <path d="M4 4v3M20 17v3" />
    </>
  ),
  "mid-range": (
    <>
      <path d="M4 20V12a8 8 0 0 1 16 0v8" />
      <path d="M7.5 20a4.5 4.5 0 0 1 9 0" />
      <circle cx="12" cy="10" r="1.7" />
    </>
  ),
  layup: (
    <>
      <path d="M18 3.5v7.2M15.5 5h5M13.5 11h7c-.7 1.4-1.9 2.1-3.5 2.1s-2.8-.7-3.5-2.1Z" />
      <path d="M4 19c2.1-4.9 5-7.1 9.5-7.9" />
      <path d="m11.4 9.3 2.5 1.8-2.4 1.8" />
      <circle cx="5.5" cy="17.5" r="1.5" />
    </>
  ),
};

export function BasketballStatIcon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: BasketballStatIconName }) {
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
      {iconArtwork[name]}
    </svg>
  );
}
