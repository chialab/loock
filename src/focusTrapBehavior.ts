import { getFocusedElement } from './dom';
import { type FocusManagerOptions, focusManager } from './focusManager';
import { inertTree, restoreAttribute } from './helpers';
import { hasFocusVisible } from './isFocusVisible';

/**
 * Create a focus trap helper span.
 * @param document The document to create the span in.
 * @returns The focus trap helper span.
 */
function createTrapHelper(document: Document) {
    const span = document.createElement('span');
    span.tabIndex = -1;
    span.ariaHidden = 'true';
    span.style.position = 'absolute';
    span.style.opacity = '0';

    return span;
}

export interface FocusTrapImpl {
    /**
     * The trap start element to use instead of creating one.
     */
    startHelper?: HTMLElement;
    /**
     * The trap end element to use instead of creating one
     */
    endHelper?: HTMLElement;
    /**
     * Whether to use Shadow DOM.
     */
    useShadowDOM?: boolean;
    /**
     * Whether to insert the trap start and end elements.
     */
    insertHelpers?: boolean;
}

export interface FocusTrapOptions extends FocusManagerOptions {
    /**
     * Whether to inert the other elements of the page.
     */
    inert?: boolean;
    /**
     * Whether to restore focus to the previous element.
     */
    restore?: boolean;
    /**
     * Whether to exit the focus trap on focus out.
     */
    exitOnFocusOut?: boolean;
    /**
     * Whether to focus the container when entering the focus context.
     */
    focusContainer?: boolean;
    /**
     * A function that is called when the focus context is entered.
     */
    onEnter?: () => void | Promise<void>;
    /**
     * A function that is called when the focus context is exited.
     */
    onExit?: () => void | Promise<void>;
    /**
     * A function that is called before the user exits the focus context, with the Escape key or moving the focus out.
     * Return `false` to keep the context. It is not called by `disconnect()`.
     */
    beforeExit?: () => boolean | undefined | Promise<boolean | undefined>;
    /**
     * The focus trap implementation configuration.
     * @deprecated Using trap helpers is deprecated and will be removed in future versions.
     */
    trapImpl?: FocusTrapImpl;
}

/**
 * A Focus Context controller.
 */
export interface FocusTrapBehavior {
    readonly connected: boolean;
    connect: () => Promise<void>;
    /**
     * Release the focus trap, at once and without calling `beforeExit`.
     * @param force Deprecated: the trap is always released.
     */
    disconnect: (force?: boolean) => Promise<void>;
    startHelper: HTMLElement | null;
    endHelper: HTMLElement | null;
}

/**
 * A Focus Context.
 * @param node The root node of the focus context.
 * @param options The focus context options.
 */
export function focusTrapBehavior(
    node: HTMLElement,
    options: FocusTrapOptions = {}
): FocusTrapBehavior {
    /**
     * Whether the focus context is active.
     */
    let connected = false;

    /**
     * The number of times the focus context has been entered.
     */
    let session = 0;

    /**
     * The tabindex of the root node.
     */
    let tabIndex: string | null = null;

    /**
     * A function that restores tree status.
     */
    let restoreTreeState: (() => void) | null = null;

    /**
     * The node to restore focus to.
     */
    let restoreFocusNode: HTMLElement | null = null;

    /**
     * The currently focused node.
     */
    let currentNode: HTMLElement | null = null;

    /**
     * The start of the focus trap.
     * @deprecated Using trap helpers is deprecated and will be removed in future versions.
     */
    const startHelper: HTMLElement | null = options.trapImpl
        ? (options.trapImpl.startHelper ?? createTrapHelper(node.ownerDocument))
        : null;

    /**
     * The end of the focus trap.
     * @deprecated Using trap helpers is deprecated and will be removed in future versions.
     */
    const endHelper: HTMLElement | null = options.trapImpl
        ? (options.trapImpl.endHelper ?? createTrapHelper(node.ownerDocument))
        : null;

    const manager = focusManager(node, options);

    /**
     * Enter the focus context.
     */
    const connect: () => Promise<void> = async () => {
        if (connected) {
            return;
        }

        connected = true;
        session++;

        const {
            trapImpl = {},
            inert = false,
            focusContainer = false,
            onEnter,
        } = options;
        tabIndex = node.getAttribute('tabindex');
        if (focusContainer && !tabIndex) {
            node.setAttribute('tabindex', '0');
        }

        let root: HTMLElement | DocumentFragment = node;
        if (trapImpl) {
            startHelper?.addEventListener(
                'focus',
                (event) => {
                    event.stopImmediatePropagation();
                    event.stopPropagation();
                    event.preventDefault();

                    if (currentNode === node) {
                        manager.focusFirst();
                    } else if (focusContainer) {
                        currentNode = node;
                        manager.focusNode(node);
                    } else {
                        manager.focusLast();
                    }
                },
                true
            );

            endHelper?.addEventListener(
                'focus',
                (event) => {
                    event.stopImmediatePropagation();
                    event.stopPropagation();
                    event.preventDefault();

                    if (currentNode === node) {
                        manager.focusLast();
                    } else if (focusContainer) {
                        currentNode = node;
                        manager.focusNode(node);
                    } else {
                        manager.focusFirst();
                    }
                },
                true
            );

            if (trapImpl.useShadowDOM) {
                if (node.shadowRoot) {
                    root = node.shadowRoot;
                } else {
                    root = node.attachShadow({ mode: 'open' });
                    root.append(node.ownerDocument.createElement('slot'));
                }
            }
            if (trapImpl.insertHelpers && startHelper && endHelper) {
                startHelper.tabIndex = 0;
                endHelper.tabIndex = 0;
                root.prepend(startHelper);
                root.append(endHelper);
            }
        }

        // MUST use the `focusin` event because it fires after the bound `focus` on trap helpers
        node.addEventListener('focusin', handleFocusIn, true);
        node.addEventListener('focusout', handleFocusOut, true);
        node.addEventListener('blur', handleFocusOut, true);
        node.addEventListener('keydown', handleKeyDown, true);
        restoreFocusNode = manager.getActiveElement();

        const focusable = manager.findFocusable();
        const activeInTrap =
            restoreFocusNode !== null && focusable.includes(restoreFocusNode);

        if (!activeInTrap) {
            if (focusContainer) {
                manager.focusNode(node);
            } else {
                manager.focusFirst();
            }
        } else {
            currentNode = restoreFocusNode;
        }

        if (inert) {
            restoreTreeState = inertTree(node, node.ownerDocument.body);
        }

        if (onEnter) {
            await onEnter();
        }
        node.dispatchEvent(new CustomEvent('focusenter'));
    };

    /**
     * Leave the focus context when the user asks for it, unless `beforeExit` prevents it.
     */
    const requestExit = async () => {
        const { beforeExit } = options;
        if (beforeExit) {
            const currentSession = session;
            if ((await beforeExit()) === false || session !== currentSession) {
                return;
            }
        }
        await disconnect();
    };

    /**
     * Leave the focus context.
     */
    const disconnect: () => Promise<void> = async () => {
        if (!connected) {
            return;
        }

        const { restore = true, onExit } = options;

        connected = false;

        restoreAttribute(node, 'tabindex', tabIndex);
        node.removeEventListener('focusin', handleFocusIn, true);
        node.removeEventListener('focusout', handleFocusOut, true);
        node.removeEventListener('blur', handleFocusOut, true);
        node.removeEventListener('keydown', handleKeyDown, true);

        if (restoreTreeState) {
            restoreTreeState();
            restoreTreeState = null;
        }
        if (restore && restoreFocusNode) {
            if (restoreFocusNode.isConnected) {
                manager.focusNode(restoreFocusNode);
            } else if (node.isConnected) {
                manager.focusNode(node);
            }
        }
        if (startHelper) {
            startHelper.tabIndex = -1;
        }
        if (endHelper) {
            endHelper.tabIndex = -1;
        }
        restoreFocusNode = null;

        if (onExit) {
            await onExit();
        }
        node.dispatchEvent(new CustomEvent('focusexit'));
    };

    /**
     * Handle focusin events.
     * @param event The focusin event.
     */
    const handleFocusIn = (event: FocusEvent) => {
        currentNode = event.target as HTMLElement;
    };

    const handleFocusOut = (event: FocusEvent) => {
        if (!connected) {
            return;
        }
        const relatedTarget = event.relatedTarget as HTMLElement | null;
        if (!relatedTarget || node.contains(relatedTarget)) {
            return;
        }
        const { exitOnFocusOut = true } = options;
        if (exitOnFocusOut) {
            restoreFocusNode = null;
            currentNode = null;
            requestExit();
        } else if (currentNode) {
            manager.focusNode(currentNode);
        } else {
            manager.focusFirst();
        }
    };

    /**
     * Move the focus with Tab to the first or to the last element.
     * If it is the only one, it already has the focus: show the focus ring on it.
     * @param backwards Whether Shift is pressed.
     */
    const wrapFocus = (backwards: boolean) => {
        const focusable = manager.findFocusable();
        const target = focusable[backwards ? focusable.length - 1 : 0];
        if (
            target &&
            getFocusedElement(node.ownerDocument) === target &&
            !hasFocusVisible(target)
        ) {
            // browsers ignore `focusVisible` on the element that has the focus
            target.blur();
            target.focus({ ...options.focusOptions, focusVisible: true });
        } else if (backwards) {
            manager.focusLast();
        } else {
            manager.focusFirst();
        }
    };

    /**
     * Handle keydown events.
     * @param event The keydown event.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
        if (!connected) {
            return;
        }
        switch (event.key) {
            case 'Esc':
            case 'Escape':
                event.preventDefault();
                requestExit();
                break;
            case 'Tab': {
                const focusable = manager.findFocusable();
                if (currentNode) {
                    if (currentNode === node) {
                        event.preventDefault();
                        wrapFocus(event.shiftKey);
                    } else {
                        const io = focusable.indexOf(currentNode);
                        if (io === -1) {
                            event.preventDefault();

                            wrapFocus(event.shiftKey);
                        } else if (event.shiftKey && io === 0) {
                            event.preventDefault();
                            wrapFocus(true);
                        } else if (
                            !event.shiftKey &&
                            io === focusable.length - 1
                        ) {
                            event.preventDefault();
                            wrapFocus(false);
                        }
                    }
                }
                break;
            }
        }
    };

    return {
        get connected() {
            return connected;
        },
        connect,
        disconnect,
        startHelper,
        endHelper,
    };
}
