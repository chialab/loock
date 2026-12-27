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
