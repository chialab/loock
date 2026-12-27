/**
 * The horizontal arrows, with the opposite one.
 */
const OPPOSITE_KEYS: Record<string, string> = {
    Left: 'Right',
    Right: 'Left',
    ArrowLeft: 'ArrowRight',
    ArrowRight: 'ArrowLeft',
};

/**
 * Swap the horizontal arrows when the text of an element goes from right to left, so that the arrow that points
 * to the end of the line is always the right one.
 * @param key The `key` of a keyboard event.
 * @param element The element.
 * @returns The opposite arrow in right to left elements, the same key otherwise.
 */
export function getLogicalKey(key: string, element: HTMLElement): string {
    const opposite = OPPOSITE_KEYS[key];
    return opposite && getComputedStyle(element).direction === 'rtl'
        ? opposite
        : key;
}
