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
export function DoorHint() {
  const { t } = useTranslation();
  const [to, setTo] = useState<string | null>(null);

  useEffect(() => {
    return gameBus.on((e: GameEvent) => {
      if (e.type === "door:hint") setTo(e.to);
    });
  }, []);

  if (!to) return null;
  const key = DOOR_LABEL[to];
  if (!key) return null;
  return <div className="door-hint">🚪 {t(key)}</div>;
}
