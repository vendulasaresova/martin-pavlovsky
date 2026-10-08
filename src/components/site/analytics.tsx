"use client";

import Script from "next/script";
import { useEffect } from "react";

import { track } from "@/lib/analytics";
import {
  CONSENT_CHANGE_EVENT,
  CONSENT_STORAGE_KEY,
  useConsent,
  type ConsentState,
} from "@/lib/consent";

// GA4 + Microsoft Clarity for the public site only — mounted from
// src/app/(marketing)/layout.tsx, never the root layout, so /admin, /client
// and /login (health data) are never measured.
//
// GA4 always loads, but under Google Consent Mode v2 with everything
// "denied" by default: until the visitor accepts, it sets no cookies and only
// sends anonymous cookieless pings (GA models the rest). Ad signals stay
// denied for good — this site doesn't advertise through Google.
// Clarity has no such cookieless mode we'd trust, so its script isn't even
// injected until consent is granted.
//
// Leaving the marketing layout via client-side navigation would keep both
// scripts alive in the same document, so links into the client zone are
// plain <a> (full reload), and on unmount GA is switched off with its
// official ga-disable-<ID> flag and Clarity is stopped, as a second line.
export function Analytics({
  gaId,
  clarityId,
}: {
  gaId?: string;
  clarityId?: string;
}) {
  const granted = useConsent()?.analytics === true;

  // Push consent changes made on this page into the already-running tags.
  // (The initial state is applied by the inline GA script below, from
  // localStorage, before gtag even loads.)
  useEffect(() => {
    function onChange(event: Event) {
      const state = (event as CustomEvent<ConsentState>).detail;
      window.gtag?.("consent", "update", {
        analytics_storage: state.analytics ? "granted" : "denied",
      });
      if (state.analytics) {
        // Re-granting after a withdrawal on the same page: the Clarity
        // <Script> below is deduped by id and won't run again.
        window.clarity?.("consent");
      } else {
        window.clarity?.("consent", false);
        deleteAnalyticsCookies();
      }
    }

    window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
  }, []);

  useEffect(() => {
    const flags = window as unknown as Record<string, boolean>;
    const gaFlag = gaId ? `ga-disable-${gaId}` : null;
    if (gaFlag) flags[gaFlag] = false;
    return () => {
      if (gaFlag) flags[gaFlag] = true;
      try {
        window.clarity?.("stop");
      } catch {}
    };
  }, [gaId]);

  // One delegated listener instead of an onClick on every contact link and
  // SiteButton (most of those are Server Components).
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      const method = href.startsWith("tel:")
        ? "phone"
        : href.startsWith("mailto:")
          ? "email"
          : href.includes("wa.me")
            ? "whatsapp"
            : null;

      if (method) {
        track("contact_click", { method, page: window.location.pathname });
      } else if (link.hasAttribute("data-cta")) {
        track("cta_click", {
          label: link.textContent?.trim().slice(0, 100),
          href,
          page: window.location.pathname,
        });
      }
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      {gaId && (
        <>
          <Script id="ga-consent-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=gtag;
gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});
gtag('set','ads_data_redaction',true);
try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)}));if(c&&c.analytics===true){gtag('consent','update',{analytics_storage:'granted'});}}catch(e){}
gtag('js',new Date());
gtag('config',${JSON.stringify(gaId)});`}
          </Script>
          <Script
            id="ga-gtag"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
          />
        </>
      )}

      {clarityId && granted && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(clarityId)});
window.clarity('consent');`}
        </Script>
      )}
    </>
  );
}

// GA sets _ga / _ga_<stream> on the registrable domain, Clarity _clck /
// _clsk; clear them when consent is withdrawn so the withdrawal is real.
function deleteAnalyticsCookies() {
  const host = window.location.hostname;
  const domains = [host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (!name || !/^(_ga|_gid|_clck|_clsk)/.test(name)) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}`;
    }
    document.cookie = `${name}=; Max-Age=0; path=/`;
  }
}
