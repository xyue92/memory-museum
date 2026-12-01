import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ZoneKey } from "../game/config";
import { getRepo } from ".";
import type { CreateExhibitInput } from "./types";

export function useCurrentMuseum() {
  return useQuery({ queryKey: ["museum"], queryFn: () => getRepo().getCurrentMuseum() });
}

export function useProfile() {
  return useQuery({ queryKey: ["profile"], queryFn: () => getRepo().currentProfile() });
}

export function useExhibits(museumId: string | undefined, zone: ZoneKey) {
  return useQuery({
    queryKey: ["exhibits", museumId, zone],
    queryFn: () => getRepo().listExhibits(museumId!, zone),
    enabled: !!museumId,
  });
}

export function useCreateExhibit(museumId: string | undefined, zone: ZoneKey) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<CreateExhibitInput, "museumId" | "zone">) =>
      getRepo().createExhibit({ ...input, museumId: museumId!, zone }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["exhibits", museumId, zone] }),
  });
}

export function useUpdateExhibit(museumId: string | undefined, zone: ZoneKey) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<CreateExhibitInput> }) =>
      getRepo().updateExhibit(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["exhibits", museumId, zone] }),
  });
}

export function useRemoveExhibit(museumId: string | undefined, zone: ZoneKey) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getRepo().removeExhibit(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["exhibits", museumId, zone] }),
  });
}
