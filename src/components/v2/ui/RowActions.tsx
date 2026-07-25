"use client";

type Props = {
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
  editLabel?: string;
  deleteLabel?: string;
};

export function RowActions({
  onEdit,
  onDelete,
  deleting = false,
  editLabel = "Editar",
  deleteLabel = "Eliminar",
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg px-2 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/50"
        >
          {editLabel}
        </button>
      ) : null}
      {onDelete ? (
        <button
          type="button"
          disabled={deleting}
          onClick={onDelete}
          className="rounded-lg px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          {deleting ? "…" : deleteLabel}
        </button>
      ) : null}
    </div>
  );
}

export async function confirmDelete(message: string): Promise<boolean> {
  return window.confirm(message);
}
