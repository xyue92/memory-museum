import { COLS, ROWS, type ZoneKey } from "../config";
import { gameBus } from "../bus";
import { RoomScene, type Door, type Interactable } from "./RoomScene";

// The 12 exhibit slots (two shelves of six) shared by every sub-hall.
export const SLOT_COLS = [3, 5, 7, 12, 14, 16];
export const SLOT_ROWS = [3, 6];

/**
 * Base for the four sub-halls: owns the 12 exhibit slots + archive cabinet, the
 * door back to the main hall, and the React→game "slots:set" sync. Subclasses
 * provide their own room config and decide how a slot looks when filled
 * (a recoloured marker, or — in the attic — an opening crate).
 */
export abstract class ExhibitRoomScene extends RoomScene {
  protected zone: ZoneKey;
  protected slotPos: { col: number; row: number }[] = [];
  private offBus?: () => void;

  constructor(zone: ZoneKey) {
    super({ key: `zone:${zone}` });
    this.zone = zone;
    for (const row of SLOT_ROWS) for (const col of SLOT_COLS) this.slotPos.push({ col, row });
  }

  /** Where to land in the main hall — just inside the door this zone uses. */
  protected mainDoorSpawn(): { spawnCol: number; spawnRow: number } {
    switch (this.zone) {
      case "object":
        return { spawnCol: 1, spawnRow: 5 }; // in front of wood door ①
      case "catchphrase":
        return { spawnCol: 17, spawnRow: 5 }; // in front of wood door ②
      case "sound":
        return { spawnCol: 1, spawnRow: 7 }; // inside the teal door ③
      case "letter":
        return { spawnCol: COLS - 2, spawnRow: 7 }; // inside the teal door ④
      default:
        return { spawnCol: 10, spawnRow: ROWS - 2 };
    }
  }

  protected backDoor(): Door {
    return { col: 10, row: ROWS - 1, to: "main", ...this.mainDoorSpawn() };
  }

  /** The 12 slot tiles + the archive cabinet (slot -1), as tile interactables. */
  protected slotInteractables(emptyIcon: number): Interactable[] {
    const slots: Interactable[] = this.slotPos.map((p, s) => ({
      col: p.col,
      row: p.row,
      icon: emptyIcon,
      onInteract: () => gameBus.emit({ type: "exhibit:open", zone: this.zone, slot: s }),
    }));
    slots.push({
      col: COLS - 2,
      row: ROWS - 2,
      icon: 0xffffff,
      onInteract: () => gameBus.emit({ type: "exhibit:open", zone: this.zone, slot: -1 }),
    });
    return slots;
  }

  protected decorate(): void {
    this.offBus = gameBus.on((e) => {
      if (e.type !== "slots:set" || e.zone !== this.zone) return;
      const filled = new Set(e.filled);
      this.slotPos.forEach((_, s) => this.onSlotFilled(s, filled.has(s)));
    });
    this.events.once("shutdown", () => this.offBus?.());
    this.decorateRoom();
  }

  /** Reflect a slot's filled state in its visual. */
  protected abstract onSlotFilled(index: number, filled: boolean): void;
  /** Scene-specific artwork. Default: nothing. */
  protected decorateRoom(): void {}
}
