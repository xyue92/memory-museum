// Tiny typed event bus bridging Phaser (game layer) and React (UI overlays).
// The game never touches the database — it emits intents; React reacts.

export type GameEvent =
  | { type: "scene:entered"; scene: string }
  | { type: "exhibit:open"; zone: string; slot: number }
  | { type: "exhibit:add"; zone: string }
  | { type: "fireplace:open" } // flowers / closing ceremony entry
  | { type: "guestbook:open" }
  | { type: "daydream"; on: boolean }
  // React → game: which wall slots are filled, so the scene can light them up.
  | { type: "slots:set"; zone: string; filled: number[] }
  // Game → React: the player is near a door leading to `to` (scene key), or null.
  // x/y are page coordinates (px) to anchor the hint beside the door.
  | { type: "door:hint"; to: string | null; x?: number; y?: number };

type Handler = (e: GameEvent) => void;

class Bus {
  private handlers = new Set<Handler>();
  on(h: Handler): () => void {
    this.handlers.add(h);
    return () => this.handlers.delete(h);
  }
  emit(e: GameEvent): void {
    this.handlers.forEach((h) => h(e));
  }
}

export const gameBus = new Bus();
