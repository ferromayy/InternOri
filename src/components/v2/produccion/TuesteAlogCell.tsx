"use client";

import { MAX_TUESTE_ALOG_FILES } from "@/lib/v2/produccion/types";
import { useRef, useState } from "react";

const btnSecondary =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-600 dark:hover:bg-zinc-800";

type AlogItem = {
  id: string;
  filename: string;
};

type Props = {
  tuesteId: string;
  files: AlogItem[];
  onChanged: () => void;
};

export function TuesteAlogCell({ tuesteId, files, onChanged }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canUploadMore = files.length < MAX_TUESTE_ALOG_FILES;

  async function downloadFile(alogId: string) {
    setError(null);
    setDownloadingId(alogId);
    try {
      const urlRes = await fetch(
        `/api/v2/produccion/tueste/${tuesteId}/alog/${alogId}/download`,
        { method: "POST" },
      );
      const urlData = await urlRes.json();
      if (!urlRes.ok) {
        setError(urlData.hint ? `${urlData.error}. ${urlData.hint}` : (urlData.error ?? "No se pudo descargar"));
        return;
      }
      window.open(urlData.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Error de red al descargar");
    } finally {
      setDownloadingId(null);
    }
  }

  async function uploadFiles(selected: FileList | null) {
    if (!selected || selected.length === 0) return;

    const list = Array.from(selected)
      .filter((f) => f.name.toLowerCase().endsWith(".alog"))
      .slice(0, MAX_TUESTE_ALOG_FILES - files.length);

    if (list.length === 0) {
      setError("Solo se permiten archivos .alog");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of list) fd.append("files", f);
      const res = await fetch(`/api/v2/produccion/tueste/${tuesteId}/alog`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudieron subir"));
        return;
      }
      onChanged();
    } catch {
      setError("Error de red al subir archivos");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (files.length === 0 && !canUploadMore) {
    return <span className="text-xs text-zinc-500">—</span>;
  }

  return (
    <div className="space-y-2">
      {files.length > 0 ? (
        <ul className="space-y-1">
          {files.map((file) => (
            <li key={file.id}>
              <button
                type="button"
                className={`${btnSecondary} max-w-[180px] truncate`}
                disabled={downloadingId === file.id}
                onClick={() => void downloadFile(file.id)}
                title={file.filename}
              >
                {downloadingId === file.id ? "Generando…" : file.filename}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-xs text-zinc-500">Sin archivos</span>
      )}

      {canUploadMore ? (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept=".alog"
            multiple
            className="hidden"
            onChange={(e) => void uploadFiles(e.target.files)}
          />
          <button
            type="button"
            className={btnSecondary}
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? "Subiendo…" : files.length === 0 ? "Subir .alog" : "Agregar .alog"}
          </button>
          <p className="mt-1 text-[11px] text-zinc-500">
            Hasta {MAX_TUESTE_ALOG_FILES - files.length} archivo(s) más
          </p>
        </div>
      ) : null}

      {error ? <p className="text-xs text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}
