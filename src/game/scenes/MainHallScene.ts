import Phaser from "phaser";
import { COLS, ROWS, TILE, WARM, timeOfDayNow } from "../config";
import { gameBus } from "../bus";
import { RoomScene, type RoomConfig } from "./RoomScene";

const W = COLS * TILE; // 320
const WALL_H = 80; // elevation: cream back-wall over the top, walkable floor below

/**
 * 主展厅 · 暖光客厅 — the hub, dressed to the concept art as a shallow elevation:
 * a patterned cream back wall (rows 0-4, not walkable) holding the fireplace,
 * window, framed pictures, TV and the two upper doors; a warm wood floor below
 * (rows 5-9) where the sofa, gramophone, side table, lamp and plant sit and the
 * character walks. Furniture is decorative for now; interactions are tile-based.
 */
export class MainHallScene extends RoomScene {
  constructor() {
    super({ key: "main" });
  }

  protected buildRoom(): RoomConfig {
    return {
      paletteKey: "main",
      drawMarkers: false,
      tod: "day", // keep the room warm & light indoors; the window shows real time

      // Border + the whole back-wall band are walls; doors punch the openings.
      isWall: (c, r) => c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1 || (r >= 1 && r <= 4),
      doors: [
        { col: 17, row: 4, to: "zone:catchphrase", spawnCol: 10, spawnRow: ROWS - 2 }, // → hallway (at its door)
        { col: 0, row: 7, to: "zone:sound", spawnCol: 10, spawnRow: ROWS - 2 }, // → record room (at its door)
        { col: 10, row: ROWS - 1, to: "entrance", spawnCol: 10, spawnRow: 1 }, // back to entrance (at its door)
      ],
      interactables: [
        { col: 10, row: 5, icon: WARM.fire, onInteract: () => gameBus.emit({ type: "fireplace:open" }) }, // hearth
        { col: 10, row: 7, icon: WARM.sofa, onInteract: () => gameBus.emit({ type: "daydream", on: true }) }, // sofa
        { col: 10, row: 6, icon: WARM.cream, onInteract: () => gameBus.emit({ type: "guestbook:open" }) }, // coffee-table card (above the sofa)
      ],
    };
  }

  protected decorate(): void {
    const back = this.add.graphics().setDepth(1);
    this.drawShell(back);
    // Doormat marking the way back to the entrance (bottom-centre).
    back.fillStyle(WARM.rugDark, 1);
    back.fillRect(10 * TILE - 10, ROWS * TILE - 12, 36, 9);

    // Furniture is drawn at its original coordinates, then each piece is shrunk
    // in place about its base (pivotX, pivotY) so it stays grounded and keeps its
    // spot — this brings the whole set into better proportion with the character.
    const S = 0.72;
    const gfx = (c: Phaser.GameObjects.Container) => {
      const g = this.add.graphics();
      c.add(g);
      return g;
    };
    const place = (pivotX: number, pivotY: number, build: (c: Phaser.GameObjects.Container) => void, s = S) => {
      const c = this.add.container(0, 0).setDepth(3);
      build(c);
      c.setScale(s);
      c.setPosition(pivotX * (1 - s), pivotY * (1 - s));
    };

    place(68, 34, (c) => this.drawWindow(gfx(c))); // wall-hung → centre pivot
    place(160, 80, (c) => this.drawFireplace(gfx(c), c));
    place(170, 50, (c) => this.drawWallPhotos(gfx(c))); // hung on the wall above the fireplace
    place(292, 80, (c) => this.drawWoodDoor(gfx(c), 272)); // ② right
    place(11, 152, (c) => this.drawTealDoor(gfx(c), 0)); // ③ left
    place(236, 84, (c) => this.drawTV(gfx(c), c));
    place(42, 131, (c) => {
      this.drawGramophone(gfx(c), 26, 88);
      this.addMusicBars(c, 40, 80); // by the horn, a little lower
    });
    place(160, 154, (c) => this.drawSofa(gfx(c)));
    place(160, 96, (c) => this.drawCoffeeTable(gfx(c))); // above the sofa, toward the fireplace
    place(278, 120, (c) => this.drawSideTable(gfx(c)));
    place(240, 152, (c) => this.drawLamp(gfx(c), c));
    place(108, 152, (c) => this.drawPlant(gfx(c), 96, 152), 0.58); // smaller + further right, by the sofa

    this.addLighting();

    // Dust motes drifting in the window light.
    for (const [mx, my] of [[80, 50], [94, 62], [70, 70]] as const) {
      const mote = this.add.ellipse(mx, my, 2, 2, WARM.fireHot, 0.5).setDepth(5);
      this.tweens.add({ targets: mote, y: my + 10, alpha: 0, duration: 2600 + mx * 12, repeat: -1, ease: "Sine.inOut" });
    }
  }

  /** A darkness overlay with light pools erased around the lamp, fireplace and
   *  window, so the room reads as having lit and unlit areas. Sits below the
   *  player so the character stays readable. */
  private addLighting(): void {
    const w = W;
    const h = ROWS * TILE;
    // A gentle warm amber wash over the whole room — the "泛黄的灯光".
    this.add.rectangle(0, 0, w, h, 0xffd27a, 0.12).setOrigin(0, 0).setDepth(8);

    // A light, warm-brown darkness so corners are only slightly dimmer, with
    // soft warm pools around the lamp, fireplace and window.
    const rt = this.add.renderTexture(0, 0, w, h).setOrigin(0, 0).setDepth(9);
    rt.fill(0x2e1d10, 0.22);
    const mask = this.make.image({ key: "lightmask" }, false).setOrigin(0.5).setVisible(false);
    const pool = (x: number, y: number, pw: number, ph: number) => {
      mask.setPosition(x, y).setDisplaySize(pw, ph);
      rt.erase(mask);
    };
    pool(240, 102, 128, 110); // floor lamp
    pool(160, 70, 188, 130); // fireplace
    pool(68, 44, 116, 100); // daylight through the window
    mask.destroy();
  }

  // --- Walls + floor --------------------------------------------------------
  private drawShell(g: Phaser.GameObjects.Graphics): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    // Cream back wall with a soft diamond pattern.
    r(0, 0, W, WALL_H, WARM.cream);
    g.fillStyle(WARM.dusk, 0.18);
    for (let y = 8; y < WALL_H - 6; y += 16) {
      for (let x = (((y / 16) | 0) % 2 === 0 ? 8 : 24); x < W; x += 32) {
        g.fillRect(x, y, 2, 2);
        g.fillRect(x - 2, y + 2, 2, 2);
        g.fillRect(x + 2, y + 2, 2, 2);
        g.fillRect(x, y + 4, 2, 2);
      }
    }
    // Chair rail + wood floor with plank seams.
    r(0, WALL_H - 4, W, 4, WARM.wood);
    r(0, WALL_H, W, ROWS * TILE - WALL_H, WARM.floorWood);
    g.lineStyle(1, WARM.floorPlank, 0.6);
    for (let x = 0; x < W; x += 26) g.lineBetween(x, WALL_H, x, ROWS * TILE);
    for (let y = WALL_H + 14; y < ROWS * TILE; y += 18) g.lineBetween(0, y, W, y);
    // Rug.
    r(78, 100, 164, 64, WARM.rugDark);
    r(84, 106, 152, 52, WARM.rug);
    g.lineStyle(1, WARM.dusk, 0.5);
    g.strokeRect(92, 112, 136, 40);
  }

  // --- Wall features --------------------------------------------------------
  private drawWindow(g: Phaser.GameObjects.Graphics): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(42, 12, 52, 44, WARM.woodDark); // frame
    this.drawWindowScene(g, 46, 16, 44, 36); // distant view through the glass
    r(66, 16, 4, 36, WARM.woodDark); // mullion (vertical)
    r(46, 32, 44, 3, WARM.woodDark); // mullion (horizontal)
    r(40, 54, 56, 4, WARM.wood); // sill
    r(38, 10, 6, 48, WARM.rugDark); // curtains
    r(92, 10, 6, 48, WARM.rugDark);
    g.fillStyle(0x4f7a3f, 1); // sill plants
    g.fillTriangle(50, 54, 58, 54, 54, 44);
    g.fillTriangle(78, 54, 86, 54, 82, 44);
  }

  /** A tiny distant landscape seen through the window, tinted by local time. */
  private drawWindowScene(g: Phaser.GameObjects.Graphics, gx: number, gy: number, gw: number, gh: number): void {
    const tod = timeOfDayNow();
    const horizon = gy + 24;
    const pal =
      tod === "day"
        ? { skyTop: 0xbfe4f2, skyLow: 0x9fd0e8, hill: 0x6a9a55, hillFar: 0x86b070, ground: 0x86a860, orb: 0xfff2c0 }
        : tod === "dusk"
        ? { skyTop: 0xf3c07a, skyLow: 0xe98b5b, hill: 0x8a5566, hillFar: 0xb06a62, ground: 0x6e4a52, orb: 0xff9a4c }
        : { skyTop: 0x1f2b44, skyLow: 0x2a3a58, hill: 0x141c30, hillFar: 0x20304c, ground: 0x12192b, orb: 0xd8e0ec };
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    // Sky, in two bands.
    r(gx, gy, gw, 14, pal.skyTop);
    r(gx, gy + 14, gw, horizon - (gy + 14), pal.skyLow);
    // Sun / moon.
    const ox = tod === "night" ? gx + 10 : gx + gw - 11;
    g.fillStyle(pal.orb, 1);
    g.fillCircle(ox, gy + 9, tod === "dusk" ? 5 : 4);
    if (tod === "night") {
      g.fillStyle(0xffffff, 1);
      for (const [sx, sy] of [[gx + 30, gy + 6], [gx + 22, gy + 12], [gx + 36, gy + 16]] as const) g.fillRect(sx, sy, 1, 1);
    }
    // Far + near hills along the horizon.
    g.fillStyle(pal.hillFar, 1);
    g.fillTriangle(gx, horizon, gx + 26, horizon, gx + 13, horizon - 8);
    g.fillStyle(pal.hill, 1);
    g.fillTriangle(gx + 2, horizon, gx + 28, horizon, gx + 15, horizon - 12);
    g.fillTriangle(gx + 20, horizon, gx + gw, horizon, gx + 34, horizon - 9);
    // Ground band below the horizon.
    r(gx, horizon, gw, gy + gh - horizon, pal.ground);
  }

  /** Three framed photos hung on the wall above the fireplace (with hooks). */
  private drawWallPhotos(g: Phaser.GameObjects.Graphics): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    const hook = (cx: number, topY: number, fx0: number, fx1: number) => {
      g.lineStyle(1, 0x6e4e3a, 0.9);
      g.lineBetween(fx0, topY, cx, topY - 4);
      g.lineBetween(fx1, topY, cx, topY - 4);
      g.fillStyle(0x3a2a20, 1);
      g.fillRect(cx - 1, topY - 5, 2, 2); // nail
    };
    // Staggered heights: centre highest, left lowest, right in between.
    const lT = 16; // left frame top
    const cT = 9; // centre frame top
    const rT = 13; // right frame top
    // Left — a little landscape.
    r(118, lT, 20, 12, 0x5a7a9a);
    r(120, lT + 2, 16, 8, WARM.cream);
    r(121, lT + 3, 14, 4, 0x9fd0e8);
    r(121, lT + 7, 14, 3, 0x6a9a55);
    g.fillStyle(0xfff2c0, 1);
    g.fillCircle(132, lT + 4, 2);
    hook(128, lT, 121, 135);
    // Centre — an arched portrait.
    g.fillStyle(0xb08968, 1);
    g.fillTriangle(142, cT + 2, 166, cT + 2, 154, cT - 3);
    r(142, cT, 24, 12, 0xb08968);
    r(144, cT + 2, 20, 8, WARM.cream);
    r(145, cT + 3, 18, 7, 0xe9d9c3);
    g.fillStyle(0x6e4e3a, 1);
    g.fillCircle(154, cT + 6, 2);
    r(151, cT + 8, 7, 3, 0x6e4e3a);
    hook(154, cT - 3, 146, 162);
    // Right — a keepsake photo.
    r(170, rT, 20, 12, 0xc07a95);
    r(172, rT + 2, 16, 8, WARM.cream);
    r(173, rT + 3, 14, 7, 0xf2c3d2);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(180, rT + 5, 2);
    r(178, rT + 6, 5, 3, 0xffffff);
    hook(180, rT, 172, 188);
  }

  private drawFireplace(g: Phaser.GameObjects.Graphics, box: Phaser.GameObjects.Container): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    const mantelY = 24;
    // (Framed photos now hang on the wall — see drawWallPhotos.)

    // Fresh flowers on each end of the mantel.
    this.drawFlowers(g, 110, 19);
    this.drawFlowers(g, 194, 19);

    // Mantel shelf.
    r(108, mantelY, 104, 6, WARM.wood);
    r(108, mantelY, 104, 1, WARM.woodLight);

    // Brick surround + firebox (compact; base sits around the floor line).
    r(118, mantelY + 6, 84, 48, WARM.mortar); // y30-78
    r(124, mantelY + 10, 72, 40, WARM.wallBrick); // y34-74
    g.lineStyle(1, WARM.mortar, 0.6);
    for (let yy = mantelY + 16; yy < mantelY + 46; yy += 8) g.lineBetween(124, yy, 196, yy);
    r(134, mantelY + 18, 52, 34, 0x241209); // firebox y42-76
    r(126, mantelY + 50, 68, 6, WARM.woodDark); // hearth y74-80

    // Flickering fire + glow.
    const base = mantelY + 50; // y74
    const gcx = 160;
    const gcy = base - 16;
    const glow = [
      this.add.ellipse(gcx, gcy, 200, 120, WARM.fire, 0.12), // outer
      this.add.ellipse(gcx, gcy, 148, 90, WARM.fire, 0.2), // middle
      this.add.ellipse(gcx, gcy, 92, 56, WARM.fireHot, 0.3), // inner (hottest)
    ];
    glow.forEach((l) => box.add(l));
    this.tweens.add({ targets: glow, scaleX: 1.08, scaleY: 1.05, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    const fire = this.add.graphics();
    box.add(fire);
    const drawFire = (s: number) => {
      fire.clear();
      fire.fillStyle(WARM.fire, 1);
      fire.fillTriangle(138, base, 160, base, 149, base - 26 * s);
      fire.fillTriangle(154, base, 178, base, 166, base - 30 * s);
      fire.fillStyle(WARM.fireHot, 1);
      fire.fillTriangle(150, base, 166, base, 158, base - 16 * s);
    };
    drawFire(1);
    this.tweens.addCounter({
      from: 0.82, to: 1.08, duration: 420, yoyo: true, repeat: -1, ease: "Sine.inOut",
      onUpdate: (tw) => drawFire(tw.getValue() ?? 1),
    });
  }

  /** A small pot of colourful flowers for the mantel (pot top at potTop). */
  private drawFlowers(g: Phaser.GameObjects.Graphics, cx: number, potTop: number): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(cx + 1, potTop, 7, 5, 0xb5673a); // pot
    r(cx + 1, potTop, 7, 1, 0xc87a46); // rim
    g.fillStyle(0x4f8a43, 1); // stems
    r(cx + 2, potTop - 6, 1, 6, 0x4f8a43);
    r(cx + 4, potTop - 8, 1, 8, 0x4f8a43);
    r(cx + 6, potTop - 6, 1, 6, 0x4f8a43);
    r(cx + 1, potTop - 8, 3, 3, 0xef9fb0); // pink bloom
    r(cx + 3, potTop - 10, 3, 3, 0xf2d06a); // yellow bloom
    r(cx + 5, potTop - 8, 3, 3, 0x6fc2c2); // teal bloom
  }

  private drawTV(g: Phaser.GameObjects.Graphics, box: Phaser.GameObjects.Container): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    // Cabinet (TV stand) underneath — a touch wider than the TV.
    r(210, 64, 52, 16, 0x8a5a30);
    r(210, 64, 52, 2, 0xa9763f); // top highlight
    r(235, 66, 1, 12, 0x6e4428); // centre seam
    r(220, 71, 3, 3, WARM.fire); // knobs
    r(250, 71, 3, 3, WARM.fire);
    r(214, 80, 4, 4, WARM.woodDark); // legs
    r(254, 80, 4, 4, WARM.woodDark);
    // TV body.
    r(214, 38, 46, 26, 0x8a5a30);
    r(214, 38, 46, 2, 0xa9763f);
    // Screen bezel + content (a small green broadcast scene).
    r(216, 40, 36, 22, 0x2f3a2e);
    r(218, 42, 32, 18, 0x5f8f6a);
    r(218, 42, 32, 6, 0x86b884); // sky band
    g.fillStyle(0x5a8f5a, 1);
    g.fillTriangle(221, 54, 237, 54, 229, 44); // hills
    g.fillStyle(0x6f9e6a, 1);
    g.fillTriangle(233, 54, 249, 54, 241, 46);
    r(218, 54, 32, 6, 0x487a48); // ground
    g.fillStyle(0xdfeacc, 1);
    g.fillCircle(226, 51, 1.5); // a little figure
    g.lineStyle(1, 0x12241a, 0.18); // faint scanlines
    for (let yy = 43; yy < 60; yy += 3) g.lineBetween(218, yy, 250, yy);
    // Side control knobs.
    r(253, 42, 4, 4, 0xd9a441);
    r(253, 48, 4, 4, 0xd9a441);
    r(253, 54, 4, 4, WARM.fire);
    // Antennae.
    g.lineStyle(1, WARM.metal, 1);
    g.lineBetween(234, 38, 226, 28);
    g.lineBetween(236, 38, 244, 28);
    // A soft scanline sweeping down the screen (the set is on).
    const scan = this.add.rectangle(234, 42, 32, 1, 0xffffff, 0.22).setOrigin(0.5, 0);
    box.add(scan);
    this.tweens.add({ targets: scan, y: 59, duration: 1700, repeat: -1, ease: "Linear" });
  }

  // --- Floor furniture ------------------------------------------------------
  private drawGramophone(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    const r = (xx: number, yy: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(xx, yy, w, h);
    };
    // Cabinet + legs.
    r(x - 2, y + 12, 38, 4, 0x5e432e); // top edge
    r(x - 2, y + 16, 38, 20, 0x4a3326); // body
    r(x + 2, y + 36, 5, 7, 0x2a1d14); // legs
    r(x + 27, y + 36, 5, 7, 0x2a1d14);
    // Record box on top + turntable disc + tonearm.
    r(x + 2, y, 30, 13, 0x1c1c22);
    r(x + 2, y, 30, 2, 0x2e2e36); // lid highlight
    g.fillStyle(0x3a3a42, 1);
    g.fillCircle(x + 13, y + 7, 4);
    g.fillStyle(0xd9a441, 1);
    g.fillCircle(x + 13, y + 7, 1.5);
    g.lineStyle(1, 0xc89a50, 1);
    g.lineBetween(x + 13, y + 7, x + 24, y + 2); // tonearm
    // Brass horn: three vertical bars flaring to the right — tops rise, bottoms
    // step down (bottoms not level), so it reads as an opening horn.
    const bar = (bx: number, bottomY: number, h: number) => {
      r(bx, bottomY - h, 4, h, 0xc89a50);
      r(bx + 1, bottomY - h, 1, h, 0xe8c070); // highlight stripe
      r(bx, bottomY - h, 4, 1, 0xf3d79a); // top rim
    };
    bar(x + 20, y + 1, 8); // left (shortest, highest bottom)
    bar(x + 24, y + 3, 12); // middle
    bar(x + 28, y + 5, 16); // right (tallest, lowest bottom)
  }

  /** Two thin Γ-shaped music notes (vertical stem + horizontal bar on top)
   *  bobbing above the gramophone horn. */
  private addMusicBars(box: Phaser.GameObjects.Container, x: number, baseY: number): void {
    for (let i = 0; i < 2; i++) {
      const note = this.add.container(x + i * 7, baseY);
      const h = 6 + i * 2;
      const stem = this.add.rectangle(0, 0, 2, h, 0xfdf6e3).setOrigin(0.5, 1); // vertical
      const topBar = this.add.rectangle(0, -h, 5, 2, 0xfdf6e3).setOrigin(0, 1); // horizontal, on top
      note.add([stem, topBar]);
      box.add(note);
      this.tweens.add({
        targets: note,
        y: baseY - 4,
        duration: 520 + i * 120,
        delay: i * 180,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
      });
    }
  }

  private drawSofa(g: Phaser.GameObjects.Graphics): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    const X = 102, Y = 96, Wd = 116;
    // Tall back cushion (against the wall).
    r(X, Y, Wd, 18, WARM.sofa);
    r(X + 6, Y + 2, Wd - 12, 4, WARM.sofaLight); // back highlight
    // Rounded armrests, standing forward of the back.
    r(X, Y + 12, 15, 42, WARM.sofaDark);
    r(X + Wd - 15, Y + 12, 15, 42, WARM.sofaDark);
    r(X + 3, Y + 14, 9, 7, WARM.sofaLight); // arm top pads
    r(X + Wd - 12, Y + 14, 9, 7, WARM.sofaLight);
    // Seat frame + three seat cushions (lighter, with seams).
    r(X + 15, Y + 18, Wd - 30, 32, WARM.sofaDark);
    const cw = (Wd - 30 - 8) / 3;
    for (let i = 0; i < 3; i++) {
      const cx = X + 17 + i * (cw + 2);
      r(cx, Y + 22, cw, 24, WARM.sofa);
      r(cx, Y + 22, cw, 4, WARM.sofaLight);
    }
    // Accent throw pillow + wooden feet.
    r(X + Wd - 34, Y + 24, 16, 16, WARM.dusk);
    r(X + Wd - 32, Y + 26, 12, 4, 0xf2b98a);
    r(X + 4, Y + 50, 7, 6, WARM.woodDark);
    r(X + Wd - 11, Y + 50, 7, 6, WARM.woodDark);
  }

  private drawCoffeeTable(g: Phaser.GameObjects.Graphics): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(146, 90, 4, 6, WARM.woodDark); // legs
    r(174, 90, 4, 6, WARM.woodDark);
    g.fillStyle(WARM.woodDark, 1);
    g.fillEllipse(160, 90, 56, 16); // table rim
    g.fillStyle(WARM.wood, 1);
    g.fillEllipse(160, 88, 50, 13); // top
    g.fillStyle(WARM.woodLight, 0.55);
    g.fillEllipse(158, 86, 34, 7); // sheen
    r(150, 82, 11, 6, WARM.cream); // guest card
    r(164, 83, 9, 5, 0x9b6b4a); // a little book
  }

  private drawSideTable(g: Phaser.GameObjects.Graphics): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(258, 98, 40, 8, WARM.wood); // top
    r(260, 106, 4, 14, WARM.woodDark); // legs
    r(292, 106, 4, 14, WARM.woodDark);
    r(264, 88, 12, 10, WARM.cream); // the card (guestbook)
    r(282, 92, 8, 6, 0x6a7f9a); // a blue keepsake
  }

  private drawLamp(g: Phaser.GameObjects.Graphics, box: Phaser.GameObjects.Container): void {
    const r = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    r(238, 94, 4, 54, WARM.metal); // pole
    r(236, 148, 8, 4, WARM.metal); // base
    r(231, 82, 18, 5, 0xf3d79a); // shade — top square (lighter)
    r(228, 87, 24, 8, WARM.cream); // shade — lower square (wider)
    const glow = [
      this.add.ellipse(240, 100, 104, 90, WARM.fireHot, 0.1), // outer
      this.add.ellipse(240, 100, 68, 58, WARM.fireHot, 0.16), // middle
      this.add.ellipse(240, 100, 40, 34, 0xfff0c0, 0.24), // inner (brightest)
    ];
    glow.forEach((l) => box.add(l));
  }

  private drawPlant(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    // Two rounded leaves (left taller) rising from a trapezoid terracotta pot.
    const leaf = (lx: number, top: number, w: number) => {
      const h = y - top;
      g.fillStyle(0x3a6b33, 1);
      g.fillRoundedRect(lx - 1, top - 1, w + 2, h + 3, 4); // darker rim
      g.fillStyle(0x4f8a43, 1);
      g.fillRoundedRect(lx, top, w, h + 2, 4);
      g.fillStyle(0x6aa557, 1);
      g.fillRoundedRect(lx + 2, top + 2, 3, h - 4, 2); // highlight
    };
    leaf(x + 4, y - 28, 10); // tall, left
    leaf(x + 14, y - 18, 10); // shorter, right

    // Trapezoid pot (wider at the top).
    g.fillStyle(0xc87a46, 1);
    g.fillRect(x - 1, y, 26, 4); // rim
    g.fillStyle(0xb5673a, 1);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x + 1, y + 4),
        new Phaser.Geom.Point(x + 23, y + 4),
        new Phaser.Geom.Point(x + 20, y + 18),
        new Phaser.Geom.Point(x + 4, y + 18),
      ],
      true
    );
    g.fillStyle(0x9a5330, 1);
    g.fillRect(x + 5, y + 15, 14, 3); // base shadow
  }

  // --- Doors ----------------------------------------------------------------
  private drawWoodDoor(g: Phaser.GameObjects.Graphics, x: number): void {
    const r = (xx: number, yy: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(xx, yy, w, h);
    };
    // A recessed panel with a little bevel.
    const panel = (px: number, py: number, pw: number, ph: number) => {
      r(px, py, pw, ph, 0x5e3f28); // recess shadow
      r(px + 1, py + 1, pw - 2, ph - 2, 0x9c6a3f); // raised face
      r(px + 1, py + 1, pw - 2, 1, 0xb5804a); // top highlight
    };

    // Frame (wider).
    r(x, 14, 40, 66, WARM.woodDark);
    r(x + 2, 16, 36, 64, 0x6e4428);
    // Two door leaves with a seam.
    r(x + 3, 18, 34, 60, WARM.wood);
    r(x + 18, 18, 2, 60, 0x4a3020); // centre seam
    // Panels: upper + lower on each leaf.
    panel(x + 5, 22, 10, 22);
    panel(x + 23, 22, 10, 22);
    panel(x + 5, 48, 10, 26);
    panel(x + 23, 48, 10, 26);
    // Knobs either side of the seam.
    r(x + 15, 47, 2, 3, WARM.fireHot);
    r(x + 21, 47, 2, 3, WARM.fireHot);
    // Threshold.
    r(x + 2, 78, 36, 2, 0x4a3020);
    // Plaque on the wall above.
    r(x + 8, 6, 24, 7, WARM.woodDark);
    r(x + 10, 8, 20, 3, WARM.cream);
    r(x + 13, 9, 14, 1, WARM.woodDark); // engraving line
  }

  private drawTealDoor(g: Phaser.GameObjects.Graphics, x: number): void {
    const r = (xx: number, yy: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(xx, yy, w, h);
    };
    r(x, 86, 22, 66, WARM.woodDark); // frame (wider)
    r(x + 2, 90, 18, 62, 0x2c5a66); // teal door
    r(x + 4, 96, 14, 20, 0x3f7d88); // upper light panel
    r(x + 4, 120, 14, 24, 0x3f7d88);
    r(x + (x === 0 ? 16 : 3), 118, 2, 3, WARM.fireHot); // knob
  }
}
