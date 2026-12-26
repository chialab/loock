import { expect, test } from '@playwright/test';
import type { Page } from 'playwright';

const getActiveElement = async (page: Page) => {
    const handle = await page.evaluateHandle(
        () => document.activeElement as HTMLElement
    );
    return handle.getAttribute('data-testid');
};

test('should do nothing until a context enters', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    expect(await getActiveElement(page)).toBe('body');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('button1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('section1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    while ((await getActiveElement(page)) === 'video1') {
        await page.keyboard.down('Tab');
    }
    expect(await getActiveElement(page)).toBe('button2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('section2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('button3');
});

test('should should trap a context', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.click('[data-testid="button1"]');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('video1');
});

test('should leave context trap', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.focus('[data-testid="button1"]');
    expect(await getActiveElement(page)).toBe('button1');
    await page.click('[data-testid="button1"]');
    expect(await getActiveElement(page)).toBe('video1');
    await page.keyboard.down('Escape');
    expect(await getActiveElement(page)).toBe('button1');
});

test('should focus container', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.click('[data-testid="button2"]');
    expect(await getActiveElement(page)).toBe('section2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input1');
    await page.keyboard.down('Shift');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input1');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input2');
});

test('should leave context on programmatic blur', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.click('[data-testid="button2"]');
    expect(await getActiveElement(page)).toBe('section2');
    await page.keyboard.down('Tab');
    expect(await getActiveElement(page)).toBe('input1');
    await page.focus('[data-testid="button1"]');
    expect(await getActiveElement(page)).toBe('button1');
});

test('should inert siblings', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.click('[data-testid="button3"]');
    expect(await getActiveElement(page)).toBe('button4');
    expect(await page.locator('#article1').getAttribute('inert')).toBe('');
    await page.keyboard.down('Escape');
    expect(await page.locator('#article1').getAttribute('inert')).toBeNull();
});

test('should not leave context on programmatic blur', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.click('[data-testid="button3"]');
    expect(await getActiveElement(page)).toBe('button4');
    await page.focus('[data-testid="button1"]');
    expect(await getActiveElement(page)).toBe('button4');
});

test('should run lifecycle', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    await page.click('[data-testid="button3"]');
    const dialog = await page.locator('dialog');
    expect(await dialog.getAttribute('open')).toBe('');
    await page.keyboard.down('Escape');
    expect(await dialog.getAttribute('open')).toBeNull();
});

test('should scroll the container when focusing the first child', async ({
    page,
}) => {
    await page.goto('/test/fixtures/focusFirstChildBehavior.html');
    const container = page.locator('[data-testid="container"]');
    await container.focus();

    expect(await getActiveElement(page)).toBe('button');
    expect(await container.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

test('should not scroll the container with `preventScroll` focus options', async ({
    page,
}) => {
    await page.goto(
        '/test/fixtures/focusFirstChildBehavior.html?preventScroll'
    );
    const container = page.locator('[data-testid="container"]');
    await container.focus();

    expect(await getActiveElement(page)).toBe('button');
    expect(await container.evaluate((el) => el.scrollLeft)).toBe(0);
});

test('should always release the trap on disconnect', async ({ page }) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    const result = await page.evaluate(async () => {
        const { focusTrapBehavior } = await import('/src/index.ts');
        const button = document.createElement('button');
        const container = document.createElement('div');
        const input = document.createElement('input');
        container.append(input);
        document.body.append(button, container);
        button.focus();

        let calls = 0;
        const trap = focusTrapBehavior(container, {
            beforeExit: () => {
                calls++;
                return false;
            },
        });
        trap.connect();
        const trapped = document.activeElement === input;
        input.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        );
        await new Promise((resolve) => setTimeout(resolve));
        const kept = trap.connected;
        trap.disconnect();
        return {
            trapped,
            kept,
            connected: trap.connected,
            restored: document.activeElement === button,
            calls,
        };
    });

    expect(result).toEqual({
        trapped: true,
        kept: true,
        connected: false,
        restored: true,
        calls: 1,
    });
});

test('should not release a trap connected again while an exit is pending', async ({
    page,
}) => {
    await page.goto('/test/fixtures/focusTrapBehavior.html');

    const result = await page.evaluate(async () => {
        const { focusTrapBehavior } = await import('/src/index.ts');
        const container = document.createElement('div');
        const input = document.createElement('input');
        container.append(input);
        document.body.append(container);

        let resolveExit = () => {};
        let exits = 0;
        const trap = focusTrapBehavior(container, {
            beforeExit: () =>
                new Promise((resolve) => {
                    resolveExit = () => resolve(true);
                }),
            onExit: () => {
                exits++;
            },
        });
        trap.connect();
        input.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
        );
        trap.disconnect();
        trap.connect();
        resolveExit();
        await new Promise((resolve) => setTimeout(resolve));
        return { connected: trap.connected, exits };
    });

    expect(result).toEqual({ connected: true, exits: 1 });
});
