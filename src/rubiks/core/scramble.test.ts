import {describe, expect, it} from "vitest";
import {Vector3} from "three";
import type {CubeElement} from "./cubeData";
import CubeState from "./cubeState";
import {applyScrambleMove, generateScrambleMoves} from "./scramble";
import {SquareMesh} from "./square";

const seededRandom = (seed: number) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
};

const buildSolvedElements = (order: number): CubeElement[] => {
    const elements: CubeElement[] = [];
    const border = (order - 1) / 2;

    for (let axis = 0; axis < 3; axis++) {
        for (const side of [-1, 1]) {
            const normal = new Vector3().setComponent(axis, side);
            for (let row = 0; row < order; row++) {
                for (let col = 0; col < order; col++) {
                    const pos = normal.clone().multiplyScalar(order / 2);
                    pos.setComponent((axis + 1) % 3, row - border);
                    pos.setComponent((axis + 2) % 3, col - border);
                    elements.push({color: axis * 2 + (side === 1 ? 1 : 0), pos, normal: normal.clone()});
                }
            }
        }
    }

    return elements;
};

const validateFinish = (elements: CubeElement[]) => {
    return new CubeState(elements.map((element) => new SquareMesh(element))).validateFinish();
};

describe("scramble moves", () => {
    it.each([2, 3, 10])("generates deterministic legal moves for order %i", (order) => {
        const count = order * 4;
        const moves = generateScrambleMoves(order, count, seededRandom(12345));

        expect(moves).toHaveLength(count);
        expect(moves).toEqual(generateScrambleMoves(order, count, seededRandom(12345)));

        moves.forEach((move, index) => {
            expect([0, 1, 2]).toContain(move.axis);
            expect([-1, 1]).toContain(move.direction);
            expect(Number.isInteger(move.layer)).toBe(true);
            expect(move.layer).toBeGreaterThanOrEqual(0);
            expect(move.layer).toBeLessThan(order);
            const previous = moves[index - 1];
            if (previous) {
                expect([move.axis, move.layer]).not.toEqual([previous.axis, previous.layer]);
            }
        });
    });

    it.each([2, 3, 10])("scrambles order %i while preserving the sticker colors", (order) => {
        const solved = buildSolvedElements(order);
        const moves = generateScrambleMoves(order, order * 4, seededRandom(12345));
        const scrambled = moves.reduce((elements, move) => applyScrambleMove(elements, order, move), solved);
        const colors = (elements: CubeElement[]) => elements.map((element) => element.color).sort();

        expect(validateFinish(solved)).toBe(true);
        expect(validateFinish(scrambled)).toBe(false);
        expect(colors(scrambled)).toEqual(colors(solved));
    });

    it.each([2, 3, 10])("restores order %i after a move and its inverse", (order) => {
        const solved = buildSolvedElements(order);
        const turned = applyScrambleMove(solved, order, {axis: 0, layer: 0, direction: 1});
        const restored = applyScrambleMove(turned, order, {axis: 0, layer: 0, direction: -1});

        expect(validateFinish(turned)).toBe(false);
        expect(validateFinish(restored)).toBe(true);
        expect(restored).toEqual(solved);
    });
});
