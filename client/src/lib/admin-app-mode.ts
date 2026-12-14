export type AdminAppTab = "training" | "analytics" | "home" | "builds" | "cohort";

const adminPageSections = new Set([
  "training",
  "configuration",
  "users",
  "analytics",
  "home",
  "builds",
  "videos",
  "pdfs",
  "locations",
  "tutorials",
  "events",
  "flags",
]);

export function isAdminRoutePath(path: string) {
  return path === "/admin" || path.startsWith("/admin/");
}

export function withSearch(location: string, search: string) {
  const normalizedSearch = search.replace(/^\?/, "");
  return normalizedSearch ? `${location}?${normalizedSearch}` : location;
}

export function getAdminPageSection(location: string) {
  const requested = new URLSearchParams(location.split("?")[1] || "").get("tab");
  if (!requested || requested === "tools") return "home";
  return adminPageSections.has(requested) ? requested : "home";
}

export function getAdminAppTabForLocation(location: string): AdminAppTab | null {
  const pathname = location.split("?")[0];
  if (pathname === "/admin") {
    const section = getAdminPageSection(location);
    if (section === "analytics") return "analytics";
    if (section === "builds") return "builds";
    if (section === "training" || section === "configuration" || adminPageSections.has(section)) {
      return section === "home" || section === "users" ? "home" : "training";
    }
    return "home";
  }
  if (pathname === "/admin/shooting-cohort") return "cohort";
  if (pathname.startsWith("/admin/drill-tags") || pathname.startsWith("/admin/events/")) return "training";
  if (pathname === "/admin/notification-lab") return "builds";
  if (pathname === "/admin/brand-principles") return "training";
  if (pathname.startsWith("/admin/support-messages")) return "home";
  if (pathname === "/admin/community-3-pointers" || pathname === "/admin/onboarding-preview") return "builds";
  if (pathname === "/shooting-tracker" || pathname === "/community" || pathname.startsWith("/streak-challenges/")) return "builds";
  return null;
}

export function getSafePlayerReturnPath(value: string | null | undefined, fallback = "/hub") {
  const path = value?.split("?")[0];
  return value?.startsWith("/") && !value.startsWith("//") && !isAdminRoutePath(path ?? "")
    ? value
    : fallback;
}
