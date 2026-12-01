import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { gameBus, type GameEvent } from "../game/bus";

// Scene key a door leads to → its localized name.
const DOOR_LABEL: Record<string, string> = {
  "zone:object": "halls.object",
  "zone:catchphrase": "halls.catchphrase",
  "zone:sound": "halls.sound",
  "zone:letter": "halls.letter",
  main: "halls.main",
  entrance: "entrance.title",
};

/** A small "this door leads to …" hint shown when the player is near a door.
 *  Localized (follows the EN / 中文 toggle). */
interface Hint {
  to: string;
  x: number;
  y: number;
}

export function DoorHint() {
  const { t } = useTranslation();
  const [hint, setHint] = useState<Hint | null>(null);

  useEffect(() => {
    return gameBus.on((e: GameEvent) => {
      if (e.type !== "door:hint") return;
      setHint(e.to ? { to: e.to, x: e.x ?? 0, y: e.y ?? 0 } : null);
    });
  }, []);

  if (!hint) return null;
  const key = DOOR_LABEL[hint.to];
  if (!key) return null;
  return (
    <div className="door-hint" style={{ left: hint.x, top: hint.y }}>
      🚪 {t(key)}
    </div>
  );
}
