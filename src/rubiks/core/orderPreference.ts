export const DEFAULT_ORDER = 3;
export const MIN_ORDER = 2;
export const MAX_ORDER = 10;
export const SELECTED_ORDER_STORAGE_KEY = "selected-order-Rubik";

export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}

export function getSafeLocalStorage(): StorageLike | null {
    try {
        if (typeof localStorage === "undefined") {
            return null;
        }
        return localStorage;
    } catch (_error) {
        return null;
    }
}

export function parseOrder(value: unknown): number | null {
    let parsed: number;

    if (typeof value === "number") {
        parsed = value;
    } else if (typeof value === "string") {
        const trimmed = value.trim();
        if (!/^\d+$/.test(trimmed)) {
            return null;
        }
        parsed = Number(trimmed);
    } else {
        return null;
    }

    if (!Number.isInteger(parsed) || parsed < MIN_ORDER || parsed > MAX_ORDER) {
        return null;
    }

    return parsed;
}

export function loadSelectedOrder(storage: StorageLike | undefined | null): number | null {
    if (!storage) {
        return null;
    }

    try {
        return parseOrder(storage.getItem(SELECTED_ORDER_STORAGE_KEY));
    } catch (_error) {
        return null;
    }
}

export function saveSelectedOrder(storage: StorageLike | undefined | null, order: number): void {
    const validOrder = parseOrder(order);
    if (!storage || validOrder === null) {
        return;
    }

    try {
        storage.setItem(SELECTED_ORDER_STORAGE_KEY, String(validOrder));
    } catch (_error) {
        // Ignore storage errors so unavailable or restricted storage never blocks gameplay.
    }
}
