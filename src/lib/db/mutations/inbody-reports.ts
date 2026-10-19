import type { SupabaseClient } from "@supabase/supabase-js";

// InBody printouts (PDF or photo) in the private "inbody-reports" bucket
// (0079 migration). Shared by the admin and client-zone server actions;
// the bucket's storage policies decide who may write which client's folder.

const BUCKET = "inbody-reports";

// Under the 8 MB server-action body limit (next.config.ts), with room for
// the measurement's other form fields.
const MAX_BYTES = 7 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"];

// The optional "report" file input, or null when none was picked (an empty
// file input still submits a zero-byte File). Returns an error message for
// a file the bucket would reject anyway, so the caller can show it.
export function readInbodyReportFile(
  formData: FormData
): { file: File | null; error: string | null } {
  const value = formData.get("report");
  if (!(value instanceof File) || value.size === 0) return { file: null, error: null };
  if (value.size > MAX_BYTES) {
    return { file: null, error: "Protokol je moc velký, maximum je 7 MB." };
  }
  if (!ALLOWED_TYPES.includes(value.type)) {
    return { file: null, error: "Protokol musí být PDF nebo fotka (JPG, PNG, WEBP, HEIC)." };
  }
  return { file: value, error: null };
}

// Same "fresh random key, never the original filename" approach as the
// avatar and lecture-photo uploads.
export async function uploadInbodyReport(supabase: SupabaseClient, clientId: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const path = `${clientId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

// Best effort, same as deleteAvatarBestEffort: an orphaned file is a
// harmless cost, a failed save because Storage hiccuped is not.
export async function removeInbodyReportBestEffort(
  supabase: SupabaseClient,
  path: string | null
) {
  if (!path) return;
  try {
    await supabase.storage.from(BUCKET).remove([path]);
  } catch (error) {
    console.error("Failed to delete InBody report:", error);
  }
}

// A short-lived link for one view; the SELECT policy on storage.objects
// decides whether this caller may read the file at all.
export async function createInbodyReportSignedUrl(supabase: SupabaseClient, path: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}
