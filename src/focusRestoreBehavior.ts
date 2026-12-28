/**
 * Options for the focus restore behavior.
 */
export interface FocusRestoreBehaviorOptions {
    /**
     * The elements that can receive the focus when the element releases it, in order.
     * The ones after the element in the list are tried first, then the ones before it, closest first.
     * The list is never inferred from the document: only these elements are considered.
     */
    candidates: Element[] | (() => Element[]);
}

/**
 * Behavior controller for moving the focus out of an element that is going away.
 */
export interface FocusRestoreBehavior {
    /**
     * Whether the behavior is connected.
     */
    readonly connected: boolean;
    /**
     * The element focused before the focus entered the element, if any.
     */
    readonly previousFocus: HTMLElement | null;
    connect(): void;
    disconnect(): void;
    /**
     * Move the focus out of the element, if it is inside it or if it has been lost because the element has been removed:
     * to the first candidate that accepts it, or back to the element focused before the focus entered the element.
     * @returns True if the focus has been moved.
     */
    restore(): boolean;
}

/**
 * The state of the connected behaviors, to hand the previous focus over to the candidate that receives the focus.
 */
const states = new WeakMap<Element, { previousFocus: HTMLElement | null }>();

/** Read focus in the document or in the embedding application's shadow root. */
function activeElementFor(element: Element): Element | null {
    const root = element.getRootNode();
    return 'activeElement' in root
        ? (root as Document | ShadowRoot).activeElement
        : null;
}

/**
 * Try to focus an element.
 * @param element The element to focus.
 * @returns True if the element, or one of its descendants, has the focus.
 */
function tryFocus(element: Element): boolean {
    if (
        !element.isConnected ||
        !(element instanceof HTMLElement || element instanceof SVGElement)
    ) {
        return false;
    }
    element.focus();
    const activeElement = activeElementFor(element);
    return activeElement === element || element.contains(activeElement);
}

/**
 * Keep the focus from being lost when an element that contains it is removed or hidden:
 * `restore()` moves it to the next candidate of a list (or to the previous one), or back to the element focused
 * before the focus entered the element. A candidate that has the behavior too receives the element focused before,
 * so that releasing a chain of elements one by one (e.g. a stack of notifications) brings the focus back where it was.
 * @param element The target element.
 * @param options The behavior options.
 * @returns The behavior controller.
 */
export function focusRestoreBehavior(
    element: HTMLElement,
    options: FocusRestoreBehaviorOptions
): FocusRestoreBehavior {
    let connected = false;
    const state = { previousFocus: null as HTMLElement | null };

    // `focus` and not `focusin`, which is not fired when a listener of `focus` moves the focus again
    const onFocus = (event: FocusEvent) => {
        const relatedTarget = event.relatedTarget;
        if (
            relatedTarget instanceof HTMLElement &&
            relatedTarget !== element &&
            !element.contains(relatedTarget)
        ) {
            state.previousFocus = relatedTarget;
        }
    };

    const getCandidates = () => {
        const list =
            typeof options.candidates === 'function'
                ? options.candidates()
                : options.candidates;
        const index = list.indexOf(element);
        const after = index === -1 ? list : list.slice(index + 1);
        const before = index === -1 ? [] : list.slice(0, index).reverse();
        return [...after, ...before].filter(
            (candidate) => candidate !== element && !element.contains(candidate)
        );
    };

    const containsFocus = () => {
        const activeElement = activeElementFor(element);
        return activeElement === element || element.contains(activeElement);
    };

    // when the element is removed with the focus inside, the browser moves it to the body
    const isFocusLost = () => {
        const { activeElement, body } = element.ownerDocument;
        return (
            !element.isConnected && (!activeElement || activeElement === body)
        );
    };

    return {
        get connected() {
            return connected;
        },
        get previousFocus() {
            return state.previousFocus;
        },
        connect() {
            if (connected) {
                return;
            }
            connected = true;
            states.set(element, state);
            element.addEventListener('focus', onFocus, true);
        },
        disconnect() {
            connected = false;
            states.delete(element);
            element.removeEventListener('focus', onFocus, true);
        },
        restore() {
            const previousFocus = state.previousFocus;
            state.previousFocus = null;
            if (!containsFocus() && !isFocusLost()) {
                return false;
            }

            for (const candidate of getCandidates()) {
                if (tryFocus(candidate)) {
                    const candidateState = states.get(candidate);
                    if (candidateState) {
                        candidateState.previousFocus = previousFocus;
                    }
                    return true;
                }
            }

            if (previousFocus && !element.contains(previousFocus)) {
                return tryFocus(previousFocus);
            }

            return false;
        },
    };
}
