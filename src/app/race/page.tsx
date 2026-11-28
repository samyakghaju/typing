"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Footer, MacWindow, MenuBar } from "@/components/chrome";
import { RaceView } from "@/components/race-view";
import { useKeySound } from "@/hooks/use-key-sound";
import { usePrefs } from "@/hooks/use-prefs";
import { useRace } from "@/hooks/use-race";

function RaceApp() {
  const [prefs, setPrefs] = usePrefs();
  const playKey = useKeySound(prefs.sound);
  const race = useRace();
  const params = useSearchParams();
  const prefill = (params.get("room") ?? "").toUpperCase().slice(0, 5);
  const [dimmed, setDimmed] = useState(false);

  // dim the chrome while a race is on, like the typing page does
  const racing = race.room?.phase === "racing";
  useEffect(() => {
    if (!racing) return setDimmed(false);
    setDimmed(true);
    const onMove = () => setDimmed(false);
    window.addEventListener("mousemove", onMove, { once: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [racing]);

  return (
    <>
      <MenuBar
        active="race"
        sound={prefs.sound}
        night={prefs.night}
        onSound={() => setPrefs({ sound: !prefs.sound })}
        onNight={() => setPrefs({ night: !prefs.night })}
        onHome={() => (window.location.href = "/")}
        dimmed={dimmed}
      />
      <div id="app" className="content-grid min-h-screen grid-rows-[1fr_auto] gap-y-8 pt-20 pb-8">
        <main className="flex flex-col justify-center">
          <MacWindow title={race.room ? `Race · ${race.room.players.length}/4` : "Race"} onClose={race.room ? race.leave : undefined}>
            <RaceView race={race} prefillCode={prefill} playKey={playKey} />
          </MacWindow>
        </main>
        <Footer dimmed={dimmed} race />
      </div>
    </>
  );
}

export default function RacePage() {
  return (
    <Suspense>
      <RaceApp />
    </Suspense>
  );
}
