import assert from "node:assert/strict";
import test from "node:test";
import {
  getAdminAppTabForLocation,
  getAdminPageSection,
  getSafePlayerReturnPath,
  withSearch,
} from "../client/src/lib/admin-app-mode.ts";

test("Admin page sections default safely and preserve legacy Tools links", () => {
  assert.equal(getAdminPageSection("/admin"), "home");
  assert.equal(getAdminPageSection("/admin?tab=tools"), "home");
  assert.equal(getAdminPageSection("/admin?tab=not-a-section"), "home");
  assert.equal(getAdminPageSection("/admin?tab=configuration"), "configuration");
});

test("Wouter path and search combine before selecting Admin sections", () => {
  const adminLocation = withSearch("/admin", "tab=builds");
  assert.equal(adminLocation, "/admin?tab=builds");
  assert.equal(getAdminPageSection(adminLocation), "builds");
  assert.equal(getAdminAppTabForLocation(adminLocation), "builds");
  assert.equal(withSearch("/admin", "?tab=analytics"), "/admin?tab=analytics");
});

test("Admin navigation maps the five destinations and existing admin routes", () => {
  assert.equal(getAdminAppTabForLocation("/admin?tab=training"), "training");
  assert.equal(getAdminAppTabForLocation("/admin?tab=analytics"), "analytics");
  assert.equal(getAdminAppTabForLocation("/admin?tab=home"), "home");
  assert.equal(getAdminAppTabForLocation("/admin?tab=builds"), "builds");
  assert.equal(getAdminAppTabForLocation("/admin/shooting-cohort?view=profiles"), "cohort");
  assert.equal(getAdminAppTabForLocation("/admin/drill-tags"), "training");
  assert.equal(getAdminAppTabForLocation("/admin/notification-lab"), "builds");
  assert.equal(getAdminAppTabForLocation("/admin/brand-principles"), "training");
  assert.equal(getAdminAppTabForLocation("/admin/community-3-pointers"), "builds");
  assert.equal(getAdminAppTabForLocation("/streak-challenges/fifty-in-a-row?returnTo=%2Fadmin"), "builds");
  assert.equal(getAdminAppTabForLocation("/hub"), null);
});

test("player return routes stay internal and never return to an admin page", () => {
  assert.equal(getSafePlayerReturnPath("/dashboard?range=month"), "/dashboard?range=month");
  assert.equal(getSafePlayerReturnPath("/admin?tab=users"), "/hub");
  assert.equal(getSafePlayerReturnPath("//external.example"), "/hub");
  assert.equal(getSafePlayerReturnPath(null), "/hub");
});
