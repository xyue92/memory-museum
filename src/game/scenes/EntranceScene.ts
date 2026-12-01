import Phaser from "phaser";
import { COLS, ROWS } from "../config";
import { RoomScene, type RoomConfig } from "./RoomScene";

/**
 * 入口门厅 — no receptionist, just a ginger cat minding its own business and a
 * door to the main hall. (Auth / sign-in book + museum routing arrive with the
 * account milestone; for now the door leads straight in.)
 */
export class EntranceScene extends RoomScene {
  constructor() {
    super({ key: "entrance" });
  }

  protected buildRoom(): RoomConfig {
    return {
      paletteKey: "entrance",
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1,
      doors: [
        // Top-centre doorway → main hall (spawn at the hall's entrance doorway).
        { col: 10, row: 0, to: "main", spawnCol: 10, spawnRow: ROWS - 2 },
      ],
      interactables: [
        // Sign-in book (login hook, wired with auth later).
        { col: 4, row: ROWS - 3, icon: 0xe0a85a, onInteract: () => {} },
      ],
    };
  }

  protected decorate(): void {
    const cat = this.add.sprite(15 * 16 + 6, (ROWS - 3) * 16 + 8, "cat").setDepth(9);
    // The cat changes what it's doing now and then; a tap just nudges it.
    const fidget = () => {
      cat.setFlipX(Math.random() < 0.5);
      this.tweens.add({ targets: cat, y: cat.y - 1, duration: 400, yoyo: true });
    };
    this.time.addEvent({ delay: 2600, loop: true, callback: fidget });
    cat.setInteractive().on("pointerdown", (p: Phaser.Input.Pointer) => {
      p.event.stopPropagation();
      fidget();
    });
  }
}
