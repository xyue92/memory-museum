import { useTranslation } from "react-i18next";
import { ZONE_KEYS } from "../game/config";

/**
 * Accessibility / low-end fallback (docs §4, §10.8): browse and add exhibits as a
 * plain page, no game canvas. Wired to data with the exhibit milestone.
 */
export function ListView() {
  const { t } = useTranslation();
  return (
    <div className="listview">
      <h1>{t("halls.main")}</h1>
      {ZONE_KEYS.map((z) => (
        <section key={z}>
          <h2>{t(`halls.${z}`)}</h2>
          <p className="muted">{t("exhibit.empty")}</p>
        </section>
      ))}
    </div>
  );
}
