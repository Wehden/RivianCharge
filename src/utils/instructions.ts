// Turns an OSRM route step into a spoken/displayed instruction. OSRM only
// returns structured maneuver data (type + modifier), not sentences, so the
// wording lives here.

const MODIFIER_TEXT: Record<string, string> = {
  left: "left",
  right: "right",
  "slight left": "slightly left",
  "slight right": "slightly right",
  "sharp left": "sharp left",
  "sharp right": "sharp right",
  straight: "straight",
  uturn: "around",
};

export function buildInstruction(step: any): string {
  const type: string = step.maneuver?.type ?? "continue";
  const modifier: string | undefined = step.maneuver?.modifier;
  const name: string = step.name || "";
  const onto = name ? ` onto ${name}` : "";
  const dir = modifier ? MODIFIER_TEXT[modifier] ?? modifier : "";

  if (step.mode === "ferry") return name ? `Take the ${name} ferry` : "Take the ferry";
  if (modifier === "uturn") return "Make a U-turn";

  switch (type) {
    case "depart":
      return name ? `Head out on ${name}` : "Start driving";
    case "arrive":
      return dir === "left" || dir === "right"
        ? `You have arrived, destination on the ${dir}`
        : "You have arrived at your destination";
    case "turn":
      return `Turn ${dir}${onto}`;
    case "end of road":
      return `At the end of the road, turn ${dir}${onto}`;
    case "fork":
      return `Keep ${dir} at the fork${onto}`;
    case "merge":
      return `Merge ${dir}${onto}`.replace("Merge  ", "Merge ");
    case "on ramp":
      return `Take the ramp ${dir}${onto}`.replace("ramp  ", "ramp ");
    case "off ramp":
      return `Take the exit ${dir}${onto}`.replace("exit  ", "exit ");
    case "roundabout":
    case "rotary":
    case "roundabout turn":
      return step.maneuver?.exit
        ? `At the roundabout, take exit ${step.maneuver.exit}${onto}`
        : `Enter the roundabout${onto}`;
    case "exit roundabout":
    case "exit rotary":
      return `Exit the roundabout${onto}`;
    default:
      // "new name", "continue", "notification", etc.
      return dir && dir !== "straight" ? `Continue ${dir}${onto}` : `Continue${name ? ` on ${name}` : ""}`;
  }
}

/** Rotation in degrees for an "up" arrow icon to show the maneuver. */
export function maneuverRotation(modifier?: string): number {
  switch (modifier) {
    case "slight right":
      return 45;
    case "right":
      return 90;
    case "sharp right":
      return 135;
    case "uturn":
      return 180;
    case "sharp left":
      return -135;
    case "left":
      return -90;
    case "slight left":
      return -45;
    default:
      return 0;
  }
}
