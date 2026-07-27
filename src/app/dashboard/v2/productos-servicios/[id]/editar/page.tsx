"use client";

import { ProductoServicioForm } from "@/components/v2/productos-servicios/ProductoServicioForm";
import { productoToDraft } from "@/lib/v2/productos-servicios/producto-to-draft";
import type { ProductoServicioDraft } from "@/lib/v2/productos-servicios/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function EditarProductoServicioPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [draft, setDraft] = useState<ProductoServicioDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/v2/productos-servicios/${id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
          return;
        }
        setDraft(productoToDraft(data.item));
      })
      .catch(() => setError("Error de red al cargar el producto."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <p className="mx-auto max-w-3xl text-sm text-zinc-500">Cargando producto…</p>;
  }

  if (error || !draft) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          href="/dashboard/v2/productos-servicios"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Volver a por comprar
        </Link>
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error ?? "Producto / servicio no encontrado"}
        </p>
      </div>
    );
  }

  return <ProductoServicioForm productoId={id} initialDraft={draft} />;
}
