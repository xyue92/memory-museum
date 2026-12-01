import Phaser from "phaser";

/** Generates placeholder pixel textures (real art comes later, docs §9) then begins. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "boot" });
  }

  create(): void {
    this.makeFigure("player", 0); // idle
    this.makeFigure("player_walk1", 1);
    this.makeFigure("player_walk2", 2);
    this.anims.create({
      key: "walk",
      frames: [{ key: "player_walk1" }, { key: "player" }, { key: "player_walk2" }, { key: "player" }],
      frameRate: 8,
      repeat: -1,
    });
    this.makeCat();
    this.makeLightMask();
    this.scene.start("entrance");
  }

  /** A soft radial mask (white centre → transparent edge) used to erase light
   *  pools out of a darkness overlay, so rooms have lit and unlit areas. */
  private makeLightMask(): void {
    const s = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = s;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.65)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    this.textures.addCanvas("lightmask", canvas);
  }

  /** Draws the little figure. phase 0 = standing, 1 & 2 = the two walk strides. */
  private makeFigure(key: string, phase: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    const px = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      g.fillRect(x, y, w, h);
    };
    const hair = 0x4a3326;
    const skin = 0xe8b98f;
    const shirt = 0x3f7d88;
    const shirtDark = 0x33656e;
    const pants = 0x3a4a63;
    const shoes = 0x2a2320;

    // Hair.
    px(3, 0, 6, 1, hair);
    px(2, 1, 8, 3, hair);
    px(2, 4, 2, 2, hair); // sideburns
    px(8, 4, 2, 2, hair);
    // Face + eyes.
    px(3, 4, 6, 3, skin);
    px(4, 5, 1, 1, 0x2a2320);
    px(7, 5, 1, 1, 0x2a2320);
    px(4, 6, 4, 1, skin);
    // Neck.
    px(5, 7, 2, 1, skin);
    // Shirt + collar + sleeves.
    px(2, 8, 8, 4, shirt);
    px(2, 8, 8, 1, shirtDark); // collar line
    px(1, 9, 1, 3, shirtDark); // left sleeve
    px(10, 9, 1, 3, shirtDark); // right sleeve

    // Hands swing with the stride.
    const lHand = phase === 1 ? 13 : phase === 2 ? 11 : 12;
    const rHand = phase === 1 ? 11 : phase === 2 ? 13 : 12;
    px(1, lHand, 1, 1, skin);
    px(10, rHand, 1, 1, skin);

    // Legs + shoes: one steps while the other lifts.
    const lLeg = phase === 1 ? 3 : phase === 2 ? 2 : 3; // left leg height
    const rLeg = phase === 1 ? 2 : phase === 2 ? 3 : 3; // right leg height
    px(3, 12, 2, lLeg, pants);
    px(7, 12, 2, rLeg, pants);
    px(3, 12 + lLeg, 2, 1, shoes);
    px(7, 12 + rLeg, 2, 1, shoes);

    g.generateTexture(key, 12, 16);
    g.destroy();
  }

  private makeCat(): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xe08a3c); // ginger body
    g.fillRect(1, 4, 11, 5);
    g.fillRect(10, 2, 2, 3); // head
    g.fillStyle(0xc9702c);
    g.fillRect(11, 0, 1, 2); // ear
    g.fillRect(9, 0, 1, 2); // ear
    g.fillStyle(0xe08a3c);
    g.fillRect(0, 5, 2, 2); // tail base
    g.generateTexture("cat", 13, 10);
    g.destroy();
  }
}
