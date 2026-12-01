import { hasSupabase } from "../lib/supabase";
import { LocalRepo } from "./local";
import type { Repo } from "./types";

// Local adapter for now. The Supabase adapter arrives with the auth/museum
// milestone; once it exists this becomes: hasSupabase ? supabaseRepo : localRepo.
let repo: Repo = new LocalRepo();

export function getRepo(): Repo {
  return repo;
}

/** Test/seam hook for swapping the adapter later. */
export function setRepo(r: Repo): void {
  repo = r;
}

export const usingLocalRepo = !hasSupabase;
