import { Car } from "@/components/car";
import type { RacePlayer } from "@/hooks/use-race";

/* The speedway artwork is 2172 x 724. All positions below are in that image's pixels,
   then turned into percentages so the whole scene scales with the window. */
const W = 2172;
const H = 724;
const CAR_LEN = 170; // length of a car on the artwork
const ROW_Y = [247, 418, 247, 418]; // P1 P2 (left side), P3 P4 (right side)
const START_X = 318; // car centre at the start, left side
const END_X = 848; // car centre at the finish, left side (nose touches the chequered strip)

function place(slot: number, pct: number) {
  const right = slot >= 2;
  const x = START_X + (END_X - START_X) * pct;
  return { x: right ? W - x : x, y: ROW_Y[slot] ?? ROW_Y[0], right };
}

/**
 * Samyak Speedway: P1/P2 start on the left, P3/P4 on the right, everyone races
 * to the chequered gate in the middle. A car's position is just its progress.
 */
export function RaceTrack({ players, youId, racing }: { players: RacePlayer[]; youId: string; racing: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative w-full overflow-hidden rounded-xl border border-hairline bg-[#2a2a2f] bg-cover"
        style={{ aspectRatio: `${W} / ${H}`, backgroundImage: "url(/race/track.jpg)" }}
      >
        {players.map((p) => {
          const { x, y, right } = place(p.slot, p.pct);
          const moving = racing && p.place === 0 && p.pct > 0;
          return (
            <div
              key={p.id}
              className="absolute transition-[left] duration-150 ease-linear"
              style={{
                left: `${(x / W) * 100}%`,
                top: `${(y / H) * 100}%`,
                width: `${(CAR_LEN / W) * 100}%`,
                transform: "translate(-50%, -50%)",
              }}
            >
              <span
                className={`absolute bottom-full left-1/2 mb-0.5 hidden -translate-x-1/2 rounded-md px-1.5 py-0.5 text-[11px] leading-none font-semibold whitespace-nowrap sm:block ${
                  p.id === youId ? "bg-accent text-accent-ink" : "bg-black/60 text-white backdrop-blur-sm"
                }`}
              >
                {p.name}
                {p.place > 0 && <span className="pl-1 font-mono">#{p.place}</span>}
              </span>
              <Car color={p.color} flip={right} moving={moving} className="block w-full" />
            </div>
          );
        })}
      </div>

      {/* legend: always readable, even when the track is small */}
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-text-2">
        {[...players]
          .sort((a, b) => a.slot - b.slot)
          .map((p) => (
            <span key={p.id} className="flex items-center gap-2">
              <Car color={p.color} className="w-8" />
              <span className={`font-semibold ${p.id === youId ? "text-accent" : "text-text-1"}`}>{p.name}</span>
              <span className="font-mono text-text-3 tabular-nums">{p.place > 0 ? `#${p.place}` : `${p.wpm} wpm`}</span>
            </span>
          ))}
      </div>
    </div>
  );
}
