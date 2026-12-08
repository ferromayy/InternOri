"use client";

import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingLabel = "Guardando…",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={primaryButtonClassName}>
      {pending ? pendingLabel : children}
    </button>
  );
}
