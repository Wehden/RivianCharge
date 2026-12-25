import { NavLane } from "../types";

// OSRM lane indications -> clockwise rotation (degrees) of an "up" arrow.
const INDICATION_ROTATION: Record<string, number> = {
  straight: 0,
  "slight right": 45,
  right: 90,
  "sharp right": 135,
  uturn: 180,
  "sharp left": -135,
  left: -90,
  "slight left": -45,
};

/**
 * Converts OSRM's `intersection.lanes` (the intersection where a step's
 * maneuver happens) into NavLanes. Returns undefined when there is no usable
 * lane data or no lane is marked valid, so the UI can simply hide itself.
 */
export function parseLanes(rawLanes: unknown): NavLane[] | undefined {
  if (!Array.isArray(rawLanes) || rawLanes.length < 2) return undefined;
  const lanes: NavLane[] = rawLanes.map((lane: any) => {
    const indications: string[] = Array.isArray(lane?.indications) ? lane.indications : [];
    return {
      indications,
      valid: !!lane?.valid,
      validIndication:
        typeof lane?.valid_indication === "string" ? lane.valid_indication : undefined,
    };
  });
  if (!lanes.some((l) => l.valid)) return undefined;
  // Every lane being valid (or every lane carrying no arrow) tells the driver nothing.
  if (lanes.every((l) => l.valid) && lanes.every((l) => l.indications.length <= 1)) {
    return undefined;
  }
  return lanes;
}

/** The arrow to draw for a lane: the one you'd take if valid, else the first. */
export function laneArrows(lane: NavLane): { rotation: number; active: boolean }[] {
  const drawable = lane.indications.filter((i) => i in INDICATION_ROTATION);
  if (drawable.length === 0) return [];
  return drawable.map((i) => ({
    rotation: INDICATION_ROTATION[i],
    active: lane.valid && (lane.validIndication ? i === lane.validIndication : true),
  }));
}

/** Short spoken hint, e.g. "Use the left 2 lanes". Undefined if not helpful. */
export function laneSpeech(lanes: NavLane[]): string | undefined {
  const valid = lanes.map((l, i) => (l.valid ? i : -1)).filter((i) => i >= 0);
  if (valid.length === 0 || valid.length === lanes.length) return undefined;
  const n = valid.length;
  const contiguous = valid[n - 1] - valid[0] === n - 1;
  if (!contiguous) return undefined;
  const lastIdx = lanes.length - 1;
  const where =
    valid[0] === 0 ? "left" : valid[n - 1] === lastIdx ? "right" : "middle";
  if (lanes.length === 2 || (n === 1 && where === "middle")) {
    return n === 1 ? `Use the ${where === "middle" ? "middle" : where} lane` : undefined;
  }
  if (n === 1) {
    return `Use the ${where} lane`;
  }
  if (where === "middle") return `Use the middle ${n} lanes`;
  return `Use the ${where} ${n} lanes`;
}
