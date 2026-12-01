import Phaser from "phaser";
import { COLS, ROWS, TILE } from "../config";
import type { RoomConfig } from "./RoomScene";
import { ExhibitRoomScene } from "./ExhibitRoomScene";

const W = COLS * TILE; // 320
const H = ROWS * TILE; // 176

// Attic woods / amber.
const WOOD = 0x8a5a30;
const WOOD_D = 0x5e3f28;
const WOOD_L = 0xa9763f;
const DARK = 0x241209;
const AMBER = 0xffcf8a;

/**
 * 阁楼旧物房 (Objects & Stories) — a warm, amber attic: rafters, a skylight
 * casting a dusty light shaft, and the 12 exhibit slots drawn as wooden crates
 * that spring open and glow when they hold an exhibit ("adding one = opening a
 * new box"). An old filing cabinet is the archive; stairs lead back down.
 */
export class AtticScene extends ExhibitRoomScene {
  private boxes = new Map<number, { closed: Phaser.GameObjects.Graphics; open: Phaser.GameObjects.Graphics }>();

  constructor() {
    super("object");
  }

  protected buildRoom(): RoomConfig {
    return {
      paletteKey: "object",
      tod: "day", // we do our own warm attic lighting
      drawMarkers: false, // crates are drawn by hand
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1,
      doors: [this.backDoor()],
      interactables: this.slotInteractables(0),
    };
  }

  protected onSlotFilled(index: number, filled: boolean): void {
    const b = this.boxes.get(index);
    if (!b) return;
    b.closed.setVisible(!filled);
    b.open.setVisible(filled);
  }

  protected decorateRoom(): void {
    this.drawRafters();
    this.drawSkylightBeam();
    // Crates for the 12 slots (closed by default; opened via onSlotFilled).
    this.slotPos.forEach((p, s) => {
      const cx = p.col * TILE + TILE / 2;
      const cy = p.row * TILE + TILE / 2;
      const closed = this.drawCrate(cx, cy, false);
      const open = this.drawCrate(cx, cy, true).setVisible(false);
      this.boxes.set(s, { closed, open });
    });
    this.drawArchive(296, 150);
    this.drawStairs();
    this.drawClutter();
    this.addAtticLighting();
  }

  // --- Pieces ---------------------------------------------------------------
  private drawRafters(): void {
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x3a2616, 1);
    g.fillRect(0, 6, W, 3); // tie beam
    g.lineStyle(3, 0x3a2616, 1);
    g.lineBetween(0, 0, 90, 26); // left rafter
    g.lineBetween(W, 0, W - 90, 26); // right rafter
    g.lineBetween(60, 9, 60, 28);
    g.lineBetween(W - 60, 9, W - 60, 28);
  }

  private drawSkylightBeam(): void {
    const g = this.add.graphics().setDepth(2);
    // Skylight frame + sky.
    g.fillStyle(0x3a2616, 1);
    g.fillRect(196, 4, 40, 10);
    g.fillStyle(0xbfe4f2, 1);
    g.fillRect(199, 6, 34, 6);
    // Dusty light shaft falling to the floor.
    const beam = this.add.graphics().setDepth(7);
    const P = (x: number, y: number) => new Phaser.Geom.Point(x, y);
    beam.fillStyle(AMBER, 0.12);
    beam.fillPoints([P(199, 13), P(233, 13), P(190, H), P(150, H)], true);
    beam.fillStyle(0xffe6b3, 0.08);
    beam.fillPoints([P(216, 13), P(233, 13), P(190, H), P(172, H)], true);
    // Dust drifting in the shaft.
    for (const [mx, my] of [[200, 40], [190, 70], [178, 100], [196, 120]] as const) {
      const mote = this.add.ellipse(mx, my, 2, 2, 0xffe6b3, 0.6).setDepth(7);
      this.tweens.add({ targets: mote, y: my + 14, alpha: 0, duration: 3000 + mx * 10, repeat: -1, ease: "Sine.inOut" });
    }
  }

  private drawCrate(cx: number, cy: number, open: boolean): Phaser.GameObjects.Graphics {
    const g = this.add.graphics().setDepth(3);
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    if (!open) {
      r(cx - 7, cy - 4, 14, 11, WOOD); // body
      r(cx - 7, cy - 4, 14, 2, WOOD_L); // lid rim
      r(cx - 7, cy + 1, 14, 1, WOOD_D); // plank seam
      r(cx - 1, cy - 4, 2, 11, WOOD_D); // clasp
      r(cx - 7, cy + 6, 14, 1, 0x3a2616); // base shadow
    } else {
      r(cx - 7, cy - 8, 14, 3, WOOD_L); // lid, tilted open above
      r(cx - 7, cy - 8, 14, 1, 0xc49460);
      r(cx - 7, cy - 4, 14, 11, WOOD_L); // lit body
      r(cx - 6, cy - 3, 12, 9, DARK); // open interior
      r(cx - 6, cy - 3, 12, 6, AMBER); // warm glow
      r(cx - 5, cy - 2, 10, 4, 0xffe6b3); // brighter centre
      r(cx - 3, cy - 6, 6, 3, 0xd98a5a); // something peeking out
    }
    return g;
  }

  private drawArchive(cx: number, cy: number): void {
    const g = this.add.graphics().setDepth(3);
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(cx - 9, cy - 20, 18, 28, WOOD_D); // body
    r(cx - 9, cy - 20, 18, 2, WOOD); // top
    for (const dy of [-16, -8, 0]) {
      r(cx - 6, cy + dy, 12, 6, 0x4a3020); // drawer
      r(cx - 2, cy + dy + 2, 4, 1, 0xd9a441); // handle
    }
  }

  private drawStairs(): void {
    const g = this.add.graphics().setDepth(2);
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(150, 158, 36, 18, DARK); // opening
    r(152, 158, 32, 3, 0x3a2616); // steps down
    r(155, 163, 26, 3, 0x2e1d10);
    r(158, 168, 20, 3, DARK);
  }

  private drawClutter(): void {
    const g = this.add.graphics().setDepth(3);
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    // An old trunk (bottom-left).
    r(26, 142, 30, 16, WOOD_D);
    r(26, 142, 30, 5, WOOD); // lid
    r(39, 142, 3, 16, 0x3a2616); // strap
    r(28, 150, 2, 2, 0xd9a441); // latch
    // A small stacked crate beside it.
    r(60, 148, 12, 10, WOOD);
    r(60, 148, 12, 2, WOOD_L);
  }

  private addAtticLighting(): void {
    // Warm wash.
    this.add.rectangle(0, 0, W, H, AMBER, 0.08).setOrigin(0, 0).setDepth(8);
    // Darkness with a big pool under the light shaft + softer light on the shelves.
    const rt = this.add.renderTexture(0, 0, W, H).setOrigin(0, 0).setDepth(9);
    rt.fill(0x2a1a0e, 0.28);
    const mask = this.make.image({ key: "lightmask" }, false).setOrigin(0.5).setVisible(false);
    const pool = (x: number, y: number, pw: number, ph: number) => {
      mask.setPosition(x, y).setDisplaySize(pw, ph);
      rt.erase(mask);
    };
    pool(176, 96, 190, 190); // the sunbeam
    pool(90, 56, 150, 90); // upper shelf
    pool(90, 104, 150, 90); // lower shelf
    pool(296, 150, 80, 90); // archive corner
    mask.destroy();
  }
}
