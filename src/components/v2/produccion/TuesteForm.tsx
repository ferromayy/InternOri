"use client";

import { draftToApiBody } from "@/lib/v2/produccion/validate";
import type { TuesteListItem } from "@/lib/v2/produccion/list-types";
import { EMPTY_TUESTE, kgToGr, MAX_TUESTE_ALOG_FILES, type LoteVerdeDisponible, type TuesteDraft } from "@/lib/v2/produccion/types";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { FormField, FormSection } from "../registro-egresos/ui/FormField";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  sectionTitleClass,
  selectClass,
} from "../registro-egresos/ui/form-styles";

type Props = {
  onSaved: () => void;
  editingItem?: TuesteListItem | null;
  onCancelEdit?: () => void;
};

function alogFileKey(file: File) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

function itemToDraft(item: TuesteListItem): TuesteDraft {
  return {
    egreso_id: item.egreso_id,
    fecha_tueste: item.fecha_tueste,
    perfil: item.perfil,
    kg_verde_tostado_gr: String(kgToGr(item.kg_verde_entrada)),
    kg_despues_tostar_gr: String(kgToGr(item.kg_tostado_salida)),
    detalle: item.notas ?? "",
    temperatura_dia: item.temperatura_dia != null ? String(item.temperatura_dia) : "",
  };
}

export function TuesteForm({ onSaved, editingItem = null, onCancelEdit }: Props) {
  const isEdit = Boolean(editingItem);
  const alogInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<TuesteDraft>(
    editingItem ? itemToDraft(editingItem) : EMPTY_TUESTE,
  );
  const [alogFiles, setAlogFiles] = useState<File[]>([]);
  const [lotes, setLotes] = useState<LoteVerdeDisponible[]>([]);
  const [loadingLotes, setLoadingLotes] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function loadLotes() {
    setLoadingLotes(true);
    fetch("/api/v2/produccion/lotes-verde")
      .then((res) => res.json())
      .then((data) => {
        setLotes(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => setLotes([]))
      .finally(() => setLoadingLotes(false));
  }

  useEffect(() => {
    loadLotes();
  }, []);

  useEffect(() => {
    if (editingItem) {
      setForm(itemToDraft(editingItem));
      setAlogFiles([]);
      setError(null);
      setSuccess(null);
    } else {
      setForm(EMPTY_TUESTE);
    }
  }, [editingItem]);

  const loteSeleccionado = useMemo(
    () => lotes.find((l) => l.egreso_id === form.egreso_id),
    [lotes, form.egreso_id],
  );

  function patch<K extends keyof TuesteDraft>(key: K, val: TuesteDraft[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
    setError(null);
    setSuccess(null);
  }

  function onFilesChange(files: FileList | null) {
    if (!files || files.length === 0) return;

    const incoming = Array.from(files).filter((f) => f.name.toLowerCase().endsWith(".alog"));
    if (incoming.length === 0) {
      setError("Solo se permiten archivos .alog");
      return;
    }

    setAlogFiles((prev) => {
      const seen = new Set(prev.map(alogFileKey));
      const merged = [...prev];
      for (const file of incoming) {
        const key = alogFileKey(file);
        if (seen.has(key)) continue;
        if (merged.length >= MAX_TUESTE_ALOG_FILES) break;
        seen.add(key);
        merged.push(file);
      }
      return merged;
    });
    setError(null);

    if (alogInputRef.current) alogInputRef.current.value = "";
  }

  function removeAlogFile(key: string) {
    setAlogFiles((prev) => prev.filter((f) => alogFileKey(f) !== key));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(
        isEdit ? `/api/v2/produccion/tueste/${editingItem!.id}` : "/api/v2/produccion/tueste",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draftToApiBody(form)),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "Error al guardar"));
        return;
      }

      const selected = alogFiles;
      const ref = loteSeleccionado?.lote_interno ?? "";
      const tuesteId = isEdit ? editingItem!.id : data.id;
      setForm(EMPTY_TUESTE);
      setAlogFiles([]);
      setSuccess(
        isEdit
          ? `Tueste ${data.codigo ?? editingItem!.codigo} actualizado`
          : `Tueste ${data.codigo} registrado${ref ? ` · lote ${ref}` : ""} · merma ${Number(data.merma_gr).toFixed(2)} g`,
      );
      loadLotes();

      if (!isEdit && selected.length > 0 && tuesteId) {
        setUploading(true);
        const fd = new FormData();
        for (const f of selected) fd.append("files", f);
        const upRes = await fetch(`/api/v2/produccion/tueste/${tuesteId}/alog`, {
          method: "POST",
          body: fd,
        });
        const upData = await upRes.json();
        if (!upRes.ok) {
          setError(upData.hint ? `${upData.error}. ${upData.hint}` : (upData.error ?? "Falló la carga de .alog"));
        } else {
          setSuccess((prev) =>
            prev
              ? `${prev} · ${selected.length} archivo(s) .alog cargado(s)`
              : `${selected.length} archivo(s) .alog cargado(s)`,
          );
        }
      }

      onSaved();
    } catch {
      setError(isEdit ? "Error de red al actualizar el tueste." : "Error de red al registrar el tueste.");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`${cardClass} space-y-6`}>
      <div>
        <p className={sectionTitleClass}>{isEdit ? "Edición" : "Registro"}</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          {isEdit ? `Editar tueste ${editingItem!.codigo}` : "Nuevo tueste"}
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {isEdit
            ? "No podés bajar el tostado por debajo de lo ya fraccionado."
            : "Elegí un lote con stock disponible. La merma se calcula: verde a tostar − después de tostar."}
        </p>
      </div>

      <FormSection title="Tueste">
        <FormField label="ID (café verde)" id="egreso-id" required className="sm:col-span-2">
          <select
            id="egreso-id"
            value={form.egreso_id}
            onChange={(e) => patch("egreso_id", e.target.value)}
            disabled={loadingLotes}
            className={selectClass}
          >
            <option value="">
              {loadingLotes ? "Cargando lotes…" : "Seleccionar lote de café verde"}
            </option>
            {lotes.map((lote) => (
              <option key={lote.egreso_id} value={lote.egreso_id}>
                {lote.lote_interno} — {lote.variedad} ({kgToGr(lote.kg_disponible).toFixed(0)} g disp.)
              </option>
            ))}
          </select>
        </FormField>

        {loteSeleccionado ? (
          <p className="sm:col-span-2 text-xs text-zinc-500 dark:text-zinc-400">
            {[
              loteSeleccionado.origen,
              loteSeleccionado.productor?.trim() || null,
              `iniciales ${kgToGr(loteSeleccionado.kilos_recibidos).toFixed(0)} g`,
              `ya tostados ${kgToGr(loteSeleccionado.kg_tostado_acumulado).toFixed(0)} g`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : null}

        {!loadingLotes && lotes.length === 0 ? (
          <p className="sm:col-span-2 text-xs text-amber-700 dark:text-amber-400">
            No hay lotes con gramos disponibles. Registrá un egreso de grano verde en el libro de
            egresos.
          </p>
        ) : null}

        <FormField label="Fecha de tueste" id="fecha-tueste" required>
          <input
            id="fecha-tueste"
            type="date"
            value={form.fecha_tueste}
            onChange={(e) => patch("fecha_tueste", e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Perfil" id="perfil" required>
          <input
            id="perfil"
            value={form.perfil}
            onChange={(e) => patch("perfil", e.target.value)}
            placeholder="Ej: Espresso, Filtrado"
            className={inputClass}
          />
        </FormField>

        <FormField label="Kg verde a tostar (gr)" id="kg-verde" required>
          <input
            id="kg-verde"
            type="number"
            min="0.01"
            step="0.01"
            value={form.kg_verde_tostado_gr}
            onChange={(e) => patch("kg_verde_tostado_gr", e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Kg después de tostar (gr)" id="kg-tostado" required>
          <input
            id="kg-tostado"
            type="number"
            min="0.01"
            step="0.01"
            value={form.kg_despues_tostar_gr}
            onChange={(e) => patch("kg_despues_tostar_gr", e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Temperatura del día (°C)" id="temperatura-dia">
          <input
            id="temperatura-dia"
            type="number"
            step="0.1"
            value={form.temperatura_dia}
            onChange={(e) => patch("temperatura_dia", e.target.value)}
            placeholder="Ej: 18.5"
            className={inputClass}
          />
        </FormField>

        <FormField label="Detalle (opcional)" id="detalle">
          <input
            id="detalle"
            value={form.detalle}
            onChange={(e) => patch("detalle", e.target.value)}
            placeholder="Ej: Horno, lote de tueste, observaciones…"
            className={inputClass}
          />
        </FormField>

        <div className="sm:col-span-2">
          <label htmlFor="alog-files" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Archivos .alog (1 a {MAX_TUESTE_ALOG_FILES})
          </label>
          <input
            ref={alogInputRef}
            id="alog-files"
            type="file"
            accept=".alog"
            multiple
            className="hidden"
            onChange={(e) => onFilesChange(e.target.files)}
          />
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-600 dark:hover:bg-zinc-800"
              disabled={alogFiles.length >= MAX_TUESTE_ALOG_FILES}
              onClick={() => alogInputRef.current?.click()}
            >
              {alogFiles.length === 0 ? "Elegir archivos .alog" : "Agregar más .alog"}
            </button>
            {alogFiles.length > 0 ? (
              <span className="text-xs text-zinc-600 dark:text-zinc-400">
                {alogFiles.length} de {MAX_TUESTE_ALOG_FILES} seleccionado(s)
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Se suben después de guardar el tueste. Podés ir agregando de a uno o varios; máximo{" "}
            {MAX_TUESTE_ALOG_FILES} archivos .alog.
          </p>
          {alogFiles.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {alogFiles.map((file) => {
                const key = alogFileKey(file);
                return (
                  <li
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs dark:border-zinc-700"
                  >
                    <span className="truncate text-zinc-700 dark:text-zinc-300">{file.name}</span>
                    <button
                      type="button"
                      className="shrink-0 text-red-600 hover:underline dark:text-red-400"
                      onClick={() => removeAlogFile(key)}
                    >
                      Quitar
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </FormSection>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
          {success}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2 border-t border-zinc-200 pt-5 dark:border-zinc-800">
        {isEdit && onCancelEdit ? (
          <button type="button" onClick={onCancelEdit} className={btnSecondary}>
            Cancelar
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting || uploading || loadingLotes || (!isEdit && lotes.length === 0)}
          className={btnPrimary}
        >
          {submitting || uploading
            ? "Guardando…"
            : isEdit
              ? "Guardar cambios"
              : "Registrar café tostado"}
        </button>
      </div>
    </form>
  );
}
