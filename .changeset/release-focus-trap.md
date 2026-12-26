---
"@chialab/loock": minor
---

`disconnect()` of the focus trap always releases it, at once. Before, it called `beforeExit`, which could keep the trap connected, and `disconnect(true)` was needed to release it. Now `beforeExit` is called only when the user exits the trap, with the Escape key or moving the focus out. If you call `disconnect()` and count on `beforeExit` to run, call it before. The `force` argument is deprecated and it has no effect.

If the trap is released while an async `beforeExit` is pending, it is not released again.
