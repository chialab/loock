# Focus helpers

Functions to read and to move the focus, also through shadow roots.

## `focusInside(container, element, options)`

Focus an element of a container from code, e.g. the first one of a dialog that opens.

When the focus enters the container, the focus ring is shown only if the element focused before showed it (`:focus-visible`), so it is not shown after a press, also in the browsers that do not focus the pressed buttons (Safari). It is up to the browser when:

- the focus enters a text field, or comes from one: text fields always show the focus
- the focus moves inside of the container, or leaves it

The options are the ones of `focus()`. A `focusVisible` option wins over the element focused before.

Use it as the `focusNode` of the other behaviors:

```ts
import { focusInside, focusTrapBehavior } from '@chialab/loock';

const dialog = document.querySelector('.dialog');
focusTrapBehavior(dialog, {
    focusNode: (element, options) => focusInside(dialog, element, options),
}).connect();
```

## `isFocusVisible(document)`

Check if the focused element of a document shows the focus ring, e.g. because the focus was moved with the keyboard. The element is also looked for inside of the shadow roots, whose host does not match `:focus-visible`.

## `hasFocusVisible(element)`

Check if a given element has the focus and shows the focus ring. It is `false` also when the element is `null` or `undefined`.

## `hasFocus(element)`

Check if a given element is the focused one, also inside of a shadow root. The focus on a descendant does not count. It is `false` also when the element is `null` or `undefined`.

## `hasFocusWithin(element)`

Check if the focus is on a given element or inside it, as `:focus-within` does, also through shadow roots. It is `false` also when the element is `null` or `undefined`.

## `getFocusedElement(document)`

Get the focused element of a document, also inside of the shadow roots. `document.activeElement` stops at their host.

## `containsNode(element, node)`

Check if a node is inside an element, as `element.contains(node)` does, but also through shadow roots.
