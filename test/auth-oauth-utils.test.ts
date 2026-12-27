import assert from "node:assert/strict";
import test from "node:test";
import crypto from "crypto";
import {
  createPkceChallenge,
  createPkceVerifier,
  getOAuthSignInNextPath,
  hashOAuthValue,
  isValidPkceVerifier,
  safeAuthReturnTo,
} from "../server/auth-oauth-utils";

test("OAuth sign-in helpers create an RFC 7636 verifier and S256 challenge", () => {
  const verifier = createPkceVerifier();
  const challenge = createPkceChallenge(verifier);

  assert.equal(isValidPkceVerifier(verifier), true);
  assert.equal(challenge, crypto.createHash("sha256").update(verifier).digest("base64url"));
  assert.match(challenge, /^[A-Za-z0-9_-]{43}$/);
});

test("OAuth sign-in helpers reject external and malformed return destinations", () => {
  assert.equal(safeAuthReturnTo("/dashboard?tab=shooting"), "/dashboard?tab=shooting");
  assert.equal(safeAuthReturnTo("//example.com"), "/");
  assert.equal(safeAuthReturnTo("/\\example.com"), "/");
  assert.equal(safeAuthReturnTo("https://example.com"), "/");
  assert.equal(safeAuthReturnTo("/safe\npath"), "/");
});

test("new OAuth accounts enter onboarding while lead-magnet accounts return to their result", () => {
  assert.equal(getOAuthSignInNextPath(true, "/courses"), "/onboarding-profile");
  assert.equal(getOAuthSignInNextPath(true, "/lead-magnets/shooting-mechanics?resume=app"), "/lead-magnets/shooting-mechanics?resume=app");
  assert.equal(getOAuthSignInNextPath(true, "/lead-magnets/not-a-result"), "/onboarding-profile");
  assert.equal(getOAuthSignInNextPath(false, "/hub?tab=profile"), "/hub?tab=profile");
});

test("OAuth sign-in helpers hash state before it is persisted", () => {
  assert.equal(
    hashOAuthValue("one-time-state"),
    crypto.createHash("sha256").update("one-time-state").digest("hex"),
  );
  assert.notEqual(hashOAuthValue("one-time-state"), "one-time-state");
});
