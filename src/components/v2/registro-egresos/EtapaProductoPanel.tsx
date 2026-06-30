"use client";

import { loadCustomProductTypes, saveCustomProductType } from "@/lib/v2/registro-egresos/custom-product-types";
import type { Clasificacion, TipoOperacion } from "@/lib/v2/registro-egresos/types";
import { useEffect, useMemo, useState } from "react";
import { FormField } from "./ui/FormField";
import { btnPrimary, btnSecondary, cardClass, inputClass, sectionTitleClass, selectClass } from "./ui/form-styles";

type Props = {
  clasificacion: Clasificacion;
  tipoOperacion: TipoOperacion;
  tipoProducto: string;
  onTipoProductoChange: (value: string) => void;
};

export function EtapaProductoPanel({
  clasificacion,
  tipoOperacion,
  tipoProducto,
  onTipoProductoChange,
}: Props) {
  const [customTypes, setCustomTypes] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [nuevoTipo, setNuevoTipo] = useState("");

  useEffect(() => {
    const local = loadCustomProductTypes();
    fetch(`/api/v2/tipos-producto?tipo_operacion=${encodeURIComponent(tipoOperacion)}`)
      .then((res) => res.json())
      .then((data) => {
        const remote = Array.isArray(data.items) ? data.items : [];
        setCustomTypes([...new Set([...local, ...remote])]);
      })
      .catch(() => setCustomTypes(local));
  }, [tipoOperacion]);

  const opciones = useMemo(() => {
    return [...new Set([...clasificacion.tiposProductoSugeridos, ...customTypes])].sort((a, b) =>
      a.localeCompare(b, "es"),
    );
  }, [clasificacion.tiposProductoSugeridos, customTypes]);

  async function onAddTipo() {
    const trimmed = nuevoTipo.trim();
    if (!trimmed) return;

    saveCustomProductType(trimmed);
    setCustomTypes((prev) => [...new Set([...prev, trimmed])]);

    try {
      await fetch("/api/v2/tipos-producto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipoOperacion, nombre: trimmed }),
      });
    } catch {
      // localStorage ya guardó el tipo como respaldo
    }

    onTipoProductoChange(trimmed);
    setNuevoTipo("");
    setAdding(false);
  }

  return (
    <div className={cardClass}>
      <div className="mb-5">
        <p className={sectionTitleClass}>Etapa 2</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Tipo de producto</h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Opciones según el tipo de operación. Podés elegir una existente o registrar un tipo nuevo.
        </p>
      </div>

      <FormField label="Tipo de producto" id="tipo-producto" required>
        <select
          id="tipo-producto"
          value={tipoProducto}
          onChange={(e) => onTipoProductoChange(e.target.value)}
          className={selectClass}
        >
          <option value="">Seleccionar…</option>
          {opciones.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
      </FormField>

      <div className="mt-4">
        {!adding ? (
          <button type="button" onClick={() => setAdding(true)} className={btnSecondary}>
            + Agregar tipo nuevo
          </button>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FormField label="Nuevo tipo de producto" id="nuevo-tipo" className="flex-1">
              <input
                id="nuevo-tipo"
                value={nuevoTipo}
                onChange={(e) => setNuevoTipo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void onAddTipo();
                  }
                }}
                placeholder="Ej: Café verde geisha"
                className={inputClass}
              />
            </FormField>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void onAddTipo()}
                className={btnPrimary}
                disabled={!nuevoTipo.trim()}
              >
                Guardar
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setAdding(false);
                  setNuevoTipo("");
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
