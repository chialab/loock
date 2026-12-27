---
"@chialab/loock": minor
---

`keyboardNavigationBehavior` follows the direction of the text: in a right to left element, `ArrowLeft` moves to the next element and `ArrowRight` to the previous one. Before, the arrows went the opposite way. If you already swap `prevKeys` and `nextKeys` for right to left languages, stop doing it: always pass the keys of a left to right element.

New exports:

- `focusRestoreBehavior` moves the focus out of an element that is going away, to the next element of a list or to the one focused before.
- `focusInside` focuses an element of a container and shows the focus ring only if the element focused before showed it.
- `isFocusVisible`, `getFocusedElement` and `containsNode` read the focus and the tree through shadow roots.
- `getLogicalKey` swaps the horizontal arrows when the text of an element is right to left.
