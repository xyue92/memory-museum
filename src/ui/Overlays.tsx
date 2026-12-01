import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { gameBus, type GameEvent } from "../game/bus";
import { useCurrentMuseum, useExhibits, useProfile, useRemoveExhibit } from "../data/hooks";
import type { Exhibit } from "../domain/exhibit";
import { ObjectForm } from "./forms/ObjectForm";
import { ExhibitView } from "./ExhibitView";
import { ArchiveList } from "./ArchiveList";

type Request = { zone: string; slot: number } | null;
type Misc = "guestbook" | "fireplace" | null;

/**
 * Bridges game intents to React UI. Owns the attic (object) exhibit loop and
 * keeps the scene's wall slots lit to match the data. Other zones show a
 * placeholder until their milestones land.
 */
export function Overlays() {
  const { t } = useTranslation();
  const { data: museum } = useCurrentMuseum();
  const { data: profile } = useProfile();
  const { data: objectExhibits = [] } = useExhibits(museum?.id, "object");
  const remove = useRemoveExhibit(museum?.id, "object");

  const [request, setRequest] = useState<Request>(null);
  const [editing, setEditing] = useState<Exhibit | null>(null);
  const [viewing, setViewing] = useState<Exhibit | null>(null);
  const [misc, setMisc] = useState<Misc>(null);
  const [daydream, setDaydream] = useState(false);

  // Latest filled slots, so we can re-answer a scene that just mounted.
  const filledRef = useRef<number[]>([]);
  useEffect(() => {
    filledRef.current = objectExhibits.filter((e) => e.slotIndex != null).map((e) => e.slotIndex as number);
    gameBus.emit({ type: "slots:set", zone: "object", filled: filledRef.current });
  }, [objectExhibits]);

  useEffect(() => {
    return gameBus.on((e: GameEvent) => {
      switch (e.type) {
        case "exhibit:open":
          setEditing(null);
          setRequest({ zone: e.zone, slot: e.slot });
          break;
        case "guestbook:open":
          setMisc("guestbook");
          break;
        case "fireplace:open":
          setMisc("fireplace");
          break;
        case "daydream":
          setDaydream(e.on);
          break;
        case "scene:entered":
          if (e.scene === "zone:object") {
            gameBus.emit({ type: "slots:set", zone: "object", filled: filledRef.current });
          }
          break;
      }
    });
  }, []);

  function close() {
    setRequest(null);
    setEditing(null);
    setViewing(null);
    setMisc(null);
  }

  function onDelete(ex: Exhibit) {
    if (!window.confirm(t("exhibit.confirmDelete"))) return;
    remove.mutate(ex.id, { onSuccess: close });
  }

  const canEdit = (ex: Exhibit) =>
    !!profile && (ex.authorId === profile.id || museum?.ownerId === profile.id);

  // Resolve what the open modal should show.
  let content: ReactNode = null;
  if (editing && museum) {
    content = <ObjectForm museumId={museum.id} initial={editing} onDone={close} />;
  } else if (viewing) {
    content = <ExhibitView exhibit={viewing} canEdit={canEdit(viewing)} onEdit={() => setEditing(viewing)} onDelete={() => onDelete(viewing)} />;
  } else if (request && museum) {
    if (request.zone !== "object") {
      content = (
        <>
          <h2>{t(`zones.${request.zone}`)}</h2>
          <p className="muted">{t("exhibit.comingSoon")}</p>
          <button className="ghost" onClick={close}>{t("common.close")}</button>
        </>
      );
    } else if (request.slot < 0) {
      content = <ArchiveList exhibits={objectExhibits} onOpen={(e) => setViewing(e)} />;
    } else {
      const ex = objectExhibits.find((e) => e.slotIndex === request.slot);
      content = ex ? (
        <ExhibitView exhibit={ex} canEdit={canEdit(ex)} onEdit={() => setEditing(ex)} onDelete={() => onDelete(ex)} />
      ) : (
        <ObjectForm museumId={museum.id} onDone={close} />
      );
    }
  } else if (misc === "guestbook") {
    content = (<><h2>{t("halls.main")}</h2><p className="muted">{t("exhibit.comingSoon")}</p><button className="ghost" onClick={close}>{t("common.close")}</button></>);
  } else if (misc === "fireplace") {
    content = (<><h2>{t("closing.ask")}</h2><p className="muted">{t("exhibit.comingSoon")}</p><button className="ghost" onClick={close}>{t("common.close")}</button></>);
  }

  return (
    <>
      {daydream && <div className="daydream-veil" onClick={() => setDaydream(false)} />}
      {content && (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal" onClick={(ev) => ev.stopPropagation()}>{content}</div>
        </div>
      )}
    </>
  );
}
