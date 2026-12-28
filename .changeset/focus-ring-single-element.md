---
"@chialab/loock": patch
---

The focus trap shows the focus ring with Tab when it has a single focusable element. Before, when the trap was entered with the mouse, Tab did not move the focus and the ring was never shown. The element fires `blur` and `focus` again when the ring appears.
