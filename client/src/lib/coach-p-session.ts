// Module memory survives Coach P unmounting during tab navigation, but resets
// when the app's JavaScript bundle is reloaded.
let activeCoachPConversationId: string | null = null;

export function getActiveCoachPConversationId(): string | null {
  return activeCoachPConversationId;
}

export function setActiveCoachPConversationId(conversationId: string | null): void {
  activeCoachPConversationId = conversationId;
}
