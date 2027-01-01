"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fechaLima, MAX_PRODUCTO, paseVigente, type Reserva } from "@/lib/embudo/reserva";
import { useReserva, useSesion } from "@/lib/embudo/sesion";
import { trackEvento } from "@/lib/meta-pixel";
import { Icono, LogoEmbudo } from "./piezas";

const PASOS = [
  ["Tu situación actual", "Revisamos cómo te va hoy en Meta Ads y qué contenido estás usando."],
  ["Tu proyección", "Repasamos tus resultados y qué haría falta para hacerlos realidad."],
  ["Tu programa de creadores", "Te mostramos cómo funcionaría en UGConnect para tu marca."],
];

export function Gracias() {
  const router = useRouter();
  const guardada = useReserva();
  // Se fija al entrar: el pase no debe vencer mientras la persona lee la página.
  const [entrada] = useState(() => Date.now());
  const pase = guardada === undefined ? undefined : paseVigente(guardada, entrada);
  const uid = pase?.uid;

  useEffect(() => {
    if (pase === null) router.replace("/calculadora");
  }, [pase, router]);

  useEffect(() => {
    if (!uid) return;
    trackEvento({
      nombre: "Schedule",
      datos: { content_name: "Diagnóstico UGConnect 30 min" },
      eventID: `schedule-${uid}`,
      unaVez: { clave: `ugc_schedule_${uid}`, permanente: true },
    });
  }, [uid]);

  return pase ? <Contenido reserva={pase} /> : <LogoEmbudo />;
}

function Contenido({ reserva }: { reserva: Reserva }) {
  const sesion = useSesion();
  const nombre = sesion?.contacto.nombre.trim();
  const fecha = reserva.inicio ? fechaLima(reserva.inicio) : null;
  const saludo = nombre ? `Listo, ${nombre}.` : "Listo.";

  return (
    <div className="gracias">
      <LogoEmbudo />
      <div className="hero-ok">
        <div className="ok" aria-hidden="true">
          <Icono de="check" />
        </div>
        <h1 className="h1">
          {fecha ? (
            <>
              {saludo} Nos vemos el <span className="accent">{fecha}</span>
            </>
          ) : (
            `${saludo} Tu llamada está agendada`
          )}
        </h1>
        <div className="meta">
          <span>
            <Icono de="video" />
            Videollamada de 30 minutos
          </span>
          {fecha && (
            <span>
              <Icono de="reloj" />
              Hora de Perú
            </span>
          )}
        </div>
        <p className="sub sep-16">Te enviamos la invitación con el link de la reunión a tu correo.</p>
      </div>

      <section className="sec" aria-labelledby="h-llamada">
        <h2 className="h3" id="h-llamada">
          Qué pasará en la llamada
        </h2>
        <div className="card card-flat sep-16">
          <ol className="steps">
            {PASOS.map(([titulo, texto]) => (
              <li key={titulo}>
                <div>
                  <b>{titulo}</b>
                  <span>{texto}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="wsp">
        <span className="ic">
          <Icono de="whatsapp" />
        </span>
        <div>
          <b>Te escribiremos por WhatsApp para confirmar.</b>
          <span>Al número que dejaste en la calculadora.</span>
        </div>
      </div>

      <section className="sec">
        <FormularioProducto uid={reserva.uid} leadId={sesion?.leadId} />
      </section>

      <Link className="back" href="/">
        Volver a la web de UGConnect
      </Link>
    </div>
  );
}

function FormularioProducto({ uid, leadId }: { uid: string; leadId?: string }) {
  const [estado, setEstado] = useState<"listo" | "enviando" | "enviado" | "fallo">("listo");
  const campo = useRef<HTMLInputElement>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const producto = campo.current?.value.trim();
    if (!producto) return campo.current?.focus();
    if (estado === "enviando") return;
    setEstado("enviando");
    try {
      const respuesta = await fetch("/api/embudo/producto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, leadId, producto }),
      });
      setEstado(respuesta.ok ? "enviado" : "fallo");
    } catch {
      setEstado("fallo");
    }
  };

  return (
    <div className="card ask" aria-live="polite">
      {estado === "enviado" ? (
        <p className="sent">
          <Icono de="listo" />
          <span>Gracias, lo revisaremos antes de la llamada.</span>
        </p>
      ) : (
        <form noValidate onSubmit={enviar}>
          <span className="opc">Opcional</span>
          <label htmlFor="producto">¿Qué producto te gustaría impulsar primero?</label>
          <div className="row">
            <input
              className="input"
              id="producto"
              ref={campo}
              maxLength={MAX_PRODUCTO}
              autoComplete="off"
              placeholder="Ej.: crema facial de noche"
            />
            <button type="submit" className="btn" aria-disabled={estado === "enviando"}>
              Enviar
            </button>
          </div>
          {estado === "fallo" && (
            <p className="alert sep-16">No pudimos guardarlo. Vuelve a intentarlo.</p>
          )}
        </form>
      )}
    </div>
  );
}
