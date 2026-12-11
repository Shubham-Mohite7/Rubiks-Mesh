import {Matrix4, Vector3} from "three";
import type {CubeElement} from "./cubeData";

const AXES = [0, 1, 2] as const;

export interface ScrambleMove {
    axis: typeof AXES[number];
    layer: number;
    direction: -1 | 1;
}

export const generateScrambleMoves = (order: number, count: number, random = Math.random): ScrambleMove[] => {
    const moves: ScrambleMove[] = [];
    const layerCount = AXES.length * order;
    let previous = -1;

    for (let i = 0; i < count; i++) {
        const choices = previous === -1 ? layerCount : layerCount - 1;
        let index = Math.floor(random() * choices);
        // Skip the previous axis and layer without retrying the random draw.
        if (previous !== -1 && index >= previous) {
            index++;
        }
        moves.push({
            axis: AXES[Math.floor(index / order)],
            layer: index % order,
            direction: random() < 0.5 ? -1 : 1
        });
        previous = index;
    }

    return moves;
};

export const getTemPos = (element: CubeElement, squareSize: number) => {
    const inward = element.normal.clone().normalize().multiplyScalar(-0.5 * squareSize);
    return element.pos.clone().add(inward);
};

export const getLayerCoordinate = (order: number, layer: number, squareSize: number) => {
    return (layer - (order - 1) / 2) * squareSize;
};

export const applyScrambleMove = (elements: CubeElement[], order: number, move: ScrambleMove, squareSize = 1): CubeElement[] => {
    const axis = new Vector3().setComponent(move.axis, 1);
    const coordinate = getLayerCoordinate(order, move.layer, squareSize);
    const rotation = new Matrix4().makeRotationAxis(axis, move.direction * Math.PI / 2);
    // A quarter-turn matrix contains only -1, 0 and 1. Snap it to keep normals exact.
    for (let i = 0; i < rotation.elements.length; i++) {
        rotation.elements[i] = Math.round(rotation.elements[i]);
    }

    return elements.map((element) => {
        if (getTemPos(element, squareSize).dot(axis) !== coordinate) {
            return element;
        }
        return {
            ...element,
            pos: element.pos.clone().applyMatrix4(rotation),
            normal: element.normal.clone().applyMatrix4(rotation)
        };
    });
};
