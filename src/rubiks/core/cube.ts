import {Camera, Color, Group, Matrix4, Vector2, Vector3} from "three";
import {setFinish} from "./statusbar";
import {getAngleBetweenTwoVector2, equalDirection} from "../util/math";
import {ndcToScreen} from "../util/transform";
import CubeData from "./cubeData";
import CubeState, {RotateDirection} from "./cubeState";
import {createSquare, SquareMesh} from "./square";
import {generateScrambleMoves, getLayerCoordinate, getTemPos} from "./scramble";

export class Cube extends Group {
    private data: CubeData;
    private scrambleState?: CubeState;
    public state!: CubeState;

    public get isScrambling() {
        return this.scrambleState === this.state;
    }

    public get squares() {
        return this.children as SquareMesh[];
    }

    /**
     * Cube order
     */
    public get order() {
        return this.data.cubeOrder;
    }

    /**
     * Square size
     */
    public get squareSize() {
        return this.data.elementSize;
    }

    /**
     * Whether in completed state
     */
    public get finish() {
        return this.state.validateFinish();
    }

    public constructor(order = 3) {
        super();

        this.data = new CubeData(order);

        this.createChildrenByData();

        this.rotateX(Math.PI * 0.25);
        this.rotateY(Math.PI * 0.25);
        setFinish(this.finish);
    }

    private createChildrenByData() {
        this.remove(...this.children);

        for (let i = 0; i < this.data.elements.length; i++) {
            const square = createSquare(new Color(this.data.elements[i].color), this.data.elements[i]);
            this.add(square);
        }

        this.state = new CubeState(this.squares);
    }

    /**
     * Rotate one face
     * @param mousePrePos Mouse screen coordinates before rotation
     * @param mouseCurPos Current mouse screen coordinates
     * @param controlSquare Controlled square
     * @param camera Camera
     * @param winSize Window size
     */
    public rotateOnePlane(mousePrePos: Vector2, mouseCurPos: Vector2, controlSquare: SquareMesh, camera: Camera, winSize: {w: number; h: number}) {
        if (this.isScrambling || mouseCurPos.distanceTo(mousePrePos) < 5) {
            return;
        }

        if (!this.squares.includes(controlSquare)) {
            return;
        }

        const screenDir = mouseCurPos.clone().sub(mousePrePos);
        if (screenDir.x === 0 && screenDir.y === 0) return;
        if (!this.state.inRotation) {
            const squareScreenPos = this.getSquareScreenPos(controlSquare, camera, winSize) as Vector2;

            const squareNormal = controlSquare.element.normal;
            const squarePos = controlSquare.element.pos;

            // Other squares on the same face as controlSquare
            const commonDirSquares = this.squares.filter((square) => square.element.normal.equals(squareNormal) && !square.element.pos.equals(squarePos));

            // square1 and square2 are two SquareMeshes in the vertical and horizontal directions on the same face
            let square1: SquareMesh | undefined;
            let square2: SquareMesh | undefined;
            for (let i = 0; i < commonDirSquares.length; i++) {
                if (squareNormal.x !== 0) {
                    if (commonDirSquares[i].element.pos.y === squarePos.y) {
                        square1 = commonDirSquares[i];
                    }
                    if (commonDirSquares[i].element.pos.z === squarePos.z) {
                        square2 = commonDirSquares[i];
                    }
                } else if (squareNormal.y !== 0) {
                    if (commonDirSquares[i].element.pos.x === squarePos.x) {
                        square1 = commonDirSquares[i];
                    }
                    if (commonDirSquares[i].element.pos.z === squarePos.z) {
                        square2 = commonDirSquares[i];
                    }
                } else if (squareNormal.z !== 0) {
                    if (commonDirSquares[i].element.pos.x === squarePos.x) {
                        square1 = commonDirSquares[i];
                    }
                    if (commonDirSquares[i].element.pos.y === squarePos.y) {
                        square2 = commonDirSquares[i];
                    }
                }

                if (square1 && square2) {
                    break;
                }
            }

            if (!square1 || !square2) {
                return;
            }

            const square1ScreenPos = this.getSquareScreenPos(square1, camera, winSize) as Vector2;
            const square2ScreenPos = this.getSquareScreenPos(square2, camera, winSize) as Vector2;

            // Record the four possible rotation directions
            const squareDirs: RotateDirection[] = [];

            const squareDir1 = {
                screenDir: new Vector2(square1ScreenPos.x - squareScreenPos.x, square1ScreenPos.y - squareScreenPos.y).normalize(),
                startSquare: controlSquare,
                endSquare: square1
            };
            const squareDir2 = {
                screenDir: new Vector2(square2ScreenPos.x - squareScreenPos.x, square2ScreenPos.y - squareScreenPos.y).normalize(),
                startSquare: controlSquare,
                endSquare: square2
            };
            squareDirs.push(squareDir1);
            squareDirs.push({
                screenDir: squareDir1.screenDir.clone().negate(),
                startSquare: square1,
                endSquare: controlSquare
            });
            squareDirs.push(squareDir2);
            squareDirs.push({
                screenDir: squareDir2.screenDir.clone().negate(),
                startSquare: square2,
                endSquare: controlSquare
            });

            // Determine rotation direction based on the angle between the four possible direction vectors and mouse movement direction; the direction with the smallest angle is the rotation direction
            let minAngle = Math.abs(getAngleBetweenTwoVector2(squareDirs[0].screenDir, screenDir));
            let rotateDir = squareDirs[0];  // Final determined rotation direction

            for (let i = 0; i < squareDirs.length; i++) {
                const angle = Math.abs(getAngleBetweenTwoVector2(squareDirs[i].screenDir, screenDir));

                if (minAngle > angle) {
                    minAngle = angle;
                    rotateDir = squareDirs[i];
                }
            }

            // Rotation axis: calculated using cross product of normal vector and rotation direction
            const rotateDirLocal = rotateDir.endSquare.element.pos.clone().sub(rotateDir.startSquare.element.pos).normalize();
            const rotateAxisLocal = squareNormal.clone().cross(rotateDirLocal).normalize(); // Rotation axis

            const layerCoordinate = getTemPos(controlSquare.element, this.squareSize).dot(rotateAxisLocal);
            const rotateSquares = this.getLayerSquares(rotateAxisLocal, layerCoordinate);

            this.state.setRotating(controlSquare, rotateSquares, rotateDir, rotateAxisLocal);
        }

        const rotateSquares = this.state.activeSquares; // Rotating squares
        const rotateAxisLocal = this.state.rotateAxisLocal; // Rotation axis

        // Rotation angle: use the projection length of screenDir in the rotation direction; the longer the projection length, the larger the rotation angle
        // The positive/negative value of the projection length affects the direction of the cube rotation angle
        // Rotation angle = projection length / cube size * 90 degrees
        const temAngle = getAngleBetweenTwoVector2(this.state.rotateDirection!.screenDir, screenDir);
        const screenDirProjectRotateDirLen = Math.cos(temAngle) * screenDir.length();
        const coarseCubeSize = this.getCoarseCubeSize(camera, winSize);
        const rotateAnglePI = screenDirProjectRotateDirLen / coarseCubeSize * Math.PI * 0.5; // Rotation angle
        const newRotateAnglePI = rotateAnglePI - this.state.rotateAnglePI;
        this.state.rotateAnglePI = rotateAnglePI;

        const rotateMat = new Matrix4();
        rotateMat.makeRotationAxis(rotateAxisLocal!, newRotateAnglePI);

        for (let i = 0; i < rotateSquares.length; i++) {
            rotateSquares[i].applyMatrix4(rotateMat);
            rotateSquares[i].updateMatrix();
        }
    }

    private getLayerSquares(axis: Vector3, coordinate: number) {
        return this.squares.filter((square) => getTemPos(square.element, this.squareSize).dot(axis) === coordinate);
    }

    /**
     * Update cube state after rotation
     */
    public getAfterRotateAnimation() {
        return this.getRotationAnimation(this.getNeededRotateAngle(), 500);
    }

    private getRotationAnimation(angle: number, quarterTurnMs: number) {
        const state = this.state;
        const rotateSpeed = Math.PI * 0.5 / quarterTurnMs;
        const turnAngle = Math.abs(angle);
        let rotatedAngle = 0;
        let lastTick: number | undefined;

        return (tick: number): boolean => {
            if (this.state !== state) {
                return false;
            }

            const time = tick - (lastTick ?? tick);
            lastTick = tick;
            if (rotatedAngle < turnAngle) {
                const step = Math.min(time * rotateSpeed, turnAngle - rotatedAngle);
                rotatedAngle += step;

                const rotateMat = new Matrix4().makeRotationAxis(state.rotateAxisLocal!, step * Math.sign(angle));
                for (const square of state.activeSquares) {
                    square.applyMatrix4(rotateMat);
                    square.updateMatrix();
                }
                return true;
            }

            state.rotateAnglePI += angle;
            this.updateStateAfterRotate();
            this.data.saveDataToLocal();
            return false;
        };
    }

    /**
     * Update state after rotation
     */
    private updateStateAfterRotate() {
        // Update data: CubeElement state, normal vectors, positions, etc. have changed after rotation
        const angleRelative360PI = this.state.rotateAnglePI % (Math.PI * 2);
        // const timesOfRight = angleRelative360PI / rightAnglePI; // How many 90 degrees the rotation angle is equivalent to

        if (Math.abs(angleRelative360PI) > 0.1) {

            // Update positions and normal vectors
            const rotateMat2 = new Matrix4();
            rotateMat2.makeRotationAxis(this.state.rotateAxisLocal!, angleRelative360PI);

            const pn: {
                nor: Vector3;
                pos: Vector3;
            }[] = [];

            for (let i = 0; i < this.state.activeSquares.length; i++) {
                const nor = this.state.activeSquares[i].element.normal.clone();
                const pos = this.state.activeSquares[i].element.pos.clone();

                nor.applyMatrix4(rotateMat2); // Normal vector after rotation
                pos.applyMatrix4(rotateMat2); // Position after rotation

                // Find the square corresponding to after rotation and update its color
                for (let j = 0; j < this.state.activeSquares.length; j++) {
                    const nor2 = this.state.activeSquares[j].element.normal.clone();
                    const pos2 = this.state.activeSquares[j].element.pos.clone();
                    if (equalDirection(nor, nor2) && pos.distanceTo(pos2) < 0.1) {
                        pn.push({
                            nor: nor2,
                            pos: pos2
                        });
                    }
                }
            }

            for (let i = 0; i < this.state.activeSquares.length; i++) {
                this.state.activeSquares[i].element.normal = pn[i].nor;
                this.state.activeSquares[i].element.pos = pn[i].pos;
            }
        }

        this.state.resetState();
    }



    private getNeededRotateAngle() {
        const rightAnglePI = Math.PI * 0.5;
        const exceedAnglePI = Math.abs(this.state.rotateAnglePI) % rightAnglePI;
        let needRotateAnglePI = exceedAnglePI > rightAnglePI * 0.5 ? rightAnglePI - exceedAnglePI : -exceedAnglePI;
        needRotateAnglePI = this.state.rotateAnglePI > 0 ? needRotateAnglePI : -needRotateAnglePI;

        return needRotateAnglePI;
    }
    /**
     * Get a rough cube screen size
     */
    public getCoarseCubeSize(camera: Camera, winSize: {w: number; h: number}) {
        const width = this.order * this.squareSize;
        const p1 = new Vector3(-width / 2, 0, 0);
        const p2 = new Vector3(width / 2, 0, 0);

        p1.project(camera);
        p2.project(camera);

        const {w, h} = winSize;
        const screenP1 = ndcToScreen(p1, w, h);
        const screenP2 = ndcToScreen(p2, w, h);

        return Math.abs(screenP2.x - screenP1.x);
    }

    /**
     * Get standard screen coordinates of Square
     */
    private getSquareScreenPos(square: SquareMesh, camera: Camera, winSize: {w: number; h: number}) {
        if (!this.squares.includes(square)) {
            return null;
        }

        const mat = new Matrix4().multiply(square.matrixWorld).multiply(this.matrix);

        const pos = new Vector3().applyMatrix4(mat);
        pos.project(camera);

        const {w, h} = winSize;
        return ndcToScreen(pos, w, h);
    }

    /**
     * Scramble
     */
    public disorder() {
        if (this.state.inRotation || this.isScrambling) {
            return;
        }

        const state = this.state;
        const parent = this.parent;
        const moves = generateScrambleMoves(this.order, this.order * 4);
        let nextMove = 0;
        this.scrambleState = state;

        const startNextTurn = () => {
            const move = moves[nextMove++];
            if (!move) {
                this.scrambleState = undefined;
                return;
            }

            const axis = new Vector3().setComponent(move.axis, 1);
            const coordinate = getLayerCoordinate(this.order, move.layer, this.squareSize);
            const squares = this.getLayerSquares(axis, coordinate);
            state.setRotating(squares[0], squares, undefined, axis);

            const animate = this.getRotationAnimation(move.direction * Math.PI / 2, 100);
            const tick = (time: number) => {
                if (this.scrambleState !== state) {
                    return;
                }
                if (this.state !== state || this.parent !== parent) {
                    this.scrambleState = undefined;
                    return;
                }

                try {
                    if (animate(time)) {
                        requestAnimationFrame(tick);
                    } else {
                        setFinish(this.finish);
                        startNextTurn();
                    }
                } catch (error) {
                    this.scrambleState = undefined;
                    throw error;
                }
            };
            requestAnimationFrame(tick);
        };

        startNextTurn();
    }

    public restore() {
        this.data.initialFinishData();
        this.data.saveDataToLocal();
        this.createChildrenByData();
        setFinish(this.finish);
    }
};
