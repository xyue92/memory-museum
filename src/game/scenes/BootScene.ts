import Phaser from "phaser";

/** Generates placeholder pixel textures (real art comes later, docs §9) then begins. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "boot" });
  }

  create(): void {
    this.makePlayer();
    this.makeCat();
    this.scene.start("entrance");
  }

  private makePlayer(): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x3b4a6b); // coat
    g.fillRect(2, 6, 6, 7);
    g.fillStyle(0xe8c49a); // head
    g.fillRect(3, 1, 4, 4);
    g.fillStyle(0x2a2320); // hair
    g.fillRect(3, 0, 4, 2);
    g.fillStyle(0x2a2a2a); // feet
    g.fillRect(2, 13, 2, 1);
    g.fillRect(6, 13, 2, 1);
    g.generateTexture("player", 10, 14);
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
