"use client";

import { useRef, useState } from "react";
import { CircleAlert, FileText, Upload, X } from "lucide-react";

import { cn } from "@/lib/utils";

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} kB`
    : `${(bytes / (1024 * 1024)).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} MB`;
}

// Drag-and-drop (or click-to-pick) area around a real, visually hidden
// <input type="file"> — the input stays the form field, so the file is
// submitted with the form exactly as a plain file input would be. A dropped
// file is written into the input via DataTransfer.
export function FileDropzone({
  id,
  name,
  accept,
  maxBytes,
  hint,
}: {
  id: string;
  name: string;
  accept: string;
  maxBytes?: number;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function accepts(f: File) {
    // Some browsers report no MIME type for e.g. HEIC photos — let those
    // through and leave the final say to the server.
    if (!f.type) return true;
    return accept.split(",").some((type) => {
      const t = type.trim();
      return t.endsWith("/*") ? f.type.startsWith(t.slice(0, -1)) : f.type === t;
    });
  }

  function select(f: File | null) {
    const input = inputRef.current;
    if (!input) return;
    if (f && !accepts(f)) {
      setError("Tento typ souboru není podporovaný.");
      f = null;
    } else if (f && maxBytes && f.size > maxBytes) {
      setError(`Soubor je moc velký (max. ${formatSize(maxBytes)}).`);
      f = null;
    } else {
      setError(null);
    }
    const dt = new DataTransfer();
    if (f) dt.items.add(f);
    input.files = dt.files;
    setFile(f);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => select(e.target.files?.[0] ?? null)}
      />
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-input px-3 py-2.5">
          <FileText className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{file.name}</span>
            <span className="text-xs text-muted-foreground">{formatSize(file.size)}</span>
          </div>
          <button
            type="button"
            onClick={() => select(null)}
            aria-label="Odebrat soubor"
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            select(e.dataTransfer.files[0] ?? null);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 py-6 text-center transition-colors",
            dragging ? "border-foreground bg-muted" : "border-input hover:bg-muted/50"
          )}
        >
          <Upload className="size-5 text-muted-foreground" strokeWidth={1.5} />
          <span className="text-sm font-medium">
            Přetáhněte soubor sem nebo <span className="underline underline-offset-2">vyberte</span>
          </span>
          {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </label>
      )}
      {error && (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-xs text-destructive [&>svg]:mt-px [&>svg]:size-3.5 [&>svg]:shrink-0"
        >
          <CircleAlert aria-hidden />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
