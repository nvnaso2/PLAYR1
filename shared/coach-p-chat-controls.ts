export type CoachPQuotaSnapshot = {
  used: number;
  limit: number | null;
  remaining: number | null;
};

export type CoachPChatLine = {
  role: "user" | "assistant";
  content: string;
};

export function getCoachPQuotaLabel(usage: CoachPQuotaSnapshot | null | undefined): string | null {
  return usage && usage.limit !== null ? `${usage.used}/${usage.limit}` : null;
}

export function getCoachPSendDecision(
  usage: CoachPQuotaSnapshot | null | undefined,
  bypassLimit = false,
): "send" | "upgrade" {
  if (bypassLimit || !usage || usage.limit === null || usage.remaining === null || usage.remaining > 0) {
    return "send";
  }
  return "upgrade";
}

export function getCoachPEditPrefix<T extends CoachPChatLine>(
  messages: T[],
  messageIndex: number,
): T[] | null {
  if (
    !Number.isInteger(messageIndex)
    || messageIndex < 0
    || messages[messageIndex]?.role !== "user"
  ) {
    return null;
  }
  return messages.slice(0, messageIndex);
}

export function replaceCoachPEditedTurn<T extends CoachPChatLine>(
  messages: T[],
  messageIndex: number,
  content: string,
): T[] | null {
  const prefix = getCoachPEditPrefix(messages, messageIndex);
  if (!prefix || !content.trim()) return null;
  return [...prefix, { ...messages[messageIndex], content }];
}

export function removeTrailingCoachPAssistantDraft<T extends CoachPChatLine>(messages: T[]): T[] {
  return messages.at(-1)?.role === "assistant" ? messages.slice(0, -1) : messages;
}

export function isCoachPRequestCancelled(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "name" in error && error.name === "AbortError");
}
