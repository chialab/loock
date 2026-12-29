import { expect, type Page, test } from '@playwright/test';

declare global {
    interface Window {
        loock: typeof import('../src/index');
        get(id: string): HTMLElement;
        active(): string | null | undefined;
    }
}

test.beforeEach(async ({ page }) => {
    await page.goto('/test/fixtures/focusHelpers.html');
    await page.waitForFunction(() => !!window.loock);
});

const getActive = (page: Page) => page.evaluate(() => window.active());

test.describe('keyboardNavigationBehavior', () => {
    const press = async (page: Page, key: string) => {
        await page.keyboard.press(key);
        return getActive(page);
    };

    test('should follow the direction of the text with the horizontal arrows', async ({
        page,
    }) => {
        await page.evaluate(() => {
            window.loock
                .keyboardNavigationBehavior(window.get('container'), {})
                .connect();
            window.get('first').focus();
        });
        expect(await press(page, 'ArrowRight')).toBe('second');
        expect(await press(page, 'ArrowLeft')).toBe('first');

        await page.evaluate(() => {
            window.get('container').dir = 'rtl';
        });
        expect(await press(page, 'ArrowLeft')).toBe('second');
        expect(await press(page, 'ArrowRight')).toBe('first');
        expect(await press(page, 'ArrowDown')).toBe('second');
        expect(await press(page, 'ArrowUp')).toBe('first');
        expect(await press(page, 'End')).toBe('input');
    });

    test('should follow the direction of the text with custom keys', async ({
        page,
    }) => {
        await page.evaluate(() => {
            document.dir = 'rtl';
            window.loock
                .keyboardNavigationBehavior(window.get('container'), {
                    prevKeys: ['ArrowLeft'],
                    nextKeys: ['ArrowRight'],
                })
                .connect();
            window.get('first').focus();
        });
        expect(await press(page, 'ArrowDown')).toBe('first');
        expect(await press(page, 'ArrowLeft')).toBe('second');
        expect(await press(page, 'ArrowLeft')).toBe('third');
        expect(await press(page, 'ArrowRight')).toBe('second');
    });
});

test('getLogicalKey should swap only the horizontal arrows of right to left elements', async ({
    page,
}) => {
    const keys = await page.evaluate(() => {
        const element = window.get('container');
        const getKeys = () =>
            ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Enter'].map((key) =>
                window.loock.getLogicalKey(key, element)
            );
        const ltr = getKeys();
        document.dir = 'rtl';
        return { ltr, rtl: getKeys() };
    });
    expect(keys).toEqual({
        ltr: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Enter'],
        rtl: ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'Enter'],
    });
});

test('hasFocus should check the focused element, also in a shadow root', async ({
    page,
}) => {
    const result = await page.evaluate(() => {
        const { hasFocus } = window.loock;
        const first = window.get('first');
        const inner = window.get('inner');
        const blurred = hasFocus(first);
        first.focus();
        const focused = hasFocus(first);
        const container = hasFocus(window.get('container'));
        inner.focus();
        return {
            blurred,
            focused,
            container,
            inner: hasFocus(inner),
            host: hasFocus(window.get('host')),
            missing: hasFocus(null),
        };
    });
    expect(result).toEqual({
        blurred: false,
        focused: true,
        container: false,
        inner: true,
        host: false,
        missing: false,
    });
});

test('hasFocusWithin should check the focus on an element or inside it', async ({
    page,
}) => {
    const result = await page.evaluate(() => {
        const { hasFocusWithin } = window.loock;
        const first = window.get('first');
        const container = window.get('container');
        const host = window.get('host');
        const blurred = hasFocusWithin(container);
        first.focus();
        const focused = hasFocusWithin(first);
        const parent = hasFocusWithin(container);
        const other = hasFocusWithin(host);
        window.get('inner').focus();
        return {
            blurred,
            focused,
            parent,
            other,
            host: hasFocusWithin(host),
            previous: hasFocusWithin(first),
            missing: hasFocusWithin(null),
        };
    });
    expect(result).toEqual({
        blurred: false,
        focused: true,
        parent: true,
        other: false,
        host: true,
        previous: false,
        missing: false,
    });
});

test('hasFocusVisible should check the focus ring of an element', async ({
    page,
}) => {
    const result = await page.evaluate(() => {
        const { hasFocusVisible } = window.loock;
        const first = window.get('first');
        const blurred = hasFocusVisible(first);
        first.focus({ focusVisible: false });
        const hidden = hasFocusVisible(first);
        first.blur();
        first.focus({ focusVisible: true });
        return {
            blurred,
            hidden,
            visible: hasFocusVisible(first),
            other: hasFocusVisible(window.get('second')),
            missing: hasFocusVisible(null),
        };
    });
    expect(result).toEqual({
        blurred: false,
        hidden: false,
        visible: true,
        other: false,
        missing: false,
    });
});

test('should read the tree and the focus through shadow roots', async ({
    page,
}) => {
    const result = await page.evaluate(() => {
        const { containsNode, isFocusVisible } = window.loock;
        const host = window.get('host');
        const inner = window.get('inner');
        const none = isFocusVisible(document);
        inner.focus({ focusVisible: true });
        const focused = window.active();
        const visible = isFocusVisible(document);
        inner.blur();
        inner.focus({ focusVisible: false });
        return {
            none,
            focused,
            visible,
            hidden: isFocusVisible(document),
            native: host.contains(inner),
            inside: containsNode(host, inner),
            itself: containsNode(host, host),
            outside: containsNode(window.get('container'), inner),
            missing: containsNode(host, null),
        };
    });
    expect(result).toEqual({
        none: false,
        focused: 'inner',
        visible: true,
        hidden: false,
        native: false,
        inside: true,
        itself: true,
        outside: false,
        missing: false,
    });
});

test.describe('focusInside', () => {
    /**
     * Leave the page as Safari does after a press: it does not focus the pressed buttons, so there is no focused
     * element. After a key, a browser shows the ring on the next element focused from code.
     */
    const pressTrigger = async (page: Page) => {
        await page.evaluate(() => window.get('trigger').focus());
        await page.keyboard.press('Enter');
        await page.evaluate(() => window.get('trigger').blur());
    };

    const focusInside = (page: Page, ids: string[], options?: FocusOptions) =>
        page.evaluate(
            ([ids, options]) => {
                for (const id of ids) {
                    window.loock.focusInside(
                        window.get('container'),
                        window.get(id),
                        options
                    );
                }
                return {
                    active: window.active(),
                    visible: window.loock.isFocusVisible(document),
                };
            },
            [ids, options] as const
        );

    test('should hide the ring when no element showed it', async ({ page }) => {
        await pressTrigger(page);
        expect(await focusInside(page, ['first'])).toEqual({
            active: 'first',
            visible: false,
        });
    });

    test('should hide the ring when the focus enters through the container', async ({
        page,
    }) => {
        await pressTrigger(page);
        expect(await focusInside(page, ['container', 'first'])).toEqual({
            active: 'first',
            visible: false,
        });
    });

    for (const id of ['trigger', 'inner']) {
        test(`should show the ring when the element focused before showed it (${id})`, async ({
            page,
        }) => {
            await page.evaluate(
                (id) => window.get(id).focus({ focusVisible: true }),
                id
            );
            expect(await focusInside(page, ['first'])).toEqual({
                active: 'first',
                visible: true,
            });
        });
    }

    test('should show the ring of a text field', async ({ page }) => {
        await pressTrigger(page);
        expect(await focusInside(page, ['input'])).toEqual({
            active: 'input',
            visible: true,
        });
    });

    test('should follow the `focusVisible` option', async ({ page }) => {
        await pressTrigger(page);
        expect(
            await focusInside(page, ['first'], { focusVisible: true })
        ).toEqual({ active: 'first', visible: true });
    });

    test('should leave the other cases to the browser', async ({ page }) => {
        const calls = await page.evaluate(() => {
            const container = window.get('container');
            const calls: [string, FocusOptions | undefined][] = [];
            for (const id of ['first', 'second', 'trigger']) {
                const element = window.get(id);
                element.focus = (options) => {
                    calls.push([id, options]);
                    HTMLElement.prototype.focus.call(element, options);
                };
            }
            // from a text field, inside of the container, out of the container
            window.get('field').focus();
            window.loock.focusInside(container, window.get('first'));
            window.loock.focusInside(container, window.get('second'));
            window.loock.focusInside(container, window.get('trigger'));
            return calls;
        });
        expect(calls).toEqual([
            ['first', {}],
            ['second', {}],
            ['trigger', {}],
        ]);
    });
});

test('focusTrapBehavior should not show the ring when it is released', async ({
    page,
}) => {
    await page.evaluate(async () => {
        const first = window.get('first');
        first.focus({ focusVisible: false });
        const trap = window.loock.focusTrapBehavior(window.get('container'), {
            elements: [first],
        });
        await trap.connect();
        await trap.disconnect();
    });
    expect(await getActive(page)).toBe('first');
    expect(
        await page.evaluate(() => window.get('first').matches(':focus-visible'))
    ).toBe(false);
});

test.describe('focusTrapBehavior with a single element', () => {
    const isRingVisible = (page: Page) =>
        page.evaluate(() => window.get('first').matches(':focus-visible'));

    test.beforeEach(async ({ page }) => {
        await page.evaluate(async () => {
            const first = window.get('first');
            first.focus({ focusVisible: false });
            await window.loock
                .focusTrapBehavior(window.get('container'), {
                    elements: [first],
                })
                .connect();
        });
    });

    for (const key of ['Tab', 'Shift+Tab']) {
        test(`should show the ring with ${key}`, async ({ page }) => {
            expect(await isRingVisible(page)).toBe(false);
            await page.keyboard.press(key);
            expect(await getActive(page)).toBe('first');
            expect(await isRingVisible(page)).toBe(true);
        });
    }

    test('should not move the focus again when the ring is visible', async ({
        page,
    }) => {
        await page.keyboard.press('Tab');
        await page.evaluate(() => {
            window.get('first').addEventListener('blur', () => {
                document.title = 'blurred';
            });
        });
        await page.keyboard.press('Tab');
        expect(await getActive(page)).toBe('first');
        expect(await page.title()).not.toBe('blurred');
    });
});

test.describe('focusRestoreBehavior', () => {
    test('should hand the focus over along the candidates, then restore it', async ({
        page,
    }) => {
        const steps = await page.evaluate(() => {
            const items = ['a', 'b', 'c'].map(window.get);
            const behaviors = items.map((item) =>
                window.loock.focusRestoreBehavior(item, {
                    candidates: () => items,
                })
            );
            for (const behavior of behaviors) {
                behavior.connect();
            }
            window.get('trigger').focus();
            window.get('a-button').focus();
            return behaviors.map((behavior, index) => {
                const previous =
                    behavior.previousFocus?.getAttribute('data-testid');
                const restored = behavior.restore();
                items[index]?.remove();
                return [previous, restored, window.active()];
            });
        });
        expect(steps).toEqual([
            ['trigger', true, 'b'],
            ['trigger', true, 'c'],
            ['trigger', true, 'trigger'],
        ]);
    });

    test('should move the focus to the previous candidate when it is the last one, skipping the ones that do not accept it', async ({
        page,
    }) => {
        const result = await page.evaluate(() => {
            const items = ['a', 'b', 'c'].map(window.get);
            const behavior = window.loock.focusRestoreBehavior(
                window.get('c'),
                { candidates: items }
            );
            behavior.connect();
            window.get('b').remove();
            window.get('c-button').focus();
            return [behavior.restore(), window.active()];
        });
        expect(result).toEqual([true, 'a']);
    });

    test('should restore the focus lost with the removed element, unless it is elsewhere', async ({
        page,
    }) => {
        const result = await page.evaluate(() => {
            const a = window.get('a');
            const button = window.get('a-button');
            const items = window.get('items');
            const behavior = window.loock.focusRestoreBehavior(a, {
                candidates: [],
            });
            behavior.connect();
            const run = (then?: () => void) => {
                items.prepend(a);
                window.get('trigger').focus();
                button.focus();
                a.remove();
                then?.();
                return [behavior.restore(), window.active()];
            };
            return [run(), run(() => window.get('unrelated').focus())];
        });
        expect(result).toEqual([
            [true, 'trigger'],
            [false, 'unrelated'],
        ]);
    });

    test('should restore the previous focus when the element forwards it to a child', async ({
        page,
    }) => {
        const result = await page.evaluate(() => {
            const a = window.get('a');
            const behavior = window.loock.focusRestoreBehavior(a, {
                candidates: [],
            });
            behavior.connect();
            a.addEventListener('focus', () => window.get('a-button').focus());
            window.get('trigger').focus();
            a.focus();
            return [window.active(), behavior.restore(), window.active()];
        });
        expect(result).toEqual(['a-button', true, 'trigger']);
    });

    test('should work inside of a shadow root', async ({ page }) => {
        const result = await page.evaluate(() => {
            const [a, b] = ['a', 'b'].map(window.get);
            window.get('inner').after(a as HTMLElement, b as HTMLElement);
            const first = window.loock.focusRestoreBehavior(a as HTMLElement, {
                candidates: [a, b] as HTMLElement[],
            });
            const second = window.loock.focusRestoreBehavior(b as HTMLElement, {
                candidates: [],
            });
            first.connect();
            second.connect();
            window.get('inner').focus();
            window.get('a-button').focus();
            return [
                first.restore(),
                window.active(),
                second.restore(),
                window.active(),
            ];
        });
        expect(result).toEqual([true, 'b', true, 'inner']);
    });
});
