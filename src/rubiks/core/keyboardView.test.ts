import {expect, it, vi} from "vitest";
import {Group, Object3D, Vector3} from "three";
import * as controls from "./control";
import {Cube} from "./cube";

class Canvas extends EventTarget {
    tabIndex = -1;
    attributes = new Map<string, string>();
    setAttribute(name: string, value: string) { this.attributes.set(name, value); }
}

function press(target: EventTarget, key: string, modifiers = {}) {
    const event = Object.assign(new Event("keydown", {cancelable: true}), {key}, modifiers);
    target.dispatchEvent(event);
    return event;
}

it("rotates the current cube root with arrow keys, not any piece or its state", () => {
    const canvas = new Canvas() as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", {getElementById: () => null});
    vi.stubGlobal("localStorage", {getItem: () => null});
    try {
        const original = new Cube(3);
        const cube = new Cube(4);
        cube.position.set(1, 2, 3);
        let current = original;
        const oldOrientation = original.quaternion.clone();
        const originalState = cube.state;
        const pieces = cube.squares.map(s => [s.position.toArray(), s.quaternion.toArray(), s.element.pos.toArray(), s.element.normal.toArray(), s.element.color]);
        const render = vi.fn();
        expect(typeof controls.bindKeyboardView).toBe("function");
        controls.bindKeyboardView(canvas, () => current, render);
        expect(canvas.tabIndex).toBe(0);
        expect((canvas as unknown as Canvas).attributes.get("aria-label")).toBeTruthy();
        current = cube;
        const expected = new Group();
        expected.quaternion.copy(cube.quaternion);
        expected.rotateOnWorldAxis(new Vector3(0, 1, 0), Math.PI / 12);
        expect(press(canvas, "ArrowRight").defaultPrevented).toBe(true);
        expect(cube.quaternion.angleTo(expected.quaternion)).toBeLessThan(0.000001);
        expect(original.quaternion.angleTo(oldOrientation)).toBeLessThan(0.000001);
        expect(cube.position.toArray()).toEqual([1, 2, 3]);
        expect(cube.state).toBe(originalState);
        expect(cube.finish).toBe(true);
        expect(cube.squares.map(s => [s.position.toArray(), s.quaternion.toArray(), s.element.pos.toArray(), s.element.normal.toArray(), s.element.color])).toEqual(pieces);
        expect(render).toHaveBeenCalledTimes(1);
    } finally {
        vi.unstubAllGlobals();
    }
});

it("leaves unrelated keys and form controls alone", () => {
    const canvas = new Canvas() as unknown as HTMLCanvasElement;
    const cube = new Object3D();
    const render = vi.fn();
    expect(typeof controls.bindKeyboardView).toBe("function");
    controls.bindKeyboardView(canvas, () => cube, render);
    const select = new EventTarget();
    expect(press(select, "ArrowDown").defaultPrevented).toBe(false);
    expect(press(canvas, "Tab").defaultPrevented).toBe(false);
    expect(press(canvas, "ArrowLeft", {altKey:true}).defaultPrevented).toBe(false);
    expect(press(canvas, "ArrowRight", {isComposing:true}).defaultPrevented).toBe(false);
    expect(render).not.toHaveBeenCalled();
    expect(cube.quaternion.toArray()).toEqual([0, 0, 0, 1]);
});
