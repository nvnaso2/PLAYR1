import crypto from "crypto";

export function hashOAuthValue(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function createPkceVerifier(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function createPkceChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

export function isValidPkceVerifier(verifier: string): boolean {
  return /^[A-Za-z0-9._~-]{43,128}$/.test(verifier);
}

export function safeAuthReturnTo(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return "/";
  try {
    const resolved = new URL(value, "https://playr1.invalid");
    return resolved.origin === "https://playr1.invalid" ? `${resolved.pathname}${resolved.search}${resolved.hash}` : "/";
  } catch {
    return "/";
  }
}

export function getOAuthSignInNextPath(isNewAccount: boolean, returnTo: unknown): string {
  const safeReturnTo = safeAuthReturnTo(returnTo);
  const isLeadMagnetResult = /^\/lead-magnets\/(shooting-mechanics|footwork-open-shots|confidence-reality-check|game-speed-shooting)(?:[?#]|$)/.test(safeReturnTo);
  return isNewAccount && !isLeadMagnetResult ? "/onboarding-profile" : safeReturnTo;
}
