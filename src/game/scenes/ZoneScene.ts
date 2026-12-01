import { COLS, ROWS, type ZoneKey } from "../config";
import type { RoomConfig } from "./RoomScene";
import { ExhibitRoomScene } from "./ExhibitRoomScene";

const ACCENT: Record<ZoneKey, number> = {
  object: 0xd79a3e,
  catchphrase: 0xf2e6a8,
  sound: 0xff8a4c,
  letter: 0xaecbe0,
};
const EMPTY_SLOT = 0x4a3c28; // a dim, unlit display case

/**
 * The still-placeholder sub-halls (对话走廊 / 唱片电台房 / 夜晚邮局): the same
 * recoloured tileset with 12 slot markers that light up when filled. (阁楼 has
 * its own AtticScene.)
 */
export class ZoneScene extends ExhibitRoomScene {
  protected buildRoom(): RoomConfig {
    return {
      paletteKey: this.zone,
      tod: this.zone === "letter" || this.zone === "sound" ? "night" : this.zone === "catchphrase" ? "day" : undefined,
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1,
      doors: [this.backDoor()],
      interactables: this.slotInteractables(EMPTY_SLOT),
    };
  }

  protected onSlotFilled(index: number, filled: boolean): void {
    const p = this.slotPos[index];
    this.rectAt(p.col, p.row)?.setFillStyle(filled ? ACCENT[this.zone] : EMPTY_SLOT);
  }
}
