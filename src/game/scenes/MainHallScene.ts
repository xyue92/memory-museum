import Phaser from "phaser";
import { COLS, ROWS, TILE, WARM, timeOfDayNow } from "../config";
import { gameBus } from "../bus";
import { RoomScene, type RoomConfig } from "./RoomScene";

const W = COLS * TILE; // 320
const WALL_H = 60; // brick back-wall height in px

/**
 * 主展厅 · 暖光客厅 — the hub, dressed to the concept art: a brick back wall over a
 * warm wood floor, a central fireplace with a flickering fire, a window whose
 * panes follow local time, an old TV, a gramophone, a teal sofa, a floor lamp
 * and plants. Four doorways lead to the sub-halls. Furniture is decorative for
 * now; interactions are tile-based (fireplace / sofa / guestbook table).
 */
export class MainHallScene extends RoomScene {
  constructor() {
    super({ key: "main" });
  }

  protected buildRoom(): RoomConfig {
    return {
      paletteKey: "main",
      drawMarkers: false, // we draw real furniture instead of placeholder squares
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1,
      doors: [
        { col: 0, row: 5, to: "zone:object", spawnCol: COLS - 2, spawnRow: 5 }, // left arch → attic
        { col: COLS - 1, row: 5, to: "zone:catchphrase", spawnCol: 1, spawnRow: 5 }, // right arch → hallway
        { col: 6, row: 0, to: "zone:sound", spawnCol: 6, spawnRow: ROWS - 2 }, // back → record room
        { col: 13, row: 0, to: "zone:letter", spawnCol: 13, spawnRow: ROWS - 2 }, // back → post office
        { col: 10, row: ROWS - 1, to: "entrance", spawnCol: 10, spawnRow: 1 }, // back to entrance
      ],
      interactables: [
        { col: 10, row: 2, icon: WARM.fire, onInteract: () => gameBus.emit({ type: "fireplace:open" }) },
        { col: 9, row: 8, icon: WARM.sofa, onInteract: () => gameBus.emit({ type: "daydream", on: true }) },
        { col: 11, row: 8, icon: WARM.cream, onInteract: () => gameBus.emit({ type: "guestbook:open" }) },
      ],
    };
  }

  protected decorate(): void {
    const back = this.add.graphics().setDepth(1);
    const furn = this.add.graphics().setDepth(3);
    const r = (g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };

    // --- Brick back wall ---
    r(back, 0, 0, W, WALL_H, WARM.wallBrick);
    back.lineStyle(1, WARM.mortar, 0.7);
    for (let y = 10; y < WALL_H; y += 10) {
      back.lineBetween(0, y, W, y);
    }
    for (let y = 0; y < WALL_H; y += 10) {
      const offset = (y / 10) % 2 === 0 ? 0 : 16;
      for (let x = offset; x < W; x += 32) back.lineBetween(x, y, x, y + 10);
    }
    // Baseboard + floor plank seams.
    r(back, 0, WALL_H, W, 4, WARM.woodDark);
    back.lineStyle(1, WARM.floorPlank, 0.6);
    for (let x = 0; x < W; x += 24) back.lineBetween(x, WALL_H + 4, x, ROWS * TILE);

    // --- Rug (terracotta) ---
    r(back, 78, 104, 164, 70, WARM.rugDark);
    r(back, 84, 110, 152, 58, WARM.rug);

    // --- Window (left of fireplace), panes tinted by local time ---
    const sky = timeOfDayNow() === "day" ? 0x9fd0e8 : timeOfDayNow() === "dusk" ? WARM.dusk : WARM.night;
    r(furn, 40, 12, 56, 42, WARM.woodDark);
    r(furn, 44, 16, 48, 34, sky);
    r(furn, 66, 16, 4, 34, WARM.woodDark); // mullion
    r(furn, 44, 31, 48, 3, WARM.woodDark);

    // --- Fireplace (centre) ---
    r(furn, 118, 18, 84, 78, WARM.mortar); // surround
    r(furn, 124, 24, 72, 66, WARM.wallBrick);
    r(furn, 134, 40, 52, 48, 0x241209); // firebox
    // mantel shelf + candles
    r(furn, 112, 14, 96, 8, WARM.wood);
    for (const cx of [124, 150, 188]) {
      r(furn, cx, 4, 4, 10, WARM.cream);
      r(furn, cx, 0, 4, 4, WARM.fireHot);
    }
    // hearth
    r(furn, 126, 90, 68, 6, WARM.woodDark);

    // Flickering fire + glow.
    const glow = this.add.ellipse(160, 74, 120, 80, WARM.fire, 0.28).setDepth(2);
    this.tweens.add({ targets: glow, alpha: 0.42, scaleX: 1.1, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    const fire = this.add.graphics().setDepth(4);
    const drawFire = (s: number) => {
      fire.clear();
      fire.fillStyle(WARM.fire, 1);
      fire.fillTriangle(140, 86, 160, 86, 150, 86 - 22 * s);
      fire.fillTriangle(154, 86, 176, 86, 166, 86 - 26 * s);
      fire.fillStyle(WARM.fireHot, 1);
      fire.fillTriangle(150, 86, 164, 86, 157, 86 - 14 * s);
    };
    drawFire(1);
    this.tweens.addCounter({
      from: 0.82, to: 1.08, duration: 420, yoyo: true, repeat: -1, ease: "Sine.inOut",
      onUpdate: (tw) => drawFire(tw.getValue() ?? 1),
    });

    // --- Old TV (right of fireplace) ---
    r(furn, 214, 70, 36, 6, WARM.woodDark); // stand
    r(furn, 210, 44, 44, 28, WARM.wood); // cabinet
    r(furn, 215, 49, 28, 18, 0x2f4a3a); // screen bezel
    r(furn, 217, 51, 24, 14, 0x5f8f6a); // screen
    r(furn, 244, 50, 6, 16, WARM.woodDark); // speaker
    furn.lineStyle(1, WARM.metal, 1);
    furn.lineBetween(226, 44, 220, 34);
    furn.lineBetween(228, 44, 236, 34); // antennae

    // --- Gramophone (left) ---
    r(furn, 36, 92, 40, 8, WARM.woodDark); // table
    r(furn, 40, 80, 24, 12, 0x1c1c22); // box
    furn.fillStyle(WARM.fireHot, 1);
    furn.fillTriangle(60, 86, 76, 74, 76, 86); // horn

    // --- Sofa (centre) ---
    r(furn, 96, 118, 128, 14, WARM.sofaDark); // backrest
    r(furn, 96, 128, 14, 26, WARM.sofaDark); // left arm
    r(furn, 210, 128, 14, 26, WARM.sofaDark); // right arm
    r(furn, 110, 132, 100, 20, WARM.sofa); // seat
    for (const cx of [118, 152, 186]) r(furn, cx, 134, 30, 14, WARM.sofaDark); // cushions

    // --- Coffee table + guestbook card (in front of sofa) ---
    r(furn, 150, 156, 44, 8, WARM.wood);
    r(furn, 150, 164, 4, 6, WARM.woodDark);
    r(furn, 190, 164, 4, 6, WARM.woodDark);
    r(furn, 166, 150, 12, 8, WARM.cream); // the little card

    // --- Floor lamp (right) ---
    r(furn, 268, 98, 4, 56, WARM.metal); // pole
    r(furn, 266, 150, 8, 4, WARM.metal); // base
    furn.fillStyle(WARM.cream, 1);
    furn.fillTriangle(258, 98, 282, 98, 270, 84); // shade
    this.add.ellipse(270, 104, 46, 40, WARM.fireHot, 0.18).setDepth(2);

    // --- Potted plant (left of sofa) ---
    r(furn, 104, 118, 14, 12, WARM.woodLight); // pot
    furn.fillStyle(0x4f7a3f, 1);
    furn.fillTriangle(104, 118, 118, 118, 111, 98);
    furn.fillTriangle(100, 118, 112, 118, 106, 104);
    furn.fillTriangle(110, 118, 122, 118, 116, 104);

    // --- Refinements ---
    // Crown molding along the top of the brick wall + a rug medallion.
    r(back, 0, 5, W, 2, WARM.wood);
    back.lineStyle(1, WARM.dusk, 0.45);
    back.strokeRect(96, 120, 128, 38);
    back.strokeRect(106, 128, 108, 22);

    // Wall clock in the gap between the window and the fireplace.
    furn.fillStyle(WARM.woodDark, 1);
    furn.fillCircle(106, 16, 8);
    furn.fillStyle(WARM.cream, 1);
    furn.fillCircle(106, 16, 6);
    furn.lineStyle(1, WARM.woodDark, 1);
    furn.lineBetween(106, 16, 106, 11);
    furn.lineBetween(106, 16, 110, 16);

    // Window sill + little plants (concept art).
    r(furn, 38, 52, 60, 4, WARM.wood);
    furn.fillStyle(0x4f7a3f, 1);
    furn.fillTriangle(46, 52, 54, 52, 50, 44);
    furn.fillTriangle(82, 52, 90, 52, 86, 44);

    // Sofa piping + an accent throw pillow.
    furn.lineStyle(1, WARM.cream, 0.5);
    furn.strokeRect(110, 132, 100, 20);
    r(furn, 196, 132, 18, 14, WARM.dusk);

    // Dust motes drifting in the window light.
    for (const [mx, my] of [[70, 60], [84, 72], [60, 82]] as const) {
      const mote = this.add.ellipse(mx, my, 2, 2, WARM.fireHot, 0.5).setDepth(5);
      this.tweens.add({ targets: mote, y: my + 10, alpha: 0, duration: 2600 + mx * 12, repeat: -1, ease: "Sine.inOut" });
    }

    // --- Doorways ---
    this.drawDoor(furn, 0, 5 * TILE, "left");
    this.drawDoor(furn, W - TILE, 5 * TILE, "right");
    this.drawDoor(furn, 6 * TILE, 0, "back");
    this.drawDoor(furn, 13 * TILE, 0, "back");
  }

  private drawDoor(g: Phaser.GameObjects.Graphics, x: number, y: number, kind: "left" | "right" | "back"): void {
    const r = (xx: number, yy: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(xx, yy, w, h);
    };
    if (kind === "back") {
      r(x - 3, y, TILE + 6, 2, WARM.wood); // lintel
      r(x, y, TILE, 30, 0x1a1208); // opening
      r(x + 4, y, 8, 26, WARM.dusk); // warm light leak
    } else {
      const fx = kind === "left" ? x : x; // frame hugs the wall edge
      r(fx, y - 4, TILE, TILE + 8, WARM.wood); // frame
      r(fx + (kind === "left" ? 2 : 2), y, TILE - 4, TILE, 0x1a1208); // opening
      r(fx + 5, y + 3, 6, TILE - 6, WARM.dusk); // light leak
    }
  }
}
