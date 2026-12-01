import type { ZoneKey } from "../game/config";
import type { Exhibit, Visibility } from "../domain/exhibit";

export type Relation = "family" | "friend" | "ex" | "other";

export interface Profile {
  id: string;
  nickname: string;
}

export interface Museum {
  id: string;
  ownerId: string;
  name: string;
  relation: Relation;
  tagline: string;
  status: "open" | "sealed";
  createdAt: string;
}

export interface CreateExhibitInput {
  museumId: string;
  zone: ZoneKey;
  title: string;
  body: string;
  imageUrl?: string;
  eraYear?: number | null;
  eraDecade?: number | null;
  isApprox: boolean;
  place?: string;
  category?: string;
  tags: string[];
  visibility: Visibility;
}

/** Storage-agnostic data access. Local adapter now; Supabase adapter later —
 *  the UI only ever sees this interface. */
export interface Repo {
  currentProfile(): Promise<Profile>;
  getCurrentMuseum(): Promise<Museum>;
  listExhibits(museumId: string, zone: ZoneKey): Promise<Exhibit[]>;
  createExhibit(input: CreateExhibitInput): Promise<Exhibit>;
  updateExhibit(id: string, patch: Partial<CreateExhibitInput>): Promise<Exhibit>;
  removeExhibit(id: string): Promise<void>;
}
