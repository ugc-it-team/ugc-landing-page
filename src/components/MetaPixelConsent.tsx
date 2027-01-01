"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { esRutaEmbudo } from "@/lib/embudo/rutas";
import {
  aplicarConsentimiento,
  ensureMetaPixel,
  setMetaConsent,
  trackPageView,
  trackWhatsAppClick,
} from "@/lib/meta-pixel";

const STORAGE_KEY = "ugconnect-meta-pixel-consent";
const CHANGE_EVENT = "ugconnect-meta-pixel-consent-change";
type Choice = "loading" | "unset" | "accepted" | "rejected";
let fallbackChoice: Choice = "unset";

function readChoice(): Choice {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "accepted" || stored === "rejected" ? stored : fallbackChoice;
  } catch {
    return fallbackChoice;
  }
}

function subscribeToChoice(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(CHANGE_EVENT, notify);
  };
}

export function MetaPixelConsent() {
  const pathname = usePathname();
  const choice = useSyncExternalStore<Choice>(subscribeToChoice, readChoice, () => "loading");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    if (choice === "loading") return;
    if (choice !== "accepted") {
      setMetaConsent(false);
      aplicarConsentimiento(choice);
      lastTrackedPath.current = null;
      return;
    }

    if (!pathname) return;
    ensureMetaPixel();
    setMetaConsent(true);
    if (lastTrackedPath.current !== pathname) {
      trackPageView();
      lastTrackedPath.current = pathname;
    }
    aplicarConsentimiento(choice);
  }, [choice, pathname]);

  useEffect(() => {
    if (choice !== "accepted") return;

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (anchor?.getAttribute("href")?.startsWith("https://wa.me/")) {
        trackWhatsAppClick();
      }
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [choice]);

  const saveChoice = (next: "accepted" | "rejected") => {
    fallbackChoice = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // La preferencia sigue vigente durante esta visita si el almacenamiento está bloqueado.
    }
    if (next === "rejected") lastTrackedPath.current = null;
    setMetaConsent(next === "accepted");
    window.dispatchEvent(new Event(CHANGE_EVENT));
    setSettingsOpen(false);
  };

  if (choice === "loading") return null;

  const enEmbudo = esRutaEmbudo(pathname);
  const showPanel = choice === "unset" || settingsOpen;

  return (
    <>
      {!showPanel && (
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className={`rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
            // En el embudo va al final de la página: fijo taparía el botón principal.
            enEmbudo
              ? "mx-auto mb-28 block min-h-11 md:mb-8"
              : "fixed bottom-4 left-4 z-[90] shadow-lg sm:bottom-6 sm:left-6"
          }`}
        >
          Configurar cookies
        </button>
      )}
      {/* Deja espacio para llegar con scroll a lo que tapa el aviso. */}
      {showPanel && enEmbudo && <div className="aviso-cookies-espacio h-72" aria-hidden="true" />}
      {showPanel && (
        <section
          aria-label="Preferencias de cookies publicitarias"
          className={`fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-2xl rounded-2xl border border-ink/10 bg-white text-ink shadow-2xl sm:bottom-6 sm:p-6 ${enEmbudo ? "p-4" : "p-5"}`}
        >
          <h2 className="font-display text-lg font-bold">Cookies publicitarias</h2>
          <p className={`mt-2 text-muted ${enEmbudo ? "text-xs leading-normal" : "text-sm leading-relaxed"}`}>
            {enEmbudo
              ? "Si aceptas, usamos el píxel de Meta para medir visitas, clics hacia WhatsApp y el uso de nuestra calculadora, y evaluar nuestras campañas."
              : "Si aceptas, usamos el píxel de Meta para medir visitas y clics hacia WhatsApp desde esta web, y evaluar nuestras campañas."}{" "}
            Puedes cambiar tu elección aquí cuando quieras. {" "}
            <Link className="font-semibold text-brand-700 underline" href="/legal/privacy-policy/#section-8-cookies">
              Política de privacidad
            </Link>
            .
          </p>
          <div className={`flex flex-wrap gap-3 ${enEmbudo ? "mt-3" : "mt-5"}`}>
            <button
              type="button"
              onClick={() => saveChoice("accepted")}
              className="min-h-11 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => saveChoice("rejected")}
              className="min-h-11 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Rechazar
            </button>
          </div>
        </section>
      )}
    </>
  );
}
