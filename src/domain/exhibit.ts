import { z } from "zod";
import type { ZoneKey } from "../game/config";

export type Visibility = "private" | "museum";
export type ExhibitStatus = "pending" | "published" | "removed";

/** One exhibit record. Media is a URL the UI can render directly: a data URL in
 * the local adapter, a signed Storage URL once Supabase is wired. */
export interface Exhibit {
  id: string;
  museumId: string;
  authorId: string;
  authorName: string; // denormalised for the "由 XX 捐赠" byline
  zone: ZoneKey;
  title: string;
  body: string;
  imageUrl?: string;
  audioUrl?: string;
  context?: string; // for catchphrases: where it was said
  eraYear?: number | null;
  eraDecade?: number | null; // e.g. 1990 → "1990s / 90 年代"
  isApprox: boolean;
  place?: string;
  category?: string;
  tags: string[]; // custom tags
  visibility: Visibility;
  status: ExhibitStatus;
  slotIndex: number | null; // 0..11 on the wall, null = archive only
  createdAt: string;
}

export const MAX_SLOTS = 12;

/** Form schema for an Object · Story exhibit (阁楼旧物房). */
export const objectFormSchema = z.object({
  title: z.string().trim().min(1).max(80),
  body: z.string().trim().max(2000).default(""),
  imageUrl: z.string().optional(),
  eraYear: z.number().int().min(1800).max(2100).nullable().optional(),
  eraDecade: z.number().int().min(1800).max(2100).nullable().optional(),
  isApprox: z.boolean().default(false),
  place: z.string().trim().max(80).optional(),
  category: z.string().trim().max(40).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  visibility: z.enum(["private", "museum"]).default("museum"),
});
export type ObjectFormValues = z.infer<typeof objectFormSchema>;

/** Localised era label from the stored numeric decade/year (docs §8: Intl). */
export function eraLabel(
  e: Pick<Exhibit, "eraYear" | "eraDecade" | "isApprox">,
  locale: string
): string | null {
  const approx = e.isApprox ? (locale.startsWith("zh") ? "约 " : "~") : "";
  if (e.eraYear) return `${approx}${e.eraYear}`;
  if (e.eraDecade) return approx + (locale.startsWith("zh") ? `${e.eraDecade % 100 || 0}0 年代` : `${e.eraDecade}s`);
  return null;
}
