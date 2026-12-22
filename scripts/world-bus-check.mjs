// Drives the Brisbane Metro round its real route (WORLD2.md §14) and checks that:
//   - no part of the 18 m bus comes within MIN_STEEL of the Story Bridge's trusses;
//   - past the junction it keeps inside the kerbs, bends included;
//   - it stands along the kerb at every stop, with its front door at the shelter;
//   - it never stops for someone standing on a footpath or at Steven's starting place, but does for someone in its lane.
//
//   node --experimental-strip-types scripts/world-bus-check.mjs
//
// Reads src/app/world/busRoute.ts, roads.ts and land.ts directly, so it needs no browser. Exits 1 on a failure.
import { registerHooks } from "node:module";
registerHooks({ resolve: (name, context, next) => next(/^\.\/\w+$/.test(name) ? `${name}.ts` : name, context) });
const read = (file) => import(new URL(`../src/app/world/${file}`, import.meta.url).href);
const { ROUTE_A, ROUTE_B, CARS, BUS_HALF, NOSE, FRONT_DOOR, articulate, roomBefore } = await read("busRoute.ts");
const { BRIDGE, STOPS, LOOP_ROAD, LANE, ARRIVALS } = await read("land.ts");
const { JUNCTION, LOOP_START, junctionKerb, loopKerb, islandKerb } = await read("roads.ts");

const MIN_STEEL = 0.3; // metres, at a truss's very end, where it is only a bar at the road's edge
const MIN_STEEL_UP = 0.35; // where it stands above the bus's floor
const MIN_KERB = 0.1;
const MAX_ANGLE = 3; // degrees off the kerb at a stop

/** The body's outline: points down both sides and across both ends of each car. */
function body(u) {
    const cars = articulate(ROUTE_A, u).slice(0, CARS.length);
    return cars.flatMap((c, i) =>
        [-1, 1].flatMap((side) =>
            Array.from({ length: 17 }, (_, k) => {
                const l = -CARS[i] / 2 + (CARS[i] * k) / 16;
                return [c.x + c.hx * l - c.hz * BUS_HALF * side, c.z + c.hz * l + c.hx * BUS_HALF * side];
            }),
        ),
    );
}

/** Distance from a point to a polyline. */
function toLine([x, z], line) {
    let best = Infinity;
    for (let i = 0; i + 1 < line.length; i++) {
        const [[ax, az], [bx, bz]] = [line[i], line[i + 1]];
        const [dx, dz] = [bx - ax, bz - az];
        const k = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1);
        best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
    }
    return best;
}
function inside([x, z], polygon) {
    let odd = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const [[ax, az], [bx, bz]] = [polygon[i], polygon[j]];
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
    }
    return odd;
}

const [west, east, loop, island] = [junctionKerb(-1), junctionKerb(1), loopKerb(), islandKerb()];
const junction = [[JUNCTION.minX - 90, 40], [JUNCTION.maxX + 90, 40], [JUNCTION.maxX + 90, east[0][1]], ...east, ...[...west].reverse(), [JUNCTION.minX - 90, west[0][1]]];
const worst = {};
const note = (what, value, at, limit) => (worst[what]?.gap <= value ? 0 : (worst[what] = { gap: +value.toFixed(2), limit, x: +at[0].toFixed(1), z: +at[1].toFixed(1) }));
for (let u = 0; u < ROUTE_A.length; u += 0.1)
    for (const p of body(u)) {
        const [x, z] = p;
        if (z >= BRIDGE.z0 && z <= BRIDGE.z1) {
            const low = z < BRIDGE.z0 + 0.5 || z > BRIDGE.z1 - 0.5;
            note(low ? "truss ends" : "trusses", BRIDGE.half - 0.15 - Math.abs(x - BRIDGE.x), p, low ? MIN_STEEL : MIN_STEEL_UP);
        } else if (z > 50 && z < BRIDGE.z0 && Math.abs(x - BRIDGE.x) < 12) note("junction kerbs", toLine(p, x < BRIDGE.x ? west : east) * (inside(p, junction) ? 1 : -1), p, MIN_KERB);
        else if (z > LOOP_START) {
            note("loop's outer kerb", toLine(p, loop) * (inside(p, loop) ? 1 : -1), p, MIN_KERB);
            note("loop's island", toLine(p, [...island, island[0]]) * (inside(p, island) ? -1 : 1), p, MIN_KERB);
        }
    }
console.log(`Bus A's lap: ${ROUTE_A.length.toFixed(0)} m. Closest, in metres:`);
console.table(worst);

const stops = {};
for (const [name, s] of Object.entries(STOPS)) {
    let best = { d: Infinity };
    for (let u = 0; u < ROUTE_A.length; u += 0.05) {
        const door = ROUTE_A.place(u + NOSE - FRONT_DOOR);
        const d = Math.hypot(door.x - s.x, door.z - s.z);
        if (d < best.d) best = { d, u };
    }
    const car = articulate(ROUTE_A, best.u)[CARS.length - 1];
    const off = (Math.min(Math.abs(Math.atan2(car.hx, car.hz)), Math.abs(Math.atan2(car.hz, car.hx)), Math.PI - Math.abs(Math.atan2(car.hx, car.hz))) * 180) / Math.PI;
    stops[name] = { "door to shelter, m": +best.d.toFixed(1), "off the kerb, °": +off.toFixed(1), at: +best.u.toFixed(0) };
}
console.table(stops);
const [a, b] = [stops.airport.at, stops.southBank.at];
console.log(`Between the two stops: ${b - a} m of road (loop ${LOOP_ROAD.maxX - LOOP_ROAD.minX} × ${LOOP_ROAD.maxZ - LOOP_ROAD.minZ} m)`);

// Standing about: along the kerbs, on the bridge's paths, by the shelters, and where Steven starts.
const REACH = 1.55; // scene/ride.ts BUS_REACH
const kerbside = [...junctionKerb(-1, 0.05), ...junctionKerb(1, 0.05), ...loopKerb(0.05), ...islandKerb(-0.05), [ARRIVALS.brisbane.x, ARRIVALS.brisbane.z], [STOPS.airport.x, LOOP_ROAD.minZ - 0.05], [LOOP_ROAD.minX - 0.05, STOPS.southBank.z]];
for (let z = BRIDGE.z0; z < BRIDGE.z1; z += 2) for (const side of [-1, 1]) kerbside.push([BRIDGE.x + side * (BRIDGE.half + 0.4), z]);
const waits = (route, [x, z]) => {
    for (let u = 0; u < route.length; u += 0.25) if (roomBefore(route, u, x, z, REACH) < Infinity) return true;
    return false;
};
const stuck = kerbside.filter((p) => waits(ROUTE_A, p) || waits(ROUTE_B, p));
console.log(`Of ${kerbside.length} places to stand beside the road, a bus stops for someone at ${stuck.length}${stuck.length ? ": " + stuck.map((p) => p.map((n) => n.toFixed(1)).join(",")).join("  ") : ""}`);
const seen = waits(ROUTE_A, [BRIDGE.x + LANE, 75]) && waits(ROUTE_A, [LOOP_ROAD.maxX - 1.6, 100]);
console.log(`It stops for someone standing in its lane: ${seen}`);

const failed = !seen || stuck.length > 0 || Object.values(worst).some((w) => w.gap < w.limit) || Object.values(stops).some((s) => s["off the kerb, °"] > MAX_ANGLE);
console.log(failed ? "FAILED" : "OK");
process.exit(failed ? 1 : 0);
