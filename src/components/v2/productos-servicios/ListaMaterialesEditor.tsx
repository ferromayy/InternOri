"use client";

import type { MaterialLinea } from "@/lib/v2/productos-servicios/types";
import { createMaterialLinea } from "@/lib/v2/productos-servicios/types";
import { UNIDADES_MATERIAL } from "@/lib/v2/productos-servicios/catalogos";
import { InsumoMateriaPrimaField } from "./ui/InsumoMateriaPrimaField";
import { FormField } from "../registro-egresos/ui/FormField";
import { btnPrimary, btnSecondary, cardClass, inputClass, sectionTitleClass, selectClass } from "../registro-egresos/ui/form-styles";

type Props = {
  value: MaterialLinea[];
  onChange: (next: MaterialLinea[]) => void;
};

function isLineaVacia(line: MaterialLinea) {
  return !line.material && !line.cantidad && !line.unidad && !line.notas && !line.insumo_id;
}

export function ListaMaterialesEditor({ value, onChange }: Props) {
  function patchLine(index: number, patch: Partial<MaterialLinea>) {
    onChange(value.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function removeLine(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function moveLine(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= value.length) return;
    const copy = [...value];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    onChange(copy);
  }

  function addLine() {
    onChange([...value, createMaterialLinea()]);
  }

  return (
    <div className={`${cardClass} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={sectionTitleClass}>Lista de materiales</p>
          <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Insumos y componentes
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Definí qué materiales entran en cada unidad del producto o servicio. Las líneas vacías se
            ignoran al guardar.
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            addLine();
          }}
          className={btnSecondary}
        >
          + Agregar material
        </button>
      </div>

      {value.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Sin materiales cargados. Usá &quot;Agregar material&quot; para armar la lista.
        </p>
      ) : (
        <ul className="space-y-4">
          {value.map((line, index) => (
            <li
              key={line.localKey}
              className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Línea {index + 1}
                  {isLineaVacia(line) ? " · borrador" : ""}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveLine(index, -1)}
                    className="rounded-lg px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-200 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800"
                    aria-label="Subir línea"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === value.length - 1}
                    onClick={() => moveLine(index, 1)}
                    className="rounded-lg px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-200 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800"
                    aria-label="Bajar línea"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLine(index)}
                    className="rounded-lg px-2 py-1 text-xs text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    Quitar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InsumoMateriaPrimaField
                  id={`material-${line.localKey}`}
                  insumoId={line.insumo_id}
                  material={line.material}
                  unidadSugerida={line.unidad}
                  className="sm:col-span-2"
                  onChange={({ insumo_id, material, unidad }) =>
                    patchLine(index, {
                      insumo_id,
                      material,
                      ...(unidad && !line.unidad ? { unidad } : {}),
                    })
                  }
                />
                <FormField label="Cantidad" id={`cantidad-${line.localKey}`}>
                  <input
                    id={`cantidad-${line.localKey}`}
                    inputMode="decimal"
                    value={line.cantidad}
                    onChange={(e) => patchLine(index, { cantidad: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.preventDefault();
                    }}
                    placeholder="Ej: 250"
                    className={inputClass}
                  />
                </FormField>
                <FormField label="Unidad" id={`unidad-${line.localKey}`}>
                  <select
                    id={`unidad-${line.localKey}`}
                    value={line.unidad}
                    onChange={(e) => patchLine(index, { unidad: e.target.value })}
                    className={selectClass}
                  >
                    <option value="">Seleccionar…</option>
                    {UNIDADES_MATERIAL.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Notas" id={`notas-material-${line.localKey}`} className="sm:col-span-2">
                  <input
                    id={`notas-material-${line.localKey}`}
                    value={line.notas}
                    onChange={(e) => patchLine(index, { notas: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.preventDefault();
                    }}
                    placeholder="Opcional"
                    className={inputClass}
                  />
                </FormField>
              </div>
            </li>
          ))}
        </ul>
      )}

      {value.length > 0 ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              addLine();
            }}
            className={btnPrimary}
          >
            + Otra línea
          </button>
        </div>
      ) : null}
    </div>
  );
}
