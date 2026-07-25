"use client";

import { RegistroEgresosForm } from "@/components/v2/registro-egresos/RegistroEgresosForm";
import { egresoToDraft } from "@/lib/v2/registro-egresos/egreso-to-draft";
import type { RegistroEgresoDraft } from "@/lib/v2/registro-egresos/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function EditarEgresoPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [draft, setDraft] = useState<RegistroEgresoDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/v2/registro-egresos/${id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
          return;
        }
        setDraft(egresoToDraft(data.item));
      })
      .catch(() => setError("Error de red al cargar el egreso."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <p className="mx-auto max-w-3xl text-sm text-zinc-500">Cargando egreso…</p>;
  }

  if (error || !draft) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          href="/dashboard/v2/registro-egresos"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Volver al libro de egresos
        </Link>
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error ?? "Egreso no encontrado"}
        </p>
      </div>
    );
  }

  return <RegistroEgresosForm egresoId={id} initialDraft={draft} />;
}
