// 借用库的精确类型垫片：howler 与 yuka 不自带声明，这里只声明项目实际调用的最小 API。
declare module 'howler' {
  export interface HowlOptions {
    src: string[];
    loop?: boolean;
    volume?: number;
    preload?: boolean;
    pool?: number;
    html5?: boolean;
  }
  export class Howl {
    constructor(options: HowlOptions);
    play(id?: number): number;
    playing(id?: number): boolean;
    volume(volume?: number, id?: number): number | this;
    rate(rate?: number, id?: number): number | this;
    stereo(pan?: number, id?: number): number | this;
    stop(id?: number): this;
    unload(): void;
  }
  export const Howler: {
    autoUnlock: boolean;
    ctx?: AudioContext;
    mute(muted: boolean): void;
    volume(volume?: number): number;
  };
}

declare module 'yuka' {
  export class Vector3 {
    constructor(x?: number, y?: number, z?: number);
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): this;
    clone(): Vector3;
    distanceTo(other: Vector3): number;
  }
  export class Node {
    constructor(index?: number);
    index: number;
  }
  export class Edge {
    constructor(from: number, to: number, cost?: number);
  }
  export class Graph {
    addNode(node: Node): this;
    addEdge(edge: Edge): this;
    getNode(index: number): Node;
    hasEdge(from: number, to: number): boolean;
  }
  export class Dijkstra {
    constructor(graph: Graph, source: number, target: number);
    found: boolean;
    search(): this;
    getPath(): number[];
  }
  export class Path {
    add(point: Vector3): this;
  }
  export class SteeringManager {
    clear(): this;
    add(behavior: unknown): this;
  }
  export class Vehicle {
    position: Vector3;
    maxSpeed: number;
    maxForce: number;
    steering: SteeringManager;
    update(delta: number): this;
  }
  export class EntityManager {
    add(entity: Vehicle): this;
    update(delta: number): this;
  }
  export class FollowPathBehavior {
    constructor(path: Path, radius?: number);
  }
}
