import { COLS, ROWS, type ZoneKey } from "../config";
import { gameBus, type GameEvent } from "../bus";
import { RoomScene, type RoomConfig, type Interactable } from "./RoomScene";

const ACCENT: Record<ZoneKey, number> = {
  object: 0xd79a3e,
  catchphrase: 0xf2e6a8,
  sound: 0xff8a4c,
  letter: 0xaecbe0,
};
const EMPTY_SLOT = 0x4a3c28; // a dim, unlit display case

const SLOT_COLS = [3, 5, 7, 12, 14, 16];
const SLOT_ROWS = [3, 6];

/**
 * One class drives all four sub-halls (阁楼旧物房 / 对话走廊 / 唱片电台房 / 夜晚邮局):
 * same base tileset, recoloured per zone, with 12 exhibit slots + an archive
 * cabinet. React tells it which slots are filled via a `slots:set` intent so
 * occupied cases light up. Registered under keys `zone:object` … `zone:letter`.
 */
export class ZoneScene extends RoomScene {
  private zone: ZoneKey;
  private slotPos: { col: number; row: number }[] = [];
  private offBus?: () => void;

  constructor(zone: ZoneKey) {
    super({ key: `zone:${zone}` });
    this.zone = zone;
    for (const row of SLOT_ROWS) for (const col of SLOT_COLS) this.slotPos.push({ col, row });
  }

  protected buildRoom(): RoomConfig {
    const slots: Interactable[] = this.slotPos.map((p, s) => ({
      col: p.col,
      row: p.row,
      icon: EMPTY_SLOT,
      onInteract: () => gameBus.emit({ type: "exhibit:open", zone: this.zone, slot: s }),
    }));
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

  protected decorate(): void {
    this.offBus = gameBus.on((e: GameEvent) => {
      if (e.type !== "slots:set" || e.zone !== this.zone) return;
      const filled = new Set(e.filled);
      this.slotPos.forEach((p, s) => {
        this.rectAt(p.col, p.row)?.setFillStyle(filled.has(s) ? ACCENT[this.zone] : EMPTY_SLOT);
      });
    });
    this.events.once("shutdown", () => this.offBus?.());
  }
}
