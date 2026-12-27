# keyboardNavigationBehavior

This behavior allows to navigate inside a context using keyboard arrows and `Home` and `End` keys.

## Example

```ts
import { keyboardNavigationBehavior } from '@chialab/loock';

const list = document.querySelector('ul');
keyboardNavigationBehavior(list, {
    include: 'li',
}).connect();
```

## Right to left

The horizontal arrows follow the direction of the text of the context: when it is `rtl` the next element is on the left, so `ArrowLeft` moves to the next element and `ArrowRight` to the previous one. Always write `prevKeys` and `nextKeys` for a left to right context: do not swap them.

To do the same in your own listeners, use `getLogicalKey`, which gives the opposite horizontal arrow when the text of an element is right to left, and any other key as it is:

```ts
import { getLogicalKey } from '@chialab/loock';

slider.addEventListener('keydown', (event) => {
    if (getLogicalKey(event.key, slider) === 'ArrowRight') {
        // move towards the end of the line
    }
});
```

## Options

The `keyboardNavigationBehavior` inherits all the options from [`focusManager`](./focus-manager) in order to detect the focusable elements inside the context and adds the following configuration options:

### `prevKeys`

A list of keys to navigate to the previous element.

Default: `ArrowUp`, `ArrowLeft`.

### `nextKeys`

A list of keys to navigate to the next element.

Default: `ArrowDown`, `ArrowRight`.

### `firstKeys`

A list of keys to navigate to the first element.

Default: `Home`.

### `lastKeys`

A list of keys to navigate to the last element.

Default: `End`.

## Methods

### `connect()`

Connect the behavior to the context.

### `disconnect()`

Disconnect the behavior from the context.
