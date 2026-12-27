import { getFocusedElement } from './dom';

/**
 * Check if the focused element of a document shows the focus ring (`:focus-visible`), e.g. because the focus was moved
 * with the keyboard. The element is also looked for inside of the shadow roots: their host does not match
 * `:focus-visible` when the focus is on one of its descendants.
 * To check a given element, use `element.matches(':focus-visible')`.
 * @param document The document.
 * @returns True if there is a focused element and it shows the focus ring.
 */
export function isFocusVisible(document: Document): boolean {
    return !!getFocusedElement(document)?.matches(':focus-visible');
}
