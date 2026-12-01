import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { gameBus, type GameEvent } from "../game/bus";

// Scene key → i18n label. (Text lives in the React layer, never on the canvas.)
const LABEL: Record<string, string> = {
  entrance: "entrance.title",
  main: "halls.main",
  "zone:object": "halls.object",
  "zone:catchphrase": "halls.catchphrase",
  "zone:sound": "halls.sound",
  "zone:letter": "halls.letter",
};

/** A small "you are here" caption that updates on room change and fades out. */
export function RoomCaption() {
  const { t } = useTranslation();
  const [scene, setScene] = useState<string>("entrance");
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let timer: number;
    const off = gameBus.on((e: GameEvent) => {
      if (e.type !== "scene:entered") return;
      setScene(e.scene);
      setVisible(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setVisible(false), 2600);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  const key = LABEL[scene];
  if (!key) return null;
  return <div className={`room-caption${visible ? "" : " faded"}`}>{t(key)}</div>;
}
