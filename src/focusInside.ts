import { containsNode, getFocusedElement } from './dom';
import { hasFocusVisible } from './isFocusVisible';

/**
 * The inputs where the user does not type.
 */
const NON_TEXT_INPUTS = [
    'button',
    'checkbox',
    'color',
    'file',
    'image',
    'radio',
    'range',
    'reset',
    'submit',
];

/**
 * Check if the user types in an element: browsers always show the focus there.
 * @param element The element to check.
 * @returns True for text fields and editable elements.
 */
function isTextField(element: Element | null): boolean {
    if (element instanceof HTMLInputElement) {
        return !NON_TEXT_INPUTS.includes(element.type);
    }
    return (
        element instanceof HTMLTextAreaElement ||
        (element instanceof HTMLElement && element.isContentEditable)
    );
}

/**
 * Focus an element of a container from code, e.g. the first one of a dialog that opens. When the focus enters the
 * container, the focus ring is shown only if the element focused before showed it (`:focus-visible`). It is the rule
 * suggested to the browsers, but the ones that do not focus the pressed buttons (Safari) have no element to start from,
 * and show the ring also after a press, and others (Firefox) only look at the last input.
 * Text fields always show the focus, so when the focus enters one, or comes from one, it is up to the browser.
 * The focus that moves inside of the container, e.g. with Tab in a focus trap, or that leaves it, is up to the browser.
 * @param container The container.
 * @param element The element to focus: the container itself, or a descendant.
 * @param options The options of `focus()`. A `focusVisible` option wins over the element focused before.
 */
export function focusInside(
    container: HTMLElement,
    element: HTMLElement,
    options: FocusOptions = {}
): void {
    const focused = getFocusedElement(container.ownerDocument);
    const isInside = focused !== container && containsNode(container, focused);
    const entering =
        container.contains(element) && (element === container || !isInside);
    if (entering && !isTextField(element) && !isTextField(focused)) {
        element.focus({
            focusVisible: hasFocusVisible(focused),
            ...options,
        });
    } else {
        element.focus(options);
    }
}
