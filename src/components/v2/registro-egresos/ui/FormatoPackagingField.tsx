"use client";

import { FORMATOS_PACKAGING_BASE } from "@/lib/v2/registro-egresos/catalogos";
import {
  loadCustomFormatosPackaging,
  saveCustomFormatoPackaging,
} from "@/lib/v2/registro-egresos/custom-formatos-packaging";
import { useEffect, useMemo, useState } from "react";
import { FormField } from "./FormField";
import { btnPrimary, btnSecondary, inputClass, selectClass } from "./form-styles";

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
};

export function FormatoPackagingField({
  id = "formato-packaging",
  value,
  onChange,
  required,
  className,
}: Props) {
  const [customFormatos, setCustomFormatos] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [nuevoFormato, setNuevoFormato] = useState("");

  useEffect(() => {
    const local = loadCustomFormatosPackaging();
    fetch("/api/v2/formatos-packaging")
      .then((res) => res.json())
      .then((data) => {
        const remote = Array.isArray(data.items) ? data.items : [];
        setCustomFormatos([...new Set([...local, ...remote])]);
      })
      .catch(() => setCustomFormatos(local));
  }, []);

  const opciones = useMemo(() => {
    const merged = [...new Set([...FORMATOS_PACKAGING_BASE, ...customFormatos])];
    if (value && !merged.some((op) => op.toLowerCase() === value.toLowerCase())) {
      merged.push(value);
    }
    return merged.sort((a, b) => a.localeCompare(b, "es"));
  }, [customFormatos, value]);

  async function onAddFormato() {
    const trimmed = nuevoFormato.trim();
    if (!trimmed) return;

    saveCustomFormatoPackaging(trimmed);
    setCustomFormatos((prev) => [...new Set([...prev, trimmed])]);

    try {
      await fetch("/api/v2/formatos-packaging", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: trimmed }),
      });
    } catch {
      // localStorage ya guardó como respaldo
    }

    onChange(trimmed);
    setNuevoFormato("");
    setAdding(false);
  }

  return (
    <div className={className}>
      <FormField
        label="Formato / tipo"
        id={id}
        required={required}
        hint="Elegí un formato ya cargado o agregá uno nuevo."
      >
        <select
          id={id}
          required={required}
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
            + Agregar formato nuevo
          </button>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FormField label="Nuevo formato / tipo" id={`${id}-nuevo`} className="flex-1">
              <input
                id={`${id}-nuevo`}
                value={nuevoFormato}
                onChange={(e) => setNuevoFormato(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void onAddFormato();
                  }
                }}
                placeholder="Ej: Bolsa 500 g con zip"
                className={inputClass}
              />
            </FormField>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void onAddFormato()}
                className={btnPrimary}
                disabled={!nuevoFormato.trim()}
              >
                Guardar
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setAdding(false);
                  setNuevoFormato("");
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
