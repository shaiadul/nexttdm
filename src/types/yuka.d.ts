declare module "yuka" {
  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
    copy(v: Vector3): this;
    clone(): Vector3;
    add(v: Vector3): this;
    sub(v: Vector3): this;
    subVectors(a: Vector3, b: Vector3): this;
    multiplyScalar(s: number): this;
    normalize(): this;
    length(): number;
    squaredLength(): number;
    distanceTo(v: Vector3): number;
    squaredDistanceTo(v: Vector3): number;
    dot(v: Vector3): number;
    crossVectors(a: Vector3, b: Vector3): this;
    applyQuaternion(q: Quaternion): this;
  }

  export class Quaternion {
    x: number;
    y: number;
    z: number;
    w: number;
    constructor(x?: number, y?: number, z?: number, w?: number);
    set(x: number, y: number, z: number, w: number): this;
    copy(q: Quaternion): this;
    clone(): Quaternion;
    lookAt(forward: Vector3, up: Vector3): this;
    toEuler(euler: { x: number; y: number; z: number }): { x: number; y: number; z: number };
    fromEuler(x: number, y: number, z: number): this;
    rotateTo(target: Quaternion, step: number): boolean;
  }

  export class Matrix4 {
    elements: number[];
    constructor();
  }

  export class BoundingSphere {
    center: Vector3;
    radius: number;
    constructor(center?: Vector3, radius?: number);
    set(center: Vector3, radius: number): this;
  }

  export class Time {
    constructor();
    update(): this;
    getDelta(): number;
    getElapsed(): number;
    reset(): this;
  }

  export class GameEntity {
    uuid: string;
    name: string;
    active: boolean;
    position: Vector3;
    rotation: Quaternion;
    scale: Vector3;
    forward: Vector3;
    up: Vector3;
    boundingRadius: number;
    maxTurnRate: number;
    updateNeighborhood: boolean;
    neighborhoodRadius: number;
    neighbors: GameEntity[];
    manager: EntityManager | null;
    constructor();
    start(): this;
    update(delta: number): this;
    getDirection(result: Vector3): Vector3;
    lookAt(target: Vector3): this;
    rotateTo(target: Vector3, delta: number, tolerance?: number): boolean;
  }

  export class MovingEntity extends GameEntity {
    velocity: Vector3;
    maxSpeed: number;
    maxForce: number;
    updateOrientation: boolean;
    constructor();
  }

  export class SteeringBehavior {
    active: boolean;
    weight: number;
    constructor();
    calculate(vehicle: Vehicle, force: Vector3, delta: number): Vector3;
  }

  export class SteeringManager {
    behaviors: SteeringBehavior[];
    constructor(vehicle: Vehicle);
    add(behavior: SteeringBehavior): this;
    remove(behavior: SteeringBehavior): this;
    clear(): this;
    calculate(delta: number, result: Vector3): Vector3;
  }

  export class Vehicle extends MovingEntity {
    mass: number;
    steering: SteeringManager;
    smoother: unknown;
    constructor();
  }

  export class Path {
    loop: boolean;
    constructor();
    add(waypoint: Vector3): this;
    clear(): this;
    current(): Vector3;
    finished(): boolean;
    advance(): void;
  }

  export class FollowPathBehavior extends SteeringBehavior {
    path: Path;
    nextWaypointDistance: number;
    arriveDeceleration: number;
    constructor(path?: Path, nextWaypointDistance?: number);
  }

  export class ObstacleAvoidanceBehavior extends SteeringBehavior {
    obstacles: GameEntity[];
    dBoxMinLength: number;
    brakingWeight: number;
    constructor(obstacles?: GameEntity[]);
  }

  export class SeparationBehavior extends SteeringBehavior {
    constructor();
  }

  export class SeekBehavior extends SteeringBehavior {
    target: Vector3;
    constructor(target?: Vector3);
  }

  export class WanderBehavior extends SteeringBehavior {
    radius: number;
    distance: number;
    jitter: number;
    constructor(radius?: number, distance?: number, jitter?: number);
  }

  export class State<T extends GameEntity = GameEntity> {
    enter(owner: T): void;
    execute(owner: T): void;
    exit(owner: T): void;
  }

  export class StateMachine<T extends GameEntity = GameEntity> {
    owner: T;
    currentState: State<T> | null;
    previousState: State<T> | null;
    globalState: State<T> | null;
    states: Map<string, State<T>>;
    constructor(owner: T);
    add(id: string, state: State<T>): this;
    remove(id: string): this;
    get(id: string): State<T> | undefined;
    in(id: string): boolean;
    update(): this;
    changeTo(id: string): this;
    revert(): this;
  }

  export class Node {
    index: number;
    constructor(index?: number);
  }

  export class NavNode extends Node {
    position: Vector3;
    constructor(index?: number, position?: Vector3);
  }

  export class Edge {
    from: number;
    to: number;
    cost: number;
    constructor(from?: number, to?: number, cost?: number);
  }

  export class NavEdge extends Edge {
    constructor(from?: number, to?: number, cost?: number);
  }

  export class Graph {
    digraph: boolean;
    constructor();
    addNode(node: Node): this;
    addEdge(edge: Edge): this;
    getNode(index: number): Node | null;
    getNodeCount(): number;
    getEdgesOfNode(index: number, result?: Edge[]): Edge[];
  }

  export class AStar {
    graph: Graph;
    source: number;
    target: number;
    found: boolean;
    constructor(graph: Graph, source: number, target: number);
    search(): this;
    getPath(): number[];
  }

  export class Vision {
    owner: GameEntity;
    fieldOfView: number;
    range: number;
    obstacles: GameEntity[];
    constructor(owner: GameEntity);
    visible(point: Vector3): boolean;
  }

  export class EntityManager {
    entities: GameEntity[];
    constructor();
    add(entity: GameEntity): this;
    remove(entity: GameEntity): this;
    clear(): this;
    update(delta: number): this;
  }
}
