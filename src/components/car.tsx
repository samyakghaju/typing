export type CarColor = "orange" | "blue" | "purple" | "silver";

/** Top-down race car. The artwork faces right; `flip` turns it to face left. */
export function Car({
  color,
  flip = false,
  moving = false,
  className = "",
}: {
  color: CarColor;
  flip?: boolean;
  moving?: boolean;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/race/car-${color}.png`}
      alt=""
      draggable={false}
      className={`${className} ${moving ? "car-moving" : ""} select-none`}
      style={{ transform: flip ? "scaleX(-1)" : undefined, filter: "drop-shadow(0 4px 5px rgba(0,0,0,0.55))" }}
    />
  );
}
