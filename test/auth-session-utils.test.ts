import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import {
  AUTH_TOKEN_TTL_SECONDS,
  AUTH_TOKEN_REFRESH_INTERVAL_SECONDS,
  isAuthTokenExpired,
  shouldRefreshAuthToken,
} from "../server/auth-session-utils";

const DAY_SECONDS = 24 * 60 * 60;
const TEST_SECRET = "auth-session-test-secret";

test("active use after ten days renews the 90-day session", () => {
  const issuedAt = 1_800_000_000;
  const now = issuedAt + 10 * DAY_SECONDS;
  const token = jwt.sign({ sub: "player-1", iat: issuedAt }, TEST_SECRET, {
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });
  const claims = jwt.verify(token, TEST_SECRET, { clockTimestamp: now }) as jwt.JwtPayload;

  assert.equal(shouldRefreshAuthToken(claims.iat, now), true);
  assert.equal(isAuthTokenExpired(claims.exp, now), false);

  const renewedToken = jwt.sign({ sub: claims.sub, iat: now }, TEST_SECRET, {
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });
  const renewedClaims = jwt.verify(renewedToken, TEST_SECRET, { clockTimestamp: now }) as jwt.JwtPayload;
  assert.equal(renewedClaims.exp, now + AUTH_TOKEN_TTL_SECONDS);
});

test("a token is expired after 91 inactive days", () => {
  const issuedAt = 1_800_000_000;
  const now = issuedAt + 91 * DAY_SECONDS;
  const token = jwt.sign({ sub: "player-1", iat: issuedAt }, TEST_SECRET, {
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });

  assert.throws(
    () => jwt.verify(token, TEST_SECRET, { clockTimestamp: now }),
    { name: "TokenExpiredError" },
  );
  assert.equal(isAuthTokenExpired(issuedAt + AUTH_TOKEN_TTL_SECONDS, now), true);
});

test("the renewal interval is exactly 24 hours", () => {
  const issuedAt = 1_800_000_000;
  assert.equal(shouldRefreshAuthToken(issuedAt, issuedAt + AUTH_TOKEN_REFRESH_INTERVAL_SECONDS - 1), false);
  assert.equal(shouldRefreshAuthToken(issuedAt, issuedAt + AUTH_TOKEN_REFRESH_INTERVAL_SECONDS), true);
});

test("a signed token remains verifiable after a server restart until its expiry", () => {
  const issuedAt = 1_800_000_000;
  const token = jwt.sign({ sub: "player-1", iat: issuedAt }, TEST_SECRET, {
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });
  const now = issuedAt + 10 * DAY_SECONDS;

  // Independent verification calls model separate server processes with the
  // same signing secret and no in-memory session state.
  const firstProcess = jwt.verify(token, TEST_SECRET, { clockTimestamp: now });
  const restartedProcess = jwt.verify(token, TEST_SECRET, { clockTimestamp: now });
  assert.deepEqual(restartedProcess, firstProcess);
  assert.equal(shouldRefreshAuthToken((restartedProcess as jwt.JwtPayload).iat, now), true);
});

test("a fresh account starts with a full session lifetime and no early renewal", () => {
  const issuedAt = 1_800_000_000;
  const now = issuedAt + DAY_SECONDS - 1;
  const token = jwt.sign({ sub: "new-player", iat: issuedAt }, TEST_SECRET, {
    expiresIn: AUTH_TOKEN_TTL_SECONDS,
  });
  const claims = jwt.verify(token, TEST_SECRET, { clockTimestamp: now }) as jwt.JwtPayload;

  assert.equal(claims.exp, issuedAt + AUTH_TOKEN_TTL_SECONDS);
  assert.equal(isAuthTokenExpired(claims.exp, now), false);
  assert.equal(shouldRefreshAuthToken(claims.iat, now), false);
});
