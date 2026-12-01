import { useTranslation } from "react-i18next";
import { SUPPORTED_LOCALES, type Locale } from "../i18n";

interface Props {
  listView: boolean;
  onToggleView: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const LOCALE_LABEL: Record<Locale, string> = { en: "EN", "zh-CN": "中文" };

export function TopBar({ listView, onToggleView, muted, onToggleMute }: Props) {
  const { t, i18n } = useTranslation();

  function cycleLocale() {
    const i = SUPPORTED_LOCALES.indexOf(i18n.language as Locale);
    const next = SUPPORTED_LOCALES[(i + 1) % SUPPORTED_LOCALES.length];
    i18n.changeLanguage(next); // persisted to localStorage; profiles.locale once signed in
  }

  return (
    <div className="topbar">
      <button onClick={cycleLocale} title={t("topbar.language")}>
        {LOCALE_LABEL[(i18n.language as Locale) in LOCALE_LABEL ? (i18n.language as Locale) : "en"]}
      </button>
      <button onClick={onToggleView}>
        {listView ? t("topbar.sceneView") : t("topbar.listView")}
      </button>
      <button onClick={onToggleMute}>
        {muted ? t("topbar.unmute") : t("topbar.mute")}
      </button>
    </div>
  );
}
