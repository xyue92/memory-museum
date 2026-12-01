import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { gameBus, type GameEvent } from "../game/bus";

type Modal =
  | { kind: "exhibit"; zone: string; slot: number }
  | { kind: "guestbook" }
  | { kind: "fireplace" }
  | null;

/**
 * React overlays driven by game-layer intents. Forms are plain HTML (docs §8:
 * "表单用 HTML 浮层，不用像素 UI"). This scaffold shows placeholder panels — the
 * real add/edit forms land with the exhibit CRUD milestone.
 */
export function Overlays() {
  const { t } = useTranslation();
  const [modal, setModal] = useState<Modal>(null);
  const [daydream, setDaydream] = useState(false);

  useEffect(() => {
    return gameBus.on((e: GameEvent) => {
      switch (e.type) {
        case "exhibit:open":
          setModal({ kind: "exhibit", zone: e.zone, slot: e.slot });
          break;
        case "guestbook:open":
          setModal({ kind: "guestbook" });
          break;
        case "fireplace:open":
          setModal({ kind: "fireplace" });
          break;
        case "daydream":
          setDaydream(e.on);
          break;
      }
    });
  }, []);

  return (
    <>
      {daydream && <div className="daydream-veil" onClick={() => setDaydream(false)} />}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(ev) => ev.stopPropagation()}>
            {modal.kind === "exhibit" && (
              <>
                <h2>{t(`zones.${modal.zone}`)}</h2>
                <p className="muted">
                  {modal.slot < 0 ? t("exhibit.empty") : `slot #${modal.slot}`}
                </p>
                <p className="consent">{t("consent.notice")}</p>
                <button className="primary">{t("exhibit.add")}</button>
              </>
            )}
            {modal.kind === "guestbook" && <h2>{t("halls.main")}</h2>}
            {modal.kind === "fireplace" && <h2>{t("closing.ask")}</h2>}
            <button className="ghost" onClick={() => setModal(null)}>
              {t("common.close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
