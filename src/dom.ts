/**
 * Get the focused element, also inside of the shadow roots.
 * @param document The document.
 * @returns The innermost focused element.
 */
export function getFocusedElement(document: Document): Element | null {
    let element = document.activeElement;
    while (element?.shadowRoot?.activeElement) {
        element = element.shadowRoot.activeElement;
    }
    return element;
}

/**
 * Check if an element is the focused one, also inside of a shadow root.
 * The focus on a descendant does not count, also when it is in the shadow root of the element.
 * @param element The element to check.
 * @returns True if the element has the focus, false also when there is no element.
 */
export function hasFocus(element: Element | null | undefined): boolean {
    return !!element && getFocusedElement(element.ownerDocument) === element;
}

/**
 * Check if the focus is on an element or inside it (`:focus-within`), also through shadow roots.
 * To check only the element, use `hasFocus`.
 * @param element The element to check.
 * @returns True if the element contains the focus, false also when there is no element.
 */
export function hasFocusWithin(element: Element | null | undefined): boolean {
    return !!element?.matches(':focus-within');
}

/**
 * Check if a node is inside an element, also through shadow roots.
 * @param element The element.
 * @param node The node.
 * @returns True if the element contains the node, or if it is the node.
 */
export function containsNode(
    element: Element,
    node: Node | null | undefined
): boolean {
    let current = node;
    while (current) {
        if (element.contains(current)) {
            return true;
        }
        const root = current.getRootNode();
        current = 'host' in root ? (root as ShadowRoot).host : null;
    }
    return false;
}
