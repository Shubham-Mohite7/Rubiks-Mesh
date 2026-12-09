import {describe, expect, it} from "vitest";
import {
    DEFAULT_ORDER,
    MAX_ORDER,
    MIN_ORDER,
    SELECTED_ORDER_STORAGE_KEY,
    StorageLike,
    loadSelectedOrder,
    parseOrder,
    saveSelectedOrder
} from "./orderPreference";

function createFakeStorage(initial: Record<string, string> = {}): StorageLike & {data: Map<string, string>} {
    const data = new Map<string, string>(Object.entries(initial));
    return {
        data,
        getItem(key: string): string | null {
            return data.has(key) ? data.get(key)! : null;
        },
        setItem(key: string, value: string): void {
            data.set(key, value);
        }
    };
}

describe("orderPreference", () => {
    describe("constants", () => {
        it("defines the expected default and bounds", () => {
            expect(DEFAULT_ORDER).toBe(3);
            expect(MIN_ORDER).toBe(2);
            expect(MAX_ORDER).toBe(10);
            expect(SELECTED_ORDER_STORAGE_KEY).toBe("selected-order-Rubik");
        });
    });

    describe("parseOrder", () => {
        it("accepts valid integers and numeric strings within [2, 10]", () => {
            expect(parseOrder(2)).toBe(2);
            expect(parseOrder(10)).toBe(10);
            expect(parseOrder("3")).toBe(3);
            expect(parseOrder("2")).toBe(2);
            expect(parseOrder("10")).toBe(10);
        });

        it("rejects out-of-range numbers, floats, non-numeric strings, and non-primitives", () => {
            expect(parseOrder(1)).toBeNull();
            expect(parseOrder(11)).toBeNull();
            expect(parseOrder(0)).toBeNull();
            expect(parseOrder(-3)).toBeNull();
            expect(parseOrder(3.5)).toBeNull();
            expect(parseOrder("3.5")).toBeNull();
            expect(parseOrder("abc")).toBeNull();
            expect(parseOrder("3px")).toBeNull();
            expect(parseOrder("")).toBeNull();
            expect(parseOrder("  ")).toBeNull();
            expect(parseOrder(null)).toBeNull();
            expect(parseOrder(undefined)).toBeNull();
            expect(parseOrder(NaN)).toBeNull();
            expect(parseOrder(Infinity)).toBeNull();
            expect(parseOrder({})).toBeNull();
            expect(parseOrder([3])).toBeNull();
            expect(parseOrder(true)).toBeNull();
        });
    });

    describe("loadSelectedOrder", () => {
        it("returns the saved valid order", () => {
            const storage = createFakeStorage({[SELECTED_ORDER_STORAGE_KEY]: "5"});
            expect(loadSelectedOrder(storage)).toBe(5);
        });

        it("returns null when the key is missing", () => {
            const storage = createFakeStorage();
            expect(loadSelectedOrder(storage)).toBeNull();
        });

        it("returns null for malformed or out-of-range stored values", () => {
            expect(loadSelectedOrder(createFakeStorage({[SELECTED_ORDER_STORAGE_KEY]: "not-a-number"}))).toBeNull();
            expect(loadSelectedOrder(createFakeStorage({[SELECTED_ORDER_STORAGE_KEY]: "3.5"}))).toBeNull();
            expect(loadSelectedOrder(createFakeStorage({[SELECTED_ORDER_STORAGE_KEY]: "1"}))).toBeNull();
            expect(loadSelectedOrder(createFakeStorage({[SELECTED_ORDER_STORAGE_KEY]: "11"}))).toBeNull();
            expect(loadSelectedOrder(createFakeStorage({[SELECTED_ORDER_STORAGE_KEY]: ""}))).toBeNull();
        });

        it("returns null without throwing when storage is unavailable or throws", () => {
            expect(loadSelectedOrder(undefined)).toBeNull();
            expect(loadSelectedOrder(null)).toBeNull();

            const throwingStorage: StorageLike = {
                getItem(): string | null {
                    throw new Error("storage unavailable");
                },
                setItem(): void {
                    // no-op
                }
            };
            expect(() => loadSelectedOrder(throwingStorage)).not.toThrow();
            expect(loadSelectedOrder(throwingStorage)).toBeNull();
        });
    });

    describe("saveSelectedOrder", () => {
        it("round-trips a valid order without disturbing per-order cube state keys", () => {
            const storage = createFakeStorage({"3-Rubik": "[{\"saved\":true}]"});

            saveSelectedOrder(storage, 6);

            expect(storage.getItem(SELECTED_ORDER_STORAGE_KEY)).toBe("6");
            expect(loadSelectedOrder(storage)).toBe(6);
            expect(storage.getItem("3-Rubik")).toBe("[{\"saved\":true}]");
        });

        it("does not write invalid orders", () => {
            const storage = createFakeStorage();

            saveSelectedOrder(storage, 1);
            saveSelectedOrder(storage, 11);
            saveSelectedOrder(storage, 3.5);
            saveSelectedOrder(storage, NaN);

            expect(storage.data.size).toBe(0);
        });

        it("does not throw when storage is unavailable or setItem throws", () => {
            expect(() => saveSelectedOrder(undefined, 4)).not.toThrow();
            expect(() => saveSelectedOrder(null, 4)).not.toThrow();

            const throwingStorage: StorageLike = {
                getItem(): string | null {
                    return null;
                },
                setItem(): void {
                    throw new Error("quota exceeded");
                }
            };
            expect(() => saveSelectedOrder(throwingStorage, 4)).not.toThrow();
        });
    });
});
