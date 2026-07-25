"use client";

import { esTipoPackaging } from "@/lib/v2/registro-egresos/producto";
import type { EtapaGeneral } from "@/lib/v2/registro-egresos/types";
import { FormEvent, useMemo, useState } from "react";
import { FormField, FormSection } from "../ui/FormField";
import { FormatoPackagingField } from "../ui/FormatoPackagingField";
import { btnPrimary, cardClass, inputClass, sectionTitleClass, textareaClass } from "../ui/form-styles";

type DetallePackaging = {
  formato_packaging: string;
  medida_capacidad: string;
  proveedor: string;
  fecha_ingreso: string;
  notas: string;
};

type DetalleInsumo = {
  sku: string;
  ubicacion: string;
  stock_minimo: string;
  proveedor: string;
  fecha_ingreso: string;
  notas: string;
};

type Detalle = DetallePackaging | DetalleInsumo;

const emptyPackaging: DetallePackaging = {
  formato_packaging: "",
  medida_capacidad: "",
  proveedor: "",
  fecha_ingreso: "",
  notas: "",
};

const emptyInsumo: DetalleInsumo = {
  sku: "",
  ubicacion: "",
  stock_minimo: "",
  proveedor: "",
  fecha_ingreso: "",
  notas: "",
};

type Props = {
  general: EtapaGeneral;
  tipoProducto: string;
  onSubmit: (detalle: Record<string, unknown>) => void;
  submitting?: boolean;
  initialDetalle?: Record<string, unknown>;
};

export function InsumoProductivoForm({
  general,
  tipoProducto,
  onSubmit,
  submitting,
  initialDetalle,
}: Props) {
  const esPackaging = useMemo(() => esTipoPackaging(tipoProducto), [tipoProducto]);
  const [formPackaging, setFormPackaging] = useState<DetallePackaging>(() => ({
    ...emptyPackaging,
    formato_packaging: String(initialDetalle?.formato_packaging ?? ""),
    medida_capacidad: String(initialDetalle?.medida_capacidad ?? ""),
    proveedor: String(initialDetalle?.proveedor ?? ""),
    fecha_ingreso: String(initialDetalle?.fecha_ingreso ?? ""),
    notas: String(initialDetalle?.notas ?? ""),
  }));
  const [formInsumo, setFormInsumo] = useState<DetalleInsumo>(() => ({
    ...emptyInsumo,
    sku: String(initialDetalle?.sku ?? ""),
    ubicacion: String(initialDetalle?.ubicacion ?? ""),
    stock_minimo: String(initialDetalle?.stock_minimo ?? ""),
    proveedor: String(initialDetalle?.proveedor ?? ""),
    fecha_ingreso: String(initialDetalle?.fecha_ingreso ?? ""),
    notas: String(initialDetalle?.notas ?? ""),
  }));

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit(esPackaging ? { ...formPackaging, es_packaging: true } : { ...formInsumo });
      }}
      className={`${cardClass} space-y-6`}
    >
      <div>
        <p className={sectionTitleClass}>Etapa 3 · Insumo productivo</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          {esPackaging ? "Compra de packaging" : "Ingreso a inventario"}
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {general.cantidad} {general.unidadMedida} — {tipoProducto}
        </p>
      </div>

      {esPackaging ? (
        <FormSection title="Packaging" description="Datos del insumo de envase; no usa depósito de stock.">
          <FormatoPackagingField
            id="formato"
            required
            value={formPackaging.formato_packaging}
            onChange={(formato) => setFormPackaging((p) => ({ ...p, formato_packaging: formato }))}
            className="sm:col-span-2"
          />
          <FormField label="Medida o capacidad" id="medida">
            <input
              id="medida"
              value={formPackaging.medida_capacidad}
              onChange={(e) => setFormPackaging((p) => ({ ...p, medida_capacidad: e.target.value }))}
              placeholder="Ej: 1 kg, 250 g, 500 unidades"
              className={inputClass}
            />
          </FormField>
          <FormField label="Proveedor" id="proveedor" required>
            <input
              id="proveedor"
              required
              value={formPackaging.proveedor}
              onChange={(e) => setFormPackaging((p) => ({ ...p, proveedor: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField label="Fecha de ingreso" id="fecha">
            <input
              id="fecha"
              type="date"
              value={formPackaging.fecha_ingreso}
              onChange={(e) => setFormPackaging((p) => ({ ...p, fecha_ingreso: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField label="Notas" id="notas" className="sm:col-span-2">
            <textarea
              id="notas"
              value={formPackaging.notas}
              onChange={(e) => setFormPackaging((p) => ({ ...p, notas: e.target.value }))}
              className={textareaClass}
            />
          </FormField>
        </FormSection>
      ) : (
        <FormSection title="Stock">
          <FormField label="SKU / código interno" id="sku">
            <input
              id="sku"
              value={formInsumo.sku}
              onChange={(e) => setFormInsumo((p) => ({ ...p, sku: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField label="Ubicación en planta" id="ubicacion" hint="Opcional. Estante, sector, etc.">
            <input
              id="ubicacion"
              value={formInsumo.ubicacion}
              onChange={(e) => setFormInsumo((p) => ({ ...p, ubicacion: e.target.value }))}
              placeholder="Ej: Depósito A"
              className={inputClass}
            />
          </FormField>
          <FormField label="Stock mínimo" id="stock-min">
            <input
              id="stock-min"
              inputMode="decimal"
              value={formInsumo.stock_minimo}
              onChange={(e) => setFormInsumo((p) => ({ ...p, stock_minimo: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField label="Proveedor" id="proveedor-insumo">
            <input
              id="proveedor-insumo"
              value={formInsumo.proveedor}
              onChange={(e) => setFormInsumo((p) => ({ ...p, proveedor: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField label="Fecha de ingreso" id="fecha-insumo">
            <input
              id="fecha-insumo"
              type="date"
              value={formInsumo.fecha_ingreso}
              onChange={(e) => setFormInsumo((p) => ({ ...p, fecha_ingreso: e.target.value }))}
              className={inputClass}
            />
          </FormField>
          <FormField label="Notas" id="notas-insumo" className="sm:col-span-2">
            <textarea
              id="notas-insumo"
              value={formInsumo.notas}
              onChange={(e) => setFormInsumo((p) => ({ ...p, notas: e.target.value }))}
              className={textareaClass}
            />
          </FormField>
        </FormSection>
      )}

      <div className="flex justify-end border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <button type="submit" disabled={submitting} className={btnPrimary}>
          {submitting ? "Guardando…" : esPackaging ? "Registrar packaging" : "Registrar insumo"}
        </button>
      </div>
    </form>
  );
}
