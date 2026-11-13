import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// Deliberately derived from the env var, not hardcoded to *.supabase.co —
// local dev talks to the Supabase CLI's Docker stack (127.0.0.1:54321),
// production talks to the real hosted project, completely different hosts.
// Built as an explicit RemotePattern (not a bare `new URL(...)`) — Next
// destructures `pathname`/`search` straight off whatever's passed, and a
// URL's own pathname is "/", which would only ever match the bare origin,
// not /storage/v1/object/public/lecture-photos/... (see
// next/dist/server/config.js's remotePatterns normalization).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;

const nextConfig: NextConfig = {
  // .md/.mdx: the client zone's Průvodce výživou chapters (src/content/vyziva),
  // imported as components — see src/mdx-components.tsx for their styling.
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  // Lets the dev server accept requests from the phone on the local
  // network (Next.js blocks cross-origin dev requests by default).
  allowedDevOrigins: ["192.168.1.16"],
  images: {
    remotePatterns: supabaseUrl
      ? [
          {
            protocol: supabaseUrl.protocol.replace(":", "") as "http" | "https",
            hostname: supabaseUrl.hostname,
            port: supabaseUrl.port,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
    // Next 15.4+ refuses to proxy-fetch a private/local IP by default (SSRF
    // guard) — the local Supabase CLI stack is exactly that (127.0.0.1),
    // so local dev needs this explicitly opted in. Only true when the
    // resolved host actually is localhost — the real hosted project (a
    // public *.supabase.co domain) never hits this branch, so production
    // keeps the default protection.
    dangerouslyAllowLocalIP:
      supabaseUrl?.hostname === "127.0.0.1" || supabaseUrl?.hostname === "localhost",
  },
  experimental: {
    serverActions: {
      // Lecture photo uploads (src/app/admin/lectures/actions.ts) go
      // through a Server Action as multipart form data — default 1mb is
      // well under a real photo. Kept a bit above the "lecture-photos"
      // Storage bucket's own 5MB file_size_limit (see 0033 migration) for
      // multipart/form-data overhead headroom.
      bodySizeLimit: "8mb",
    },
  },
};

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
  options: {
    // Tables (e.g. raw vs cooked weights). By name, not imported: Turbopack
    // only takes plugins as serializable strings.
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(nextConfig);
