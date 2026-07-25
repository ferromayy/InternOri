"use client";

import type { FraccionadoListItem } from "@/lib/v2/produccion/fraccionado/list-types";
import type { TuesteListItem } from "@/lib/v2/produccion/list-types";
import Link from "next/link";
import { useState } from "react";
import { FraccionadoForm } from "./FraccionadoForm";
import { FraccionadoHistorialTable } from "./FraccionadoHistorialTable";
import { TuesteForm } from "./TuesteForm";
import { TuesteHistorialTable } from "./TuesteHistorialTable";
import { TuesteSalidasTable } from "./TuesteSalidasTable";

type Proceso = "tueste" | "fraccionado";

const tabs: { id: Proceso; label: string }[] = [
  { id: "tueste", label: "Tueste" },
  { id: "fraccionado", label: "Fraccionado" },
];

export function ProduccionPanel() {
  const [proceso, setProceso] = useState<Proceso>("tueste");
  const [tuesteReloadKey, setTuesteReloadKey] = useState(0);
  const [fraccionadoReloadKey, setFraccionadoReloadKey] = useState(0);
  const [editingTueste, setEditingTueste] = useState<TuesteListItem | null>(null);
  const [editingFraccionado, setEditingFraccionado] = useState<FraccionadoListItem | null>(null);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <Link
          href="/dashboard/v2"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Inicio v2
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
          Operación
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Producción</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Tueste sobre café verde del libro de egresos v2 y fraccionado del café tostado en presentaciones
          listas.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-1 dark:border-zinc-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setProceso(tab.id);
              setEditingTueste(null);
              setEditingFraccionado(null);
            }}
            className={`rounded-t-lg px-4 py-2 text-sm font-medium transition-colors ${
              proceso === tab.id
                ? "bg-sky-700 text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {proceso === "tueste" ? (
        <>
          <TuesteForm
            editingItem={editingTueste}
            onCancelEdit={() => setEditingTueste(null)}
            onSaved={() => {
              setEditingTueste(null);
              setTuesteReloadKey((k) => k + 1);
              setFraccionadoReloadKey((k) => k + 1);
            }}
          />
          <TuesteHistorialTable
            reloadKey={tuesteReloadKey}
            onEdit={(item) => {
              setEditingTueste(item);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
          <TuesteSalidasTable reloadKey={tuesteReloadKey} />
        </>
      ) : (
        <>
          <FraccionadoForm
            reloadKey={fraccionadoReloadKey}
            editingItem={editingFraccionado}
            onCancelEdit={() => setEditingFraccionado(null)}
            onSaved={() => {
              setEditingFraccionado(null);
              setFraccionadoReloadKey((k) => k + 1);
              setTuesteReloadKey((k) => k + 1);
            }}
          />
          <FraccionadoHistorialTable
            reloadKey={fraccionadoReloadKey}
            onEdit={(item) => {
              setEditingFraccionado(item);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
}
