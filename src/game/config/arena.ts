import type {
  ArenaBox,
  ArenaPickup,
  ArenaRamp,
  SpawnPoint,
  WaypointNode,
} from "../types";

export const ARENA_HALF_SIZE = 38;

/**
 * Symmetrical competitive TDM arena ("NEXUS-07").
 * Single source of truth shared by Three.js visuals, Rapier static colliders, and Yuka AI navigation/obstacles.
 */
export const ARENA_BOXES: ArenaBox[] = [
  // Perimeter blast walls
  {
    id: "wall-north",
    position: [0, 4, -39],
    size: [80, 8, 2],
    color: "#172033",
    emissive: "#0ea5e9",
    isWall: true,
  },
  {
    id: "wall-south",
    position: [0, 4, 39],
    size: [80, 8, 2],
    color: "#172033",
    emissive: "#f43f5e",
    isWall: true,
  },
  {
    id: "wall-west",
    position: [-39, 4, 0],
    size: [2, 8, 76],
    color: "#172033",
    isWall: true,
  },
  {
    id: "wall-east",
    position: [39, 4, 0],
    size: [2, 8, 76],
    color: "#172033",
    isWall: true,
  },

  // Central elevated bridge deck
  {
    id: "center-deck",
    position: [0, 2.2, 0],
    size: [14, 0.8, 12],
    color: "#222f46",
    emissive: "#38bdf8",
    tag: "deck",
  },
  // Support pillars under center deck
  {
    id: "center-pillar-nw",
    position: [-5.6, 1.1, -4.6],
    size: [1.6, 2.2, 1.6],
    color: "#1b2436",
    isCover: true,
  },
  {
    id: "center-pillar-ne",
    position: [5.6, 1.1, -4.6],
    size: [1.6, 2.2, 1.6],
    color: "#1b2436",
    isCover: true,
  },
  {
    id: "center-pillar-sw",
    position: [-5.6, 1.1, 4.6],
    size: [1.6, 2.2, 1.6],
    color: "#1b2436",
    isCover: true,
  },
  {
    id: "center-pillar-se",
    position: [5.6, 1.1, 4.6],
    size: [1.6, 2.2, 1.6],
    color: "#1b2436",
    isCover: true,
  },
  // Low cover rails on top of center bridge
  {
    id: "deck-rail-n",
    position: [0, 3.1, -5.5],
    size: [6, 1.0, 0.7],
    color: "#2d3b55",
    isCover: true,
  },
  {
    id: "deck-rail-s",
    position: [0, 3.1, 5.5],
    size: [6, 1.0, 0.7],
    color: "#2d3b55",
    isCover: true,
  },

  // Main lane divider monoliths (West & East of center)
  {
    id: "monolith-west",
    position: [-15, 2.5, 0],
    size: [4, 5, 10],
    color: "#1e293b",
    emissive: "#0284c7",
    isCover: true,
  },
  {
    id: "monolith-east",
    position: [15, 2.5, 0],
    size: [4, 5, 10],
    color: "#1e293b",
    emissive: "#e11d48",
    isCover: true,
  },

  // Outer flank corridor baffles
  {
    id: "flank-west-n",
    position: [-27, 2.0, -12],
    size: [7, 4, 2.5],
    color: "#1f293d",
    isCover: true,
  },
  {
    id: "flank-west-s",
    position: [-27, 2.0, 12],
    size: [7, 4, 2.5],
    color: "#1f293d",
    isCover: true,
  },
  {
    id: "flank-east-n",
    position: [27, 2.0, -12],
    size: [7, 4, 2.5],
    color: "#1f293d",
    isCover: true,
  },
  {
    id: "flank-east-s",
    position: [27, 2.0, 12],
    size: [7, 4, 2.5],
    color: "#1f293d",
    isCover: true,
  },

  // Alpha (North, -Z) tactical cover blocks & spawn shield
  {
    id: "alpha-bunker",
    position: [0, 1.75, -24],
    size: [10, 3.5, 2.2],
    color: "#172554",
    emissive: "#38bdf8",
    isCover: true,
  },
  {
    id: "alpha-crate-w",
    position: [-10, 0.9, -18],
    size: [3.2, 1.8, 2.4],
    color: "#26334d",
    isCover: true,
  },
  {
    id: "alpha-crate-e",
    position: [10, 0.9, -18],
    size: [3.2, 1.8, 2.4],
    color: "#26334d",
    isCover: true,
  },
  {
    id: "alpha-cover-c",
    position: [0, 0.85, -13],
    size: [4.2, 1.7, 1.6],
    color: "#26334d",
    isCover: true,
  },

  // Omega (South, +Z) tactical cover blocks & spawn shield
  {
    id: "omega-bunker",
    position: [0, 1.75, 24],
    size: [10, 3.5, 2.2],
    color: "#4c0519",
    emissive: "#fb7185",
    isCover: true,
  },
  {
    id: "omega-crate-w",
    position: [-10, 0.9, 18],
    size: [3.2, 1.8, 2.4],
    color: "#26334d",
    isCover: true,
  },
  {
    id: "omega-crate-e",
    position: [10, 0.9, 18],
    size: [3.2, 1.8, 2.4],
    color: "#26334d",
    isCover: true,
  },
  {
    id: "omega-cover-c",
    position: [0, 0.85, 13],
    size: [4.2, 1.7, 1.6],
    color: "#26334d",
    isCover: true,
  },

  // Mid-flank crate clusters
  {
    id: "mid-crate-w",
    position: [-30, 1.0, 0],
    size: [2.6, 2.0, 4.2],
    color: "#29354d",
    isCover: true,
  },
  {
    id: "mid-crate-e",
    position: [30, 1.0, 0],
    size: [2.6, 2.0, 4.2],
    color: "#29354d",
    isCover: true,
  },
];

export const ARENA_RAMPS: ArenaRamp[] = [
  // West ramp up to center deck (leads from x=-12.5 up to x=-7 at y=2.6)
  {
    id: "ramp-west",
    position: [-9.8, 1.15, 0],
    size: [6.4, 0.5, 4.2],
    rotation: [0, 0, 0.39],
    color: "#27364f",
  },
  // East ramp up to center deck
  {
    id: "ramp-east",
    position: [9.8, 1.15, 0],
    size: [6.4, 0.5, 4.2],
    rotation: [0, 0, -0.39],
    color: "#27364f",
  },
];

export const ARENA_PICKUPS: ArenaPickup[] = [
  { id: "heal-west", type: "health", position: [-21, 0.6, 0], amount: 40 },
  { id: "heal-east", type: "health", position: [21, 0.6, 0], amount: 40 },
  { id: "ammo-deck", type: "ammo", position: [0, 3.1, 0], amount: 1 },
  { id: "ammo-west", type: "ammo", position: [-34, 0.6, 0], amount: 1 },
  { id: "ammo-east", type: "ammo", position: [34, 0.6, 0], amount: 1 },
];

export const SPAWN_POINTS: SpawnPoint[] = [
  // Alpha Team (North, looking South +Z => yaw = Math.PI)
  { team: "alpha", position: [-10, 1.5, -31], yaw: Math.PI },
  { team: "alpha", position: [10, 1.5, -31], yaw: Math.PI },
  { team: "alpha", position: [-22, 1.5, -29], yaw: Math.PI },
  { team: "alpha", position: [22, 1.5, -29], yaw: Math.PI },

  // Omega Team (South, looking North -Z => yaw = 0)
  { team: "omega", position: [-10, 1.5, 31], yaw: 0 },
  { team: "omega", position: [10, 1.5, 31], yaw: 0 },
  { team: "omega", position: [-22, 1.5, 29], yaw: 0 },
  { team: "omega", position: [22, 1.5, 29], yaw: 0 },
];

/**
 * Tactical Navigation Graph for Yuka A* pathfinding across lanes, flanks, and center deck.
 * Carefully routed around ARENA_BOXES.
 */
export const ARENA_WAYPOINTS: WaypointNode[] = [
  // Alpha side (North)
  { id: 0, position: [0, 0.9, -31], neighbors: [1, 2, 3], kind: "alpha-base" },
  { id: 1, position: [-12, 0.9, -29], neighbors: [0, 4, 6], kind: "alpha-base" },
  { id: 2, position: [12, 0.9, -29], neighbors: [0, 5, 7], kind: "alpha-base" },
  { id: 3, position: [-23, 0.9, -24], neighbors: [0, 4, 8], kind: "lane" },
  { id: 4, position: [-8, 0.9, -22], neighbors: [1, 3, 9, 10], kind: "cover" },
  { id: 5, position: [8, 0.9, -22], neighbors: [2, 9, 11, 12], kind: "cover" },
  { id: 6, position: [-21, 0.9, -17], neighbors: [1, 8, 13], kind: "lane" },
  { id: 7, position: [21, 0.9, -17], neighbors: [2, 12, 14], kind: "lane" },

  // Mid-North approach
  { id: 8, position: [-33, 0.9, -15], neighbors: [3, 6, 15], kind: "lane" },
  { id: 9, position: [0, 0.9, -17], neighbors: [4, 5, 10, 11], kind: "cover" },
  { id: 10, position: [-9, 0.9, -10], neighbors: [4, 9, 13, 16, 18], kind: "lane" },
  { id: 11, position: [9, 0.9, -10], neighbors: [5, 9, 14, 17, 19], kind: "lane" },
  { id: 12, position: [33, 0.9, -15], neighbors: [5, 7, 20], kind: "lane" },

  // Mid-flanks & Heal pads
  { id: 13, position: [-21, 0.9, 0], neighbors: [6, 10, 16, 22, 25], kind: "pickup" },
  { id: 14, position: [21, 0.9, 0], neighbors: [7, 11, 17, 24, 26], kind: "pickup" },
  { id: 15, position: [-34, 0.9, 0], neighbors: [8, 21, 27], kind: "pickup" },

  // Center deck ramps + underpass + top deck
  { id: 16, position: [-12.5, 0.9, 0], neighbors: [10, 13, 18, 22], kind: "lane" },
  { id: 17, position: [12.5, 0.9, 0], neighbors: [11, 14, 19, 24], kind: "lane" },
  { id: 18, position: [-3.5, 3.2, 0], neighbors: [10, 16, 23], kind: "vantage" },
  { id: 19, position: [3.5, 3.2, 0], neighbors: [11, 17, 23], kind: "vantage" },
  { id: 20, position: [34, 0.9, 0], neighbors: [12, 26, 28], kind: "pickup" },

  // Center under-bridge & top center
  { id: 21, position: [-23, 0.9, -6], neighbors: [13, 15, 25], kind: "cover" },
  { id: 22, position: [-9, 0.9, 10], neighbors: [13, 16, 25, 29, 30], kind: "lane" },
  { id: 23, position: [0, 3.2, 0], neighbors: [18, 19], kind: "vantage" },
  { id: 24, position: [9, 0.9, 10], neighbors: [14, 17, 26, 29, 31], kind: "lane" },

  // Mid-South approach
  { id: 25, position: [-21, 0.9, 17], neighbors: [13, 21, 22, 27, 32], kind: "lane" },
  { id: 26, position: [21, 0.9, 17], neighbors: [14, 20, 24, 28, 33], kind: "lane" },
  { id: 27, position: [-33, 0.9, 15], neighbors: [15, 25, 34], kind: "lane" },
  { id: 28, position: [33, 0.9, 15], neighbors: [20, 26, 35], kind: "lane" },

  // Omega side (South)
  { id: 29, position: [0, 0.9, 17], neighbors: [22, 24, 30, 31], kind: "cover" },
  { id: 30, position: [-8, 0.9, 22], neighbors: [22, 29, 32, 36], kind: "cover" },
  { id: 31, position: [8, 0.9, 22], neighbors: [24, 29, 33, 36], kind: "cover" },
  { id: 32, position: [-12, 0.9, 29], neighbors: [25, 30, 36], kind: "omega-base" },
  { id: 33, position: [12, 0.9, 29], neighbors: [26, 31, 36], kind: "omega-base" },
  { id: 34, position: [-23, 0.9, 24], neighbors: [27, 32, 36], kind: "lane" },
  { id: 35, position: [23, 0.9, 24], neighbors: [28, 33, 36], kind: "lane" },
  { id: 36, position: [0, 0.9, 31], neighbors: [30, 31, 32, 33, 34, 35], kind: "omega-base" },
];
