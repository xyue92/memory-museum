import type { ZoneKey } from "../game/config";
import { MAX_SLOTS, type Exhibit } from "../domain/exhibit";
import type { CreateExhibitInput, Museum, Profile, Repo } from "./types";

// Local-first adapter: localStorage-backed, so the full attic loop is playable
// before Supabase exists. Media is stored inline as compressed data URLs.
const K_PROFILE = "mm.local.profile";
const K_MUSEUM = "mm.local.museum";
const K_EXHIBITS = "mm.local.exhibits";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}
const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`);

export class LocalRepo implements Repo {
  async currentProfile(): Promise<Profile> {
    let p = read<Profile | null>(K_PROFILE, null);
    if (!p) {
      p = { id: "local-me", nickname: "我 · Me" };
      write(K_PROFILE, p);
    }
    return p;
  }

  async getCurrentMuseum(): Promise<Museum> {
    let m = read<Museum | null>(K_MUSEUM, null);
    if (!m) {
      m = {
        id: uid(),
        ownerId: "local-me",
        name: "My Museum",
        relation: "other",
        tagline: "",
        status: "open",
        createdAt: new Date().toISOString(),
      };
      write(K_MUSEUM, m);
    }
    return m;
  }

  private all(): Exhibit[] {
    return read<Exhibit[]>(K_EXHIBITS, []);
  }
  private saveAll(list: Exhibit[]): void {
    write(K_EXHIBITS, list);
  }

  async listExhibits(museumId: string, zone: ZoneKey): Promise<Exhibit[]> {
    return this.all()
      .filter((e) => e.museumId === museumId && e.zone === zone && e.status !== "removed")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  private firstFreeSlot(museumId: string, zone: ZoneKey): number | null {
    const used = new Set(
      this.all()
        .filter((e) => e.museumId === museumId && e.zone === zone && e.status !== "removed" && e.slotIndex != null)
        .map((e) => e.slotIndex)
    );
    for (let i = 0; i < MAX_SLOTS; i++) if (!used.has(i)) return i;
    return null; // wall full → archive only
  }

  async createExhibit(input: CreateExhibitInput): Promise<Exhibit> {
    const profile = await this.currentProfile();
    const exhibit: Exhibit = {
      id: uid(),
      authorId: profile.id,
      authorName: profile.nickname,
      status: "published", // owner (local) auto-publishes
      slotIndex: this.firstFreeSlot(input.museumId, input.zone),
      createdAt: new Date().toISOString(),
      ...input,
      eraYear: input.eraYear ?? null,
      eraDecade: input.eraDecade ?? null,
    };
    const list = this.all();
    list.push(exhibit);
    this.saveAll(list);
    return exhibit;
  }

  async updateExhibit(id: string, patch: Partial<CreateExhibitInput>): Promise<Exhibit> {
    const list = this.all();
    const i = list.findIndex((e) => e.id === id);
    if (i < 0) throw new Error("exhibit_not_found");
    list[i] = { ...list[i], ...patch };
    this.saveAll(list);
    return list[i];
  }

  async removeExhibit(id: string): Promise<void> {
    this.saveAll(this.all().filter((e) => e.id !== id));
  }
}
