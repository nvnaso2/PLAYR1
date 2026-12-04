---
name: Coach P navigation
description: Permanent Coach P placement and conversation-history interaction model
---

Coach P lives in the standard player app shell: keep the PLAYR1 header and bottom tabs visible on its page, and remove the page-level exit arrow. Saved conversations live inside a toggleable Coach P chat drawer rather than in the Hub layout.

**Why:** The user wants Coach P to behave like a regular tab page, with the shared app header and bottom navigation instead of an immersive view that needs an exit button.

On iPhone, Coach P's composer should remain docked above the keyboard, with the iOS form accessory strip hidden. Hide starter prompts while the empty-chat composer is focused, but retain a larger greeting centered both vertically and horizontally in the remaining chat area. Lock native WebView scrolling only for that focused empty-chat state; restore it once a message exists so chat history remains scrollable.

Animate the empty-chat greeting's size/alignment and the starter-prompt collapse/return on focus and blur; do not abruptly mount or remove the prompts.

**Why:** The user wants typing to feel embedded like a native chat composer rather than moving the page, and abrupt prompt changes make the focus transition feel broken.

Keep Coach P visual changes narrowly scoped: preserve the current page styling, and only change the local header and composer position when asked. The local header should contain only a transparent circular conversation-menu button; keep the composer clear of the raised Hub control.

**Why:** The user rejected broader restyling and asked to keep only these two adjustments.

**How to apply:** Start from the existing Coach P page styles; do not restyle the greeting, prompts, colors, or navigation unless requested.

For the saved-conversation drawer, omit the visible title and description header while keeping an accessible hidden title and a close control. Prefer rounded dark surfaces and unboxed chat rows; style New chat with the Coach P orange gradient, a white message icon directly on the pill, and no separate icon bubble. Keep the rest neutral and preserve all conversation actions.

**Why:** The user asked to remove the drawer's top copy, soften its shape, and match New chat to the Coach P badge instead of using flat orange.

**How to apply:** Keep the gradient treatment limited to New chat; preserve the shared Coach P page shell and existing conversation behavior.

**How to apply:** Keep the Coach P page, Hub entry, and bottom tab pointing to the same experience. Preserve shared app chrome while hiding page-level exit navigation. Do not add Coach P back to the sidebar menu unless the user changes this decision. Keep saved-chat controls inside Coach P. Use Capacitor's iOS Keyboard plugin for accessory-bar visibility; avoid keeping the WebView scroll lock active during message history.