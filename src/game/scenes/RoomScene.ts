import Phaser from "phaser";
import EasyStar from "easystarjs";
import { TILE, COLS, ROWS, BASE_W, BASE_H, TINTS, timeOfDayNow, type TimeOfDay, ROOM_PALETTE } from "../config";
import { gameBus } from "../bus";

export interface Door {
  col: number;
  row: number;
  to: string;
  spawnCol: number;
  spawnRow: number;
}
export interface Interactable {
  col: number;
  row: number;
  icon: number; // tint colour for the placeholder marker
  onInteract: () => void;
}
export interface SpawnData {
  spawnCol?: number;
  spawnRow?: number;
}
export interface RoomConfig {
  paletteKey: string;
  isWall: (col: number, row: number) => boolean;
  doors: Door[];
  interactables: Interactable[];
  tod?: TimeOfDay; // force a mood (e.g. Night Post Office is always dark)
  drawMarkers?: boolean; // default true; set false when the scene draws its own furniture
}

const SPEED = 72;

/**
 * Base class for every pixel room: draws a floor + wall border from one recolourable
 * tileset, spawns the player, handles WASD/arrow movement with collision and
 * tap/click A* pathfinding, door transitions with a fade, proximity prompts for
 * interactables, and a time-of-day lighting overlay. Subclasses only describe the room.
 */
export abstract class RoomScene extends Phaser.Scene {
  protected player!: Phaser.Physics.Arcade.Sprite;
  private cfg!: RoomConfig;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;
  private finder = new EasyStar.js();
  private path: { x: number; y: number }[] = [];
  private transitioning = false;
  private prompt?: Phaser.GameObjects.Arc;
  private spawn: SpawnData = {};
  private lastHint: string | null | undefined; // undefined so the first emit always fires
  protected interactableRects = new Map<string, Phaser.GameObjects.Rectangle>();
  private doorSet = new Set<string>();

  protected rectAt(col: number, row: number): Phaser.GameObjects.Rectangle | undefined {
    return this.interactableRects.get(`${col},${row}`);
  }

  /** A wall, unless a door punches an opening through it. */
  private isWallEff(col: number, row: number): boolean {
    return this.cfg.isWall(col, row) && !this.doorSet.has(`${col},${row}`);
  }

  /** Subclasses return their room description. */
  protected abstract buildRoom(): RoomConfig;

  init(data: SpawnData): void {
    this.spawn = data ?? {};
    // Phaser reuses the scene instance across restarts, so class fields keep
    // their old values — reset the per-visit state or movement stays frozen.
    this.transitioning = false;
    this.path = [];
    this.lastHint = undefined;
  }

  create(): void {
    this.cfg = this.buildRoom();
    const pal = ROOM_PALETTE[this.cfg.paletteKey] ?? ROOM_PALETTE.main;

    // Door tiles sit on the border wall but must stay walkable openings.
    this.doorSet = new Set(this.cfg.doors.map((d) => `${d.col},${d.row}`));

    // Floor.
    this.add.rectangle(0, 0, COLS * TILE, ROWS * TILE, pal.floor).setOrigin(0, 0);

    // Walls — drawn + collidable + fed to the pathfinder grid.
    const grid: number[][] = [];
    const wallGroup = this.physics.add.staticGroup();
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        const wall = this.isWallEff(c, r);
        grid[r][c] = wall ? 1 : 0;
        if (wall) {
          // Centred origin so the static physics body lines up with the tile.
          const block = this.add.rectangle(c * TILE + TILE / 2, r * TILE + TILE / 2, TILE, TILE, pal.wall);
          wallGroup.add(block);
        }
      }
    }
    this.finder.setGrid(grid);
    this.finder.setAcceptableTiles([0]);

    // Doors + interactables as little markers (unless the scene draws its own).
    if (this.cfg.drawMarkers !== false) {
      for (const d of this.cfg.doors) {
        this.add.rectangle(d.col * TILE, d.row * TILE, TILE, TILE, pal.accent).setOrigin(0, 0).setAlpha(0.9);
      }
    }
    if (this.cfg.drawMarkers !== false) {
      for (const it of this.cfg.interactables) {
        const rect = this.add
          .rectangle(it.col * TILE + 2, it.row * TILE + 2, TILE - 4, TILE - 4, it.icon)
          .setOrigin(0, 0);
        this.interactableRects.set(`${it.col},${it.row}`, rect);
      }
    }

    // Player.
    const sc = this.spawn.spawnCol ?? Math.floor(COLS / 2);
    const sr = this.spawn.spawnRow ?? ROWS - 2;
    this.player = this.physics.add.sprite(sc * TILE + TILE / 2, sr * TILE + TILE / 2, "player");
    this.player.setDepth(10);
    this.player.body?.setSize(8, 6).setOffset(2, 9); // collide at the feet
    this.physics.add.collider(this.player, wallGroup);

    // Input.
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys("W,A,S,D") as typeof this.keys;
    this.input.on("pointerdown", this.onPointer, this);

    // Lighting overlay (auto from local time unless the room forces a mood).
    const tod = this.cfg.tod ?? timeOfDayNow();
    const tint = TINTS[tod];
    this.add
      .rectangle(0, 0, COLS * TILE, ROWS * TILE, tint.color, tint.alpha)
      .setOrigin(0, 0)
      .setDepth(50);

    this.cameras.main.fadeIn(300);
    this.decorate();
    gameBus.emit({ type: "scene:entered", scene: this.scene.key });
  }

  /** Hook for scene-specific extras (e.g. the entrance cat). Default: nothing. */
  protected decorate(): void {}

  private onPointer(pointer: Phaser.Input.Pointer): void {
    if (this.transitioning) return;
    // If an interactive object (e.g. the cat) was clicked, let it handle the tap.
    if (this.input.hitTestPointer(pointer).length) return;
    const col = Math.floor(pointer.worldX / TILE);
    const row = Math.floor(pointer.worldY / TILE);

    // Tapped an interactable within reach → interact; otherwise walk toward it.
    const it = this.cfg.interactables.find((i) => i.col === col && i.row === row);
    if (it) {
      if (this.near(it.col, it.row)) {
        it.onInteract();
        return;
      }
      this.pathTo(this.firstWalkableNear(col, row));
      return;
    }
    this.pathTo({ col, row });
  }

  private firstWalkableNear(col: number, row: number): { col: number; row: number } {
    for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const c = col + dc;
      const r = row + dr;
      if (!this.isWallEff(c, r) && c >= 0 && c < COLS && r >= 0 && r < ROWS) return { col: c, row: r };
    }
    return { col, row };
  }

  private pathTo(target: { col: number; row: number }): void {
    if (target.col < 0 || target.col >= COLS || target.row < 0 || target.row >= ROWS) return;
    if (this.isWallEff(target.col, target.row)) return;
    const fromC = Math.floor(this.player.x / TILE);
    const fromR = Math.floor(this.player.y / TILE);
    this.finder.findPath(fromC, fromR, target.col, target.row, (p) => {
      if (p && p.length > 1) {
        this.path = p.slice(1).map((n) => ({ x: n.x * TILE + TILE / 2, y: n.y * TILE + TILE / 2 }));
      }
    });
    this.finder.calculate();
  }

  private near(col: number, row: number): boolean {
    const dc = Math.abs(this.player.x / TILE - (col + 0.5));
    const dr = Math.abs(this.player.y / TILE - (row + 0.5));
    return dc <= 1.6 && dr <= 1.6;
  }

  update(): void {
    if (this.transitioning) {
      this.player.setVelocity(0, 0);
      return;
    }
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    // Keyboard takes over and cancels any click path.
    let kx = 0;
    let ky = 0;
    if (this.cursors.left.isDown || this.keys.A.isDown) kx -= 1;
    if (this.cursors.right.isDown || this.keys.D.isDown) kx += 1;
    if (this.cursors.up.isDown || this.keys.W.isDown) ky -= 1;
    if (this.cursors.down.isDown || this.keys.S.isDown) ky += 1;

    if (kx !== 0 || ky !== 0) {
      this.path = [];
      const v = new Phaser.Math.Vector2(kx, ky).normalize().scale(SPEED);
      body.setVelocity(v.x, v.y);
    } else if (this.path.length) {
      const next = this.path[0];
      const dx = next.x - this.player.x;
      const dy = next.y - this.player.y;
      if (Math.hypot(dx, dy) < 2) {
        this.path.shift();
        if (!this.path.length) body.setVelocity(0, 0);
      } else {
        const v = new Phaser.Math.Vector2(dx, dy).normalize().scale(SPEED);
        body.setVelocity(v.x, v.y);
      }
    } else {
      body.setVelocity(0, 0);
    }

    // Walk animation + facing.
    if (Math.abs(body.velocity.x) > 1 || Math.abs(body.velocity.y) > 1) {
      if (!this.player.anims.isPlaying) this.player.play("walk");
      if (body.velocity.x < -1) this.player.setFlipX(true);
      else if (body.velocity.x > 1) this.player.setFlipX(false);
    } else {
      this.player.stop();
      this.player.setTexture("player");
    }

    this.updatePrompt();
    this.updateDoorHint();
    this.checkDoors();
  }

  /** Tell React which door the player is standing near (for a localized hint),
   *  with page coordinates so the hint can sit just beside the door. */
  private updateDoorHint(): void {
    const near = this.cfg.doors.find((d) => this.near(d.col, d.row));
    const to = near ? near.to : null;
    if (to === this.lastHint) return;
    this.lastHint = to;
    if (!near) {
      gameBus.emit({ type: "door:hint", to: null });
      return;
    }
    // Anchor just inside the room from the door (above for the bottom door).
    const wx = near.col * TILE + TILE / 2;
    const wy = near.row >= ROWS - 1 ? near.row * TILE - 10 : (near.row + 1) * TILE + 4;
    const b = this.scale.canvasBounds;
    const x = b.x + (wx / BASE_W) * b.width;
    const y = b.y + (wy / BASE_H) * b.height;
    gameBus.emit({ type: "door:hint", to: near.to, x, y });
  }

  /** Floating marker over the nearest in-range interactable. */
  private updatePrompt(): void {
    const inRange = this.cfg.interactables.find((i) => this.near(i.col, i.row));
    if (inRange) {
      const x = inRange.col * TILE + TILE / 2;
      const y = inRange.row * TILE - 4;
      if (!this.prompt) {
        this.prompt = this.add.circle(x, y, 2, 0xffffff).setDepth(40);
      } else {
        this.prompt.setPosition(x, y).setVisible(true);
      }
    } else if (this.prompt) {
      this.prompt.setVisible(false);
    }
  }

  private checkDoors(): void {
    const pc = Math.floor(this.player.x / TILE);
    const pr = Math.floor(this.player.y / TILE);
    const door = this.cfg.doors.find((d) => d.col === pc && d.row === pr);
    if (door) {
      this.transitioning = true;
      gameBus.emit({ type: "door:hint", to: null }); // clear the hint on the way out
      this.cameras.main.fadeOut(250);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(door.to, { spawnCol: door.spawnCol, spawnRow: door.spawnRow });
      });
    }
  }
}
