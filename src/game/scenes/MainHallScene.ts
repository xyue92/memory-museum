import { COLS, ROWS } from "../config";
import { gameBus } from "../bus";
import { RoomScene, type RoomConfig } from "./RoomScene";

/**
 * 主展厅 · 暖光客厅 — the hub. Four doors lead to the sub-halls; the fireplace,
 * TV, gramophone, guestbook card and sofa are interactables that emit intents
 * for the React layer. (Concept art dressing arrives in a later milestone.)
 */
export class MainHallScene extends RoomScene {
  constructor() {
    super({ key: "main" });
  }

  protected buildRoom(): RoomConfig {
    return {
      paletteKey: "main",
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1,
      doors: [
        // Left & right archways, plus two doors on the back wall (docs §4).
        { col: 0, row: 5, to: "zone:object", spawnCol: COLS - 2, spawnRow: 5 },
        { col: COLS - 1, row: 5, to: "zone:catchphrase", spawnCol: 1, spawnRow: 5 },
        { col: 6, row: 0, to: "zone:sound", spawnCol: 6, spawnRow: ROWS - 2 },
        { col: 13, row: 0, to: "zone:letter", spawnCol: 13, spawnRow: ROWS - 2 },
        // Back to the entrance.
        { col: 10, row: ROWS - 1, to: "entrance", spawnCol: 10, spawnRow: 1 },
      ],
      interactables: [
        { col: 10, row: 2, icon: 0xff8a4c, onInteract: () => gameBus.emit({ type: "fireplace:open" }) }, // 壁炉 / flowers + closing
        { col: 3, row: 3, icon: 0x9fd0ff, onInteract: () => {} }, // 老电视 (featured carousel)
        { col: 16, row: 3, icon: 0xd9a441, onInteract: () => {} }, // 留声机 (random sound)
        { col: 10, row: 7, icon: 0xf2e6a8, onInteract: () => gameBus.emit({ type: "guestbook:open" }) }, // 留言簿
        { col: 8, row: 8, icon: 0x8a6a4a, onInteract: () => gameBus.emit({ type: "daydream", on: true }) }, // 沙发 / 发呆模式
      ],
    };
  }
}
