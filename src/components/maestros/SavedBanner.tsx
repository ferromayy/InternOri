export function SavedBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
      Guardado correctamente.
    </p>
  );
}
