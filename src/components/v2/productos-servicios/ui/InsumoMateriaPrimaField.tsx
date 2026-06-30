"use client";

import {
  loadCustomInsumosMateriaPrima,
  saveCustomInsumoMateriaPrima,
} from "@/lib/v2/insumos-materia-prima/custom-insumos";
import {
  insumoSelectValue,
  mergeInsumoItems,
  parseInsumoSelectValue,
  type InsumoMateriaPrimaItem,
} from "@/lib/v2/insumos-materia-prima/types";
import { sugeridosInsumoMateriaPrima } from "@/lib/v2/insumos-materia-prima/sugeridos";
import { useEffect, useMemo, useState } from "react";
import { FormField } from "../../registro-egresos/ui/FormField";
import { btnPrimary, btnSecondary, inputClass, selectClass } from "../../registro-egresos/ui/form-styles";
import { UNIDADES_MATERIAL } from "@/lib/v2/productos-servicios/catalogos";

type Props = {
  id: string;
  insumoId: string;
  material: string;
  unidadSugerida?: string;
  required?: boolean;
  onChange: (patch: { insumo_id: string; material: string; unidad?: string }) => void;
  className?: string;
};

export function InsumoMateriaPrimaField({
  id,
  insumoId,
  material,
  unidadSugerida,
  required = false,
  onChange,
  className,
}: Props) {
  const [items, setItems] = useState<InsumoMateriaPrimaItem[]>(() => sugeridosInsumoMateriaPrima());
  const [adding, setAdding] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevaUnidad, setNuevaUnidad] = useState("");
  const [loadHint, setLoadHint] = useState<string | null>(null);

  useEffect(() => {
    const local = loadCustomInsumosMateriaPrima().map((nombre) => ({
      id: null,
      nombre,
      unidad_default: null,
      origen: "local" as const,
    }));

    fetch("/api/v2/insumos-materia-prima")
      .then(async (res) => {
        const data = await res.json();
        const remote = Array.isArray(data.items) ? (data.items as InsumoMateriaPrimaItem[]) : [];
        if (!res.ok && data.hint) {
          setLoadHint(String(data.hint));
        } else if (Array.isArray(data.warnings) && data.warnings.length > 0) {
          setLoadHint(String(data.warnings[0]));
        } else {
          setLoadHint(null);
        }
        setItems(mergeInsumoItems([remote.length > 0 ? remote : sugeridosInsumoMateriaPrima(), local]));
      })
      .catch(() => {
        setLoadHint("No se pudo cargar el listado de insumos. Mostrando opciones sugeridas.");
        setItems(mergeInsumoItems([sugeridosInsumoMateriaPrima(), local]));
      });
  }, []);

  const opciones = useMemo(() => {
    const merged = mergeInsumoItems([items]);
    if (material && !merged.some((op) => op.nombre.toLowerCase() === material.toLowerCase())) {
      merged.push({
        id: insumoId || null,
        nombre: material,
        unidad_default: unidadSugerida ?? null,
        origen: "local",
      });
    }
    return merged.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [items, material, insumoId, unidadSugerida]);

  const selectValue = useMemo(() => {
    if (insumoId) return insumoId;
    if (material) return `n:${material}`;
    return "";
  }, [insumoId, material]);

  function applySelection(value: string) {
    if (!value) {
      onChange({ insumo_id: "", material: "" });
      return;
    }
    const parsed = parseInsumoSelectValue(value);
    if (parsed.id) {
      const item = opciones.find((op) => op.id === parsed.id);
      onChange({
        insumo_id: parsed.id,
        material: item?.nombre ?? material,
        unidad: item?.unidad_default || undefined,
      });
      return;
    }
    onChange({
      insumo_id: "",
      material: parsed.nombre,
    });
  }

  async function onAddInsumo() {
    const trimmed = nuevoNombre.trim();
    if (!trimmed) return;

    saveCustomInsumoMateriaPrima(trimmed);

    let created: InsumoMateriaPrimaItem = {
      id: null,
      nombre: trimmed,
      unidad_default: nuevaUnidad || null,
      origen: "local",
    };

    try {
      const res = await fetch("/api/v2/insumos-materia-prima", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: trimmed,
          unidad_default: nuevaUnidad || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        created = data.item as InsumoMateriaPrimaItem;
      }
    } catch {
      // localStorage ya guardó como respaldo
    }

    setItems((prev) => mergeInsumoItems([prev, [created]]));
    onChange({
      insumo_id: created.id ?? "",
      material: created.nombre,
      unidad: created.unidad_default || nuevaUnidad || undefined,
    });
    setNuevoNombre("");
    setNuevaUnidad("");
    setAdding(false);
  }

  return (
    <div className={className}>
      <FormField
        label="Material / insumo"
        id={id}
        required={required}
        hint={
          loadHint
            ? loadHint
            : "Insumos del libro de egresos (materia prima) y los marcados por comprar. Podés crear uno nuevo."
        }
      >
        <select
          id={id}
          value={selectValue}
          onChange={(e) => applySelection(e.target.value)}
          className={selectClass}
          aria-required={required || undefined}
        >
          <option value="">Seleccionar insumo…</option>
          {opciones.map((op, optionIndex) => (
            <option key={`${insumoSelectValue(op)}-${optionIndex}`} value={insumoSelectValue(op)}>
              {op.nombre}
              {op.origen === "egreso" ? " · egreso" : ""}
              {op.origen === "catalogo" ? " · por comprar" : ""}
              {op.origen === "sugerido" ? " · sugerido" : ""}
            </option>
          ))}
        </select>
      </FormField>

      <div className="mt-3">
        {!adding ? (
          <button type="button" onClick={() => setAdding(true)} className={btnSecondary}>
            + Crear insumo nuevo
          </button>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FormField label="Nuevo insumo" id={`${id}-nuevo`} className="flex-1">
              <input
                id={`${id}-nuevo`}
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void onAddInsumo();
                  }
                }}
                placeholder="Ej: Café tostado, bolsa 250 g"
                className={inputClass}
              />
            </FormField>
            <FormField label="Unidad por defecto" id={`${id}-unidad-nueva`}>
              <select
                id={`${id}-unidad-nueva`}
                value={nuevaUnidad}
                onChange={(e) => setNuevaUnidad(e.target.value)}
                className={selectClass}
              >
                <option value="">Opcional</option>
                {UNIDADES_MATERIAL.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </FormField>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void onAddInsumo()}
                className={btnPrimary}
                disabled={!nuevoNombre.trim()}
              >
                Guardar
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setAdding(false);
                  setNuevoNombre("");
                  setNuevaUnidad("");
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
