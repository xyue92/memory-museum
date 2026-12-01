import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

/** On a portrait phone, gently suggest landscape (the scene is 16:9). */
export function OrientationHint() {
  const { t } = useTranslation();
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px) and (orientation: portrait)");
    const update = () => setPortrait(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (!portrait) return null;
  return <div className="rotate-hint">📱 ↻ {t("mobile.rotate")}</div>;
}
