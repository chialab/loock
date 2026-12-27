# focusRestoreBehavior

This behavior keeps the focus from being lost when an element that contains it is removed or hidden, e.g. a notification of a list.

## Example

```ts
import { focusRestoreBehavior } from '@chialab/loock';

const notifications = document.querySelector('.notifications');
const notification = notifications.firstElementChild;
const behavior = focusRestoreBehavior(notification, {
    candidates: () => [...notifications.children],
});
behavior.connect();

notification.querySelector('.close').addEventListener('click', () => {
    behavior.restore();
    behavior.disconnect();
    notification.remove();
});
```

## How it works

Call `restore()` before removing or hiding the element, or right after removing it. If the focus is inside the element, or has been lost with it, it moves to:

1. the first of the `candidates` after the element that accepts it
2. the candidates before the element, closest first
3. the element focused before the focus entered the element

A candidate that has the behavior too receives the element focused before, so releasing a chain of elements one by one brings the focus back where it was.

To keep the focus inside an element until it is closed, use [`focusTrapBehavior`](./focus-trap-behavior).

## Options

### `candidates`

The list of elements that can receive the focus, in order, or a function that returns it. The element itself can be in the list, to tell which candidates come after it. Only the listed elements are considered, never the siblings in the document.

## Properties

### `previousFocus`

The element focused before the focus entered the element, if any.

## Methods

### `connect()`

Connect the behavior to the element.

### `disconnect()`

Disconnect the behavior from the element.

### `restore()`

Move the focus out of the element. It returns `true` if the focus has been moved.
