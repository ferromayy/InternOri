"use client";

import { etapaCantidadAGramos } from "@/lib/v2/registro-egresos/cafe-verde-units";
import { CERTIFICADOS_CAFE, PROCESOS_CAFE } from "@/lib/v2/registro-egresos/catalogos";
import type { EtapaGeneral } from "@/lib/v2/registro-egresos/types";
import { FormEvent, useState } from "react";
import { FormField, FormSection } from "../ui/FormField";
import {
  btnPrimary,
  cardClass,
  inputClass,
  sectionTitleClass,
  selectClass,
  textareaClass,
} from "../ui/form-styles";

export type CafeVerdeDetalle = {
  lote_interno: string;
  origen: string;
  region: string;
  productor: string;
  finca: string;
  variedad: string;
  proceso: string;
  cosecha: string;
  altitud_msnm: string;
  humedad_pct: string;
  actividad_agua: string;
  densidad_g_l: string;
  puntaje_sca: string;
  kilos_recibidos: string;
  proveedor: string;
  importador: string;
  fecha_compra: string;
  numero_factura: string;
  certificados: string[];
  notas_calidad: string;
  notas_trazabilidad: string;
};

const empty: CafeVerdeDetalle = {
  lote_interno: "",
  origen: "",
  region: "",
  productor: "",
  finca: "",
  variedad: "",
  proceso: "",
  cosecha: "",
  altitud_msnm: "",
  humedad_pct: "",
  actividad_agua: "",
  densidad_g_l: "",
  puntaje_sca: "",
  kilos_recibidos: "",
  proveedor: "",
  importador: "",
  fecha_compra: "",
  numero_factura: "",
  certificados: [],
  notas_calidad: "",
  notas_trazabilidad: "",
};

type Props = {
  general: EtapaGeneral;
  onSubmit: (detalle: CafeVerdeDetalle & { fotos: File[] }) => void;
  submitting?: boolean;
  initialDetalle?: Partial<CafeVerdeDetalle>;
};

export function CafeVerdeEgresoForm({ general, onSubmit, submitting, initialDetalle }: Props) {
  const [form, setForm] = useState<CafeVerdeDetalle>(() => ({
    ...empty,
    ...initialDetalle,
    kilos_recibidos: initialDetalle?.kilos_recibidos?.trim()
      ? initialDetalle.kilos_recibidos
      : etapaCantidadAGramos(general.cantidad, general.unidadMedida) || "",
    certificados: Array.isArray(initialDetalle?.certificados)
      ? initialDetalle.certificados
      : empty.certificados,
  }));
  const [fotos, setFotos] = useState<File[]>([]);

  function patch<K extends keyof CafeVerdeDetalle>(key: K, value: CafeVerdeDetalle[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleCertificado(cert: string) {
    setForm((prev) => {
      const has = prev.certificados.includes(cert);
      return {
        ...prev,
        certificados: has
          ? prev.certificados.filter((c) => c !== cert)
          : [...prev.certificados, cert],
      };
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({ ...form, fotos });
  }

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-8`}>
      <div>
        <p className={sectionTitleClass}>Etapa 3 · Café verde</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Trazabilidad completa del lote
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Registro histórico del lote para auditoría, cata y trazabilidad productiva. Los datos de
          etapa 1 ya quedaron vinculados: {general.descripcion || "—"}.
        </p>
      </div>

      <FormSection
        title="Identificación"
        description="Códigos internos y referencia comercial del ingreso."
      >
        <FormField label="Lote interno" id="lote-interno" required>
          <input
            id="lote-interno"
            required
            value={form.lote_interno}
            onChange={(e) => patch("lote_interno", e.target.value)}
            placeholder="Ej: CV-2026-014"
            className={inputClass}
          />
        </FormField>
        <FormField label="Nº factura / remito" id="numero-factura">
          <input
            id="numero-factura"
            value={form.numero_factura}
            onChange={(e) => patch("numero_factura", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Fecha de compra" id="fecha-compra" required>
          <input
            id="fecha-compra"
            type="date"
            required
            value={form.fecha_compra}
            onChange={(e) => patch("fecha_compra", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Proveedor" id="proveedor" required>
          <input
            id="proveedor"
            required
            value={form.proveedor}
            onChange={(e) => patch("proveedor", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Importador / intermediario" id="importador" className="sm:col-span-2">
          <input
            id="importador"
            value={form.importador}
            onChange={(e) => patch("importador", e.target.value)}
            className={inputClass}
          />
        </FormField>
      </FormSection>

      <FormSection title="Origen y cadena productiva" description="De dónde viene el grano.">
        <FormField label="País / origen" id="origen" required>
          <input
            id="origen"
            required
            value={form.origen}
            onChange={(e) => patch("origen", e.target.value)}
            placeholder="Ej: Colombia"
            className={inputClass}
          />
        </FormField>
        <FormField label="Región / departamento" id="region">
          <input
            id="region"
            value={form.region}
            onChange={(e) => patch("region", e.target.value)}
            placeholder="Ej: Huila"
            className={inputClass}
          />
        </FormField>
        <FormField label="Productor" id="productor" hint="Opcional">
          <input
            id="productor"
            value={form.productor}
            onChange={(e) => patch("productor", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Finca / finca-cooperativa" id="finca" hint="Opcional">
          <input
            id="finca"
            value={form.finca}
            onChange={(e) => patch("finca", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Variedad" id="variedad" required>
          <input
            id="variedad"
            required
            value={form.variedad}
            onChange={(e) => patch("variedad", e.target.value)}
            placeholder="Ej: Castillo, Geisha, Caturra…"
            className={inputClass}
          />
        </FormField>
        <FormField label="Proceso" id="proceso" required>
          <select
            id="proceso"
            required
            value={form.proceso}
            onChange={(e) => patch("proceso", e.target.value)}
            className={selectClass}
          >
            <option value="">Seleccionar…</option>
            {PROCESOS_CAFE.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Cosecha" id="cosecha" hint="Año o ciclo (ej. 2025/2026).">
          <input
            id="cosecha"
            value={form.cosecha}
            onChange={(e) => patch("cosecha", e.target.value)}
            placeholder="2025"
            className={inputClass}
          />
        </FormField>
        <FormField label="Altitud (msnm)" id="altitud">
          <input
            id="altitud"
            inputMode="decimal"
            value={form.altitud_msnm}
            onChange={(e) => patch("altitud_msnm", e.target.value)}
            className={inputClass}
          />
        </FormField>
      </FormSection>

      <FormSection title="Calidad y físico-químico" description="Datos de laboratorio y cata.">
        <FormField label="Humedad (%)" id="humedad">
          <input
            id="humedad"
            inputMode="decimal"
            value={form.humedad_pct}
            onChange={(e) => patch("humedad_pct", e.target.value)}
            placeholder="Ej: 10.5"
            className={inputClass}
          />
        </FormField>
        <FormField label="Actividad de agua (aw)" id="aw">
          <input
            id="aw"
            inputMode="decimal"
            value={form.actividad_agua}
            onChange={(e) => patch("actividad_agua", e.target.value)}
            placeholder="Ej: 0.55"
            className={inputClass}
          />
        </FormField>
        <FormField label="Densidad (g/L)" id="densidad">
          <input
            id="densidad"
            inputMode="decimal"
            value={form.densidad_g_l}
            onChange={(e) => patch("densidad_g_l", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Puntaje SCA" id="puntaje">
          <input
            id="puntaje"
            inputMode="decimal"
            value={form.puntaje_sca}
            onChange={(e) => patch("puntaje_sca", e.target.value)}
            placeholder="Ej: 86.5"
            className={inputClass}
          />
        </FormField>
      </FormSection>

      <FormSection title="Recepción" description="Cantidades del lote. El costo se carga en la etapa general.">
        <FormField
          label="Gramos recibidos"
          id="kilos"
          required
          hint="En gramos (g), como en Producción. Si en etapa 1 cargaste en kg, se convierte acá."
        >
          <input
            id="kilos"
            required
            inputMode="decimal"
            value={form.kilos_recibidos}
            onChange={(e) => patch("kilos_recibidos", e.target.value)}
            placeholder="Ej: 5226"
            className={inputClass}
          />
        </FormField>
      </FormSection>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Certificaciones</h3>
        <div className="flex flex-wrap gap-2">
          {CERTIFICADOS_CAFE.map((cert) => {
            const on = form.certificados.includes(cert);
            return (
              <button
                key={cert}
                type="button"
                onClick={() => toggleCertificado(cert)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  on
                    ? "bg-emerald-700 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                {cert}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <FormField label="Fotografías del lote" id="fotos" hint="Hasta 5 imágenes (se guardarán en una etapa posterior).">
          <input
            id="fotos"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFotos(Array.from(e.target.files ?? []).slice(0, 5))}
            className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-sky-900 dark:text-zinc-400 dark:file:bg-sky-950 dark:file:text-sky-200"
          />
        </FormField>
        {fotos.length > 0 ? (
          <p className="text-xs text-zinc-500">{fotos.length} archivo(s) seleccionado(s)</p>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Notas de calidad / cata" id="notas-calidad" className="sm:col-span-2">
          <textarea
            id="notas-calidad"
            value={form.notas_calidad}
            onChange={(e) => patch("notas_calidad", e.target.value)}
            className={textareaClass}
            placeholder="Perfil sensorial, defectos, observaciones de muestreo…"
          />
        </FormField>
        <FormField label="Notas de trazabilidad" id="notas-traz" className="sm:col-span-2">
          <textarea
            id="notas-traz"
            value={form.notas_trazabilidad}
            onChange={(e) => patch("notas_trazabilidad", e.target.value)}
            className={textareaClass}
            placeholder="Historial del lote, acuerdos con productor, lotes vinculados…"
          />
        </FormField>
      </div>

      <div className="flex justify-end border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <button type="submit" disabled={submitting} className={btnPrimary}>
          {submitting ? "Guardando…" : "Registrar compra de café verde"}
        </button>
      </div>
    </form>
  );
}
