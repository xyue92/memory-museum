import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { eraLabel, type Exhibit } from "../domain/exhibit";

interface Props {
  exhibits: Exhibit[];
  onOpen: (e: Exhibit) => void;
}

/** The archive cabinet (收纳架/档案柜): browse everything, filter by tag (docs §4). */
export function ArchiveList({ exhibits, onOpen }: Props) {
  const { t, i18n } = useTranslation();
  const [tag, setTag] = useState("");

  const allTags = useMemo(() => {
    const s = new Set<string>();
    exhibits.forEach((e) => e.tags.forEach((x) => s.add(x)));
    return [...s].sort();
  }, [exhibits]);

  const shown = tag ? exhibits.filter((e) => e.tags.includes(tag)) : exhibits;

  return (
    <div className="archive">
      <div className="archive-head">
        <h2>{t("archive.title")}</h2>
        {allTags.length > 0 && (
          <label className="filter">
            {t("archive.filter")}
            <select value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">{t("archive.all")}</option>
              {allTags.map((x) => (
                <option key={x} value={x}>#{x}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="muted">{t("exhibit.empty")}</p>
      ) : (
        <ul className="archive-list">
          {shown.map((e) => {
            const era = eraLabel(e, i18n.language);
            return (
              <li key={e.id}>
                <button onClick={() => onOpen(e)}>
                  {e.imageUrl ? <img src={e.imageUrl} alt="" /> : <span className="thumb-blank" />}
                  <span className="meta">
                    <strong>{e.title || "—"}</strong>
                    {era && <em>{era}</em>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
