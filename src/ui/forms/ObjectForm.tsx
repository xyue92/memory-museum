import { useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { objectFormSchema } from "../../domain/exhibit";
import type { Exhibit } from "../../domain/exhibit";
import { compressImage } from "../../lib/image";
import { useCreateExhibit, useUpdateExhibit } from "../../data/hooks";

interface Props {
  museumId: string;
  initial?: Exhibit; // present → edit mode
  onDone: () => void;
}

/** Add / edit an Object · Story exhibit (阁楼旧物房). Plain HTML overlay (docs §8). */
export function ObjectForm({ museumId, initial, onDone }: Props) {
  const { t } = useTranslation();
  const create = useCreateExhibit(museumId, "object");
  const update = useUpdateExhibit(museumId, "object");

  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [imageUrl, setImageUrl] = useState<string | undefined>(initial?.imageUrl);
  const [eraYear, setEraYear] = useState<string>(initial?.eraYear ? String(initial.eraYear) : "");
  const [eraDecade, setEraDecade] = useState<string>(initial?.eraDecade ? String(initial.eraDecade) : "");
  const [isApprox, setIsApprox] = useState(initial?.isApprox ?? false);
  const [place, setPlace] = useState(initial?.place ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [visibility, setVisibility] = useState<"private" | "museum">(initial?.visibility ?? "museum");
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPickImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const { dataUrl } = await compressImage(file);
      setImageUrl(dataUrl);
    } finally {
      setCompressing(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = objectFormSchema.safeParse({
      title,
      body,
      imageUrl,
      eraYear: eraYear ? Number(eraYear) : null,
      eraDecade: eraDecade ? Number(eraDecade) : null,
      isApprox,
      place: place || undefined,
      category: category || undefined,
      tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
      visibility,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t("form.saveError"));
      return;
    }
    try {
      if (initial) await update.mutateAsync({ id: initial.id, patch: parsed.data });
      else await create.mutateAsync(parsed.data);
      onDone();
    } catch {
      setError(t("form.saveError"));
    }
  }

  const busy = create.isPending || update.isPending || compressing;

  return (
    <form className="form" onSubmit={onSubmit}>
      <h2>{initial ? t("exhibit.edit") : t("form.newObject")}</h2>

      <label>
        {t("form.title")}
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("form.titlePlaceholder")} autoFocus />
      </label>

      <label>
        {t("form.story")}
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder={t("form.storyPlaceholder")} />
      </label>

      <label>
        {t("form.image")}
        <input type="file" accept="image/*" onChange={onPickImage} />
      </label>
      {compressing && <p className="muted">{t("form.compressing")}</p>}
      {imageUrl && <img className="form-preview" src={imageUrl} alt="" />}

      <div className="row">
        <label>
          {t("form.year")}
          <input inputMode="numeric" value={eraYear} onChange={(e) => setEraYear(e.target.value.replace(/\D/g, ""))} placeholder="1998" />
        </label>
        <label>
          {t("form.decade")}
          <input inputMode="numeric" value={eraDecade} onChange={(e) => setEraDecade(e.target.value.replace(/\D/g, ""))} placeholder="1990" />
        </label>
        <label className="check">
          <input type="checkbox" checked={isApprox} onChange={(e) => setIsApprox(e.target.checked)} />
          {t("form.approx")}
        </label>
      </div>

      <div className="row">
        <label>
          {t("form.place")}
          <input value={place} onChange={(e) => setPlace(e.target.value)} />
        </label>
        <label>
          {t("form.category")}
          <input value={category} onChange={(e) => setCategory(e.target.value)} />
        </label>
      </div>

      <label>
        {t("form.tags")}
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder={t("form.tagsHint")} />
      </label>

      <fieldset className="vis">
        <legend>{t("form.visibility")}</legend>
        <label className="check">
          <input type="radio" checked={visibility === "museum"} onChange={() => setVisibility("museum")} />
          {t("form.visMuseum")}
        </label>
        <label className="check">
          <input type="radio" checked={visibility === "private"} onChange={() => setVisibility("private")} />
          {t("form.visPrivate")}
        </label>
      </fieldset>

      <p className="consent">{t("consent.notice")}</p>
      {error && <p className="error">{error}</p>}

      <div className="actions">
        <button type="button" className="ghost" onClick={onDone} disabled={busy}>
          {t("common.cancel")}
        </button>
        <button type="submit" className="primary" disabled={busy || !title.trim()}>
          {t("common.save")}
        </button>
      </div>
    </form>
  );
}
