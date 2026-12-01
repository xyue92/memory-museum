// Minimal types for easystarjs (ships no bundled types).
declare module "easystarjs" {
  class EasyStarJS {
    setGrid(grid: number[][]): void;
    setAcceptableTiles(tiles: number[]): void;
    enableDiagonals(): void;
    disableCornerCutting(): void;
    findPath(
      startX: number,
      startY: number,
      endX: number,
      endY: number,
      callback: (path: { x: number; y: number }[] | null) => void
    ): void;
    calculate(): void;
  }
  const EasyStar: { js: typeof EasyStarJS };
  export default EasyStar;
}
