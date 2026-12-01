import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { BASE_W, BASE_H, ZONE_KEYS } from "./config";
import { BootScene } from "./scenes/BootScene";
import { EntranceScene } from "./scenes/EntranceScene";
import { MainHallScene } from "./scenes/MainHallScene";
import { ZoneScene } from "./scenes/ZoneScene";
import { AtticScene } from "./scenes/AtticScene";

/** Mounts the Phaser game once and tears it down on unmount. */
export function PhaserGame() {
  const parent = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!parent.current || gameRef.current) return;

    gameRef.current = new Phaser.Game({
      type: Phaser.AUTO,
      parent: parent.current,
      width: BASE_W,
      height: BASE_H,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: "#15110d",
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      physics: { default: "arcade", arcade: { debug: false } },
      scene: [
        BootScene,
        EntranceScene,
        MainHallScene,
        new AtticScene(), // zone:object
        ...ZONE_KEYS.filter((z) => z !== "object").map((z) => new ZoneScene(z)),
      ],
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return <div ref={parent} className="phaser-parent" />;
}
