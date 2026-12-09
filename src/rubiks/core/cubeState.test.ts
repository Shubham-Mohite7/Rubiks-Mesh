import {describe, expect, it} from "vitest";
import {Vector3} from "three";
import CubeState from "./cubeState";
import {SquareMesh} from "./square";
import type {CubeElement} from "./cubeData";

/**
 * The six face normals `validateFinish` groups squares by, in the same
 * order as the implementation: top, bottom, left, right, front, back.
 */
const FACE_NORMALS = [
    new Vector3(0, 1, 0),
    new Vector3(0, -1, 0),
    new Vector3(-1, 0, 0),
    new Vector3(1, 0, 0),
    new Vector3(0, 0, 1),
    new Vector3(0, 0, -1),
];

/** One distinct color per face, matching the default palette order. */
const FACE_COLORS = ["#fb3636", "#ff9351", "#fade70", "#9de16f", "#51acfa", "#da6dfa"];

/**
 * Build a solved cube of the given order as plain `SquareMesh` fixtures.
 * No rendering or WebGL is involved: `validateFinish` only reads each
 * square's `element.normal` and `element.color`, so positions are kept
 * plausible but arbitrary.
 */
const buildSolvedSquares = (order: number): SquareMesh[] => {
    const squares: SquareMesh[] = [];
    const border = order / 2 - 0.5;

    for (let face = 0; face < 6; face++) {
        for (let row = 0; row < order; row++) {
            for (let col = 0; col < order; col++) {
                // Spread the squares across the face plane; the exact
                // coordinates do not matter to `validateFinish`.
                const offset = (value: number) => -border + value;
                const normal = FACE_NORMALS[face];
                const pos = new Vector3(
                    normal.x !== 0 ? normal.x * (border + 0.5) : offset(col),
                    normal.y !== 0 ? normal.y * (border + 0.5) : offset(row),
                    normal.z !== 0 ? normal.z * (border + 0.5) : offset(row)
                );
                const element: CubeElement = {
                    color: FACE_COLORS[face],
                    pos,
                    normal: normal.clone(),
                };
                squares.push(new SquareMesh(element));
            }
        }
    }

    return squares;
};

describe("CubeState.validateFinish", () => {
    it("reports a solved 2x2 cube (the smallest supported order) as finished", () => {
        const state = new CubeState(buildSolvedSquares(2));
        expect(state.validateFinish()).toBe(true);
    });

    it("reports a solved 3x3 cube as finished", () => {
        const state = new CubeState(buildSolvedSquares(3));
        expect(state.validateFinish()).toBe(true);
    });

    it("reports a solved 4x4 cube as finished", () => {
        const state = new CubeState(buildSolvedSquares(4));
        expect(state.validateFinish()).toBe(true);
    });

    it("reports a cube with one mixed-color face as unfinished", () => {
        const squares = buildSolvedSquares(3);
        // Recolor a single square on the top face to the bottom face's color.
        const topFaceSquares = squares.filter((square) => square.element.normal.equals(new Vector3(0, 1, 0)));
        topFaceSquares[0].element.color = FACE_COLORS[1];

        const state = new CubeState(squares);
        expect(state.validateFinish()).toBe(false);
    });

    it("reports a cube with a single swapped pair of stickers as unfinished", () => {
        const squares = buildSolvedSquares(3);
        // Swap the colors of one top-face square and one front-face square,
        // as a quarter-turn of a layer would move stickers between faces.
        const topSquare = squares.find((square) => square.element.normal.equals(new Vector3(0, 1, 0)))!;
        const frontSquare = squares.find((square) => square.element.normal.equals(new Vector3(0, 0, 1)))!;
        const topColor = topSquare.element.color;
        topSquare.element.color = frontSquare.element.color;
        frontSquare.element.color = topColor;

        const state = new CubeState(squares);
        expect(state.validateFinish()).toBe(false);
    });

    it("reports a rotated/misaligned square as unfinished", () => {
        const squares = buildSolvedSquares(3);
        // Rotate one top-face square's normal onto the front face while it
        // keeps the top face's color: the sticker no longer belongs to the
        // face it sits on, so the front face becomes mixed-color.
        const topSquare = squares.find((square) => square.element.normal.equals(new Vector3(0, 1, 0)))!;
        topSquare.element.normal = new Vector3(0, 0, 1);

        const state = new CubeState(squares);
        expect(state.validateFinish()).toBe(false);
    });

    it("reports a cube as finished when every face is uniform, even if face colors are permuted", () => {
        const squares = buildSolvedSquares(3);
        // Swap the whole top and bottom face colors: each face still has
        // one consistent color, so the solved-state check passes.
        for (const square of squares) {
            if (square.element.normal.equals(new Vector3(0, 1, 0))) {
                square.element.color = FACE_COLORS[1];
            } else if (square.element.normal.equals(new Vector3(0, -1, 0))) {
                square.element.color = FACE_COLORS[0];
            }
        }

        const state = new CubeState(squares);
        expect(state.validateFinish()).toBe(true);
    });
});
