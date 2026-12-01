import { COLS, ROWS, type ZoneKey } from "../config";
import { gameBus } from "../bus";
import { RoomScene, type RoomConfig, type Interactable } from "./RoomScene";

const ACCENT: Record<ZoneKey, number> = {
  object: 0xd79a3e,
  catchphrase: 0xf2e6a8,
  sound: 0xff8a4c,
  letter: 0xaecbe0,
};

/**
 * One class drives all four sub-halls (阁楼旧物房 / 对话走廊 / 唱片电台房 / 夜晚邮局):
 * same base tileset, recoloured per zone, with 12 exhibit slots + an archive
 * cabinet for the rest. Registered under keys `zone:object` … `zone:letter`.
 */
export class ZoneScene extends RoomScene {
  private zone: ZoneKey;

  constructor(zone: ZoneKey) {
    super({ key: `zone:${zone}` });
    this.zone = zone;
  }

  protected buildRoom(): RoomConfig {
    const slots: Interactable[] = [];
    const cols = [3, 5, 7, 12, 14, 16];
    let slot = 0;
    for (const row of [3, 6]) {
      for (const col of cols) {
        const s = slot++;
        slots.push({
          col,
          row,
          icon: ACCENT[this.zone],
          onInteract: () => gameBus.emit({ type: "exhibit:open", zone: this.zone, slot: s }),
        });
      }
    }
    // Archive cabinet → browse everything (slot -1 = "all").
    slots.push({
      col: COLS - 2,
      row: ROWS - 2,
      icon: 0xffffff,
      onInteract: () => gameBus.emit({ type: "exhibit:open", zone: this.zone, slot: -1 }),
    });

    return {
      paletteKey: this.zone,
      tod: this.zone === "letter" || this.zone === "sound" ? "night" : this.zone === "catchphrase" ? "day" : undefined,
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1,
      doors: [{ col: 10, row: ROWS - 1, to: "main", spawnCol: 10, spawnRow: 3 }],
      interactables: slots,
    };
  }
}
