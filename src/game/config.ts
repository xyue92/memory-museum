// Shared pixel-scene constants (docs §4).

export const BASE_W = 320;
export const BASE_H = 180;
export const TILE = 16;
export const COLS = 20; // 320 / 16
export const ROWS = 11; // 176px, centred in the 180 frame

export type ZoneKey = "object" | "catchphrase" | "sound" | "letter";
export const ZONE_KEYS: ZoneKey[] = ["object", "catchphrase", "sound", "letter"];

/** Time-of-day lighting (docs §4/§5). Auto from local time, manually previewable. */
export type TimeOfDay = "day" | "dusk" | "night";

export function timeOfDayNow(d = new Date()): TimeOfDay {
  const h = d.getHours();
  if (h >= 7 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

/** A translucent overlay colour (0xAARRGGBB-ish via {color, alpha}) per scene mood. */
export const TINTS: Record<TimeOfDay, { color: number; alpha: number }> = {
  day: { color: 0xfff3d6, alpha: 0.05 },
  dusk: { color: 0xff9a5c, alpha: 0.18 },
  night: { color: 0x1a2342, alpha: 0.4 },
};

/** Base palette per room — floor / wall / accent. Sub-halls recolour one tileset. */
export const ROOM_PALETTE: Record<string, { floor: number; wall: number; accent: number }> = {
  entrance: { floor: 0x6d5844, wall: 0x3c2f26, accent: 0xe0a85a },
  main: { floor: 0x8a6a4a, wall: 0x4a382a, accent: 0xe8b765 }, // warm-light living room
  object: { floor: 0x7a5a38, wall: 0x45321f, accent: 0xd79a3e }, // attic amber
  catchphrase: { floor: 0x8fae8a, wall: 0x5c7a56, accent: 0xf2e6a8 }, // mint / cream, brightest
  sound: { floor: 0x2e2a4a, wall: 0x1d1a33, accent: 0xff8a4c }, // deep blue / purple / orange
  letter: { floor: 0x1f2a3a, wall: 0x141c28, accent: 0xaecbe0 }, // darkest, moon-white
};
