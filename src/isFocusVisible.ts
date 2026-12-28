import { getFocusedElement } from './dom';

/**
 * Check if an element has the focus and shows the focus ring (`:focus-visible`).
 * @param element The element to check.
 * @returns True if the element shows the focus ring, false also when there is no element.
 */
export function hasFocusVisible(element: Element | null | undefined): boolean {
    return !!element?.matches(':focus-visible');
}

/**
 * Check if the focused element of a document shows the focus ring (`:focus-visible`), e.g. because the focus was moved
 * with the keyboard. The element is also looked for inside of the shadow roots: their host does not match
 * `:focus-visible` when the focus is on one of its descendants.
 * To check a given element, use `hasFocusVisible`.
 * @param document The document.
 * @returns True if there is a focused element and it shows the focus ring.
 */
export function isFocusVisible(document: Document): boolean {
    return hasFocusVisible(getFocusedElement(document));
}
