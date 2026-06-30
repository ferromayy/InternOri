"use client";

import { AREAS_NEGOCIO_BASE } from "@/lib/v2/registro-egresos/catalogos";
import { loadCustomAreasNegocio, saveCustomAreaNegocio } from "@/lib/v2/registro-egresos/custom-areas";
import { useEffect, useMemo, useState } from "react";
import { FormField } from "./FormField";
import { btnPrimary, btnSecondary, inputClass, selectClass } from "./form-styles";

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

export function AreaNegocioField({ id = "area-negocio", value, onChange, className }: Props) {
  const [customAreas, setCustomAreas] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [nuevaArea, setNuevaArea] = useState("");

  useEffect(() => {
    const local = loadCustomAreasNegocio();
    fetch("/api/v2/areas-negocio")
      .then((res) => res.json())
      .then((data) => {
        const remote = Array.isArray(data.items) ? data.items : [];
        setCustomAreas([...new Set([...local, ...remote])]);
      })
      .catch(() => setCustomAreas(local));
  }, []);

  const opciones = useMemo(() => {
    return [...new Set([...AREAS_NEGOCIO_BASE, ...customAreas])].sort((a, b) => a.localeCompare(b, "es"));
  }, [customAreas]);

  async function onAddArea() {
    const trimmed = nuevaArea.trim();
    if (!trimmed) return;

    saveCustomAreaNegocio(trimmed);
    setCustomAreas((prev) => [...new Set([...prev, trimmed])]);

    try {
      await fetch("/api/v2/areas-negocio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: trimmed }),
      });
    } catch {
      // localStorage ya guardó como respaldo
    }

    onChange(trimmed);
    setNuevaArea("");
    setAdding(false);
  }

  return (
    <div className={className}>
      <FormField
        label="Área del negocio"
        id={id}
        hint="Opcional. En qué parte de la empresa entra el gasto."
      >
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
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

      <div className="mt-3">
        {!adding ? (
          <button type="button" onClick={() => setAdding(true)} className={btnSecondary}>
            + Agregar otra área
          </button>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FormField label="Nueva área" id={`${id}-nueva`} className="flex-1">
              <input
                id={`${id}-nueva`}
                value={nuevaArea}
                onChange={(e) => setNuevaArea(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void onAddArea();
                  }
                }}
                placeholder="Ej: Catación, Exportación"
                className={inputClass}
              />
            </FormField>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void onAddArea()}
                className={btnPrimary}
                disabled={!nuevaArea.trim()}
              >
                Guardar
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setAdding(false);
                  setNuevaArea("");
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
