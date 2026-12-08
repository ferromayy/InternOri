"use client";

import { useFormStatus } from "react-dom";

const dangerClassName =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40";

function ConfirmSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={dangerClassName}
      onClick={(e) => {
        if (!confirm(`¿Eliminar ${label}? Esta acción no se puede deshacer.`)) {
          e.preventDefault();
        }
      }}
    >
      {pending ? "Eliminando…" : "Eliminar"}
    </button>
  );
}

export function DeleteButton({
  action,
  id,
  label,
  hiddenFields,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  label: string;
  hiddenFields?: Record<string, string>;
}) {
  return (
    <form action={action} className="inline">
      <input type="hidden" name="id" value={id} />
      {hiddenFields
        ? Object.entries(hiddenFields).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))
        : null}
      <ConfirmSubmit label={label} />
    </form>
  );
}
