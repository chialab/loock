---
"@chialab/loock": minor
---

The focus trap shows the focus ring with Tab when it has a single focusable element. Before, when the trap was entered with the mouse, Tab did not move the focus and the ring was never shown. The element fires `blur` and `focus` again when the ring appears.

New exports: `hasFocus` checks if a given element is the focused one, also inside of a shadow root, and `hasFocusVisible` checks if it shows the focus ring.
