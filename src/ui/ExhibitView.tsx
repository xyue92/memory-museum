import { useTranslation } from "react-i18next";
import { eraLabel, type Exhibit } from "../domain/exhibit";

interface Props {
  exhibit: Exhibit;
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function ExhibitView({ exhibit, canEdit, onEdit, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  const era = eraLabel(exhibit, i18n.language);

  return (
    <div className="exhibit">
      {exhibit.imageUrl && <img className="exhibit-img" src={exhibit.imageUrl} alt="" />}
      <h2>{exhibit.title}</h2>
      {exhibit.body && <p className="exhibit-body">{exhibit.body}</p>}

      <div className="chips">
        {era && <span className="chip">{era}</span>}
        {exhibit.place && <span className="chip">{exhibit.place}</span>}
        {exhibit.category && <span className="chip">{exhibit.category}</span>}
        {exhibit.tags.map((tag) => (
          <span key={tag} className="chip">#{tag}</span>
        ))}
      </div>

      <p className="byline">{t("exhibit.donatedBy", { name: exhibit.authorName })}</p>

      {canEdit && (
        <div className="actions">
          <button className="ghost" onClick={onEdit}>{t("exhibit.edit")}</button>
          <button className="danger" onClick={onDelete}>{t("exhibit.delete")}</button>
        </div>
      )}
    </div>
  );
}
