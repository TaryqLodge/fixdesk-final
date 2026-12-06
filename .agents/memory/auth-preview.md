---
name: Authentication in embedded previews
description: Native provider account restrictions differ between iframe and standalone sign-in.
---

Embedded native-auth pages restrict the accounts usable from the preview. Multi-account assessment sign-in needs a standalone browser tab, not a role switch or an authentication bypass.

**Why:** Both the user and a real-browser check encountered the provider's “You can only log in with your account in the Preview window” message. Opening the provider in a new top-level tab displayed the normal account sign-in options instead.

**How to apply:** Preserve standalone navigation when starting authentication from an iframe. Reaching the provider page is not proof of successful identity verification or profile creation; confirm the verified callback and authenticated application session, not just the account chooser.
