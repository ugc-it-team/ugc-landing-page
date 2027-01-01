"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { leerOrigen, type Contacto, type Respuestas } from "@/lib/embudo/lead";
import { INICIALES, PREGUNTAS } from "@/lib/embudo/preguntas";
import {
  cambiarBorrador, guardarOrigen, guardarSesion, leerOrigenGuardado, useBorrador, useSesion,
  vaciarBorrador, type Sesion,
} from "@/lib/embudo/sesion";
import { trackEvento } from "@/lib/meta-pixel";
import { FormularioContacto } from "./FormularioContacto";
import { Icono, LogoEmbudo, Testimonio } from "./piezas";
import { PreguntaNumerica } from "./PreguntaNumerica";

const OPCIONES = [
  {
    id: "canal",
    titulo: "¿Dónde vendes tus productos?",
    sub: "Elige la opción que mejor describa tu marca.",
    opciones: [
      ["ecommerce", "Tienda online propia", "Shopify, WooCommerce u otra plataforma"],
      ["marketplaces", "Marketplaces", "Mercado Libre, Falabella, Amazon u otros"],
      ["ambos", "Tienda online y marketplaces"],
      ["whatsapp-redes", "Solo por WhatsApp y redes sociales"],
      ["otro", "Otro", "Tienda física, distribuidores u otros"],
    ],
  },
  {
    id: "rol",
    titulo: "¿Cuál es tu rol?",
    opciones: [
      ["dueno", "Dueño o fundador"],
      ["marketing", "Gerente o jefe de marketing"],
      ["ecommerce", "Gerente de ecommerce"],
      ["agencia", "Agencia"],
      ["otro", "Otro"],
    ],
  },
  {
    id: "cuando",
    titulo: "¿Cuándo te gustaría empezar?",
    opciones: [
      ["este-mes", "Este mes"],
      ["1-3-meses", "En 1 a 3 meses"],
      ["explorando", "Solo estoy explorando"],
    ],
  },
] as const;

const PASOS = ["bienvenida", ...PREGUNTAS.map((p) => p.id), "canal", "rol", "cuando", "datos", "calculando"];
const TOTAL = 9;
const ESPERA_MS = 2000;
const LIMITE_MS = 15_000;
/** Un doble toque en «Siguiente» no debe elegir la opción que aparece debajo. */
const PAUSA_OPCIONES_MS = 400;

const CONTACTO_VACIO: Contacto = { nombre: "", email: "", pais: "51", whatsapp: "", acepta: false };

async function enviarLead(respuestas: Respuestas, contacto: Contacto, leadId: string) {
  const respuesta = await fetch("/api/embudo/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ respuestas, contacto, origen: leerOrigenGuardado(), leadId }),
    signal: AbortSignal.timeout(LIMITE_MS),
  });
  if (!respuesta.ok) throw new Error(`lead: ${respuesta.status}`);
  return (await respuesta.json()) as Pick<Sesion, "tipo" | "leadId">;
}

export function Calculadora({ editar }: { editar: boolean }) {
  const router = useRouter();
  const sesion = useSesion();
  const [paso, setPaso] = useState(editar ? 1 : 0);
  const borrador = useBorrador();
  const [contactoEditado, setContacto] = useState<Contacto | null>(null);
  const [fallo, setFallo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primeraVez = useRef(true);
  const avance = useRef<ReturnType<typeof setTimeout>>(undefined);

  const montado = useRef(false);
  const inicioPaso = useRef(0);
  const leadId = useRef<string>(undefined);

  // Si ya respondió en esta pestaña, parte de eso.
  const respuestas = { ...INICIALES, ...sesion?.respuestas, ...borrador };
  const contacto = contactoEditado ?? sesion?.contacto ?? CONTACTO_VACIO;
  const actual = PASOS[paso];

  useEffect(() => {
    montado.current = true;
    guardarOrigen(leerOrigen(new URLSearchParams(window.location.search)));
    trackEvento({
      nombre: "ViewContent",
      eventID: `view-${crypto.randomUUID()}`,
      unaVez: { clave: "ugc_evento_view" },
    });
    return () => {
      montado.current = false;
      clearTimeout(avance.current);
    };
  }, []);

  useEffect(() => {
    inicioPaso.current = performance.now();
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    titulo.current?.focus({ preventScroll: true });
  }, [paso]);

  const irA = (nuevo: number) => {
    clearTimeout(avance.current);
    setPaso(nuevo);
  };

  const enviar = async () => {
    const { canal, rol, cuando } = respuestas;
    if (!canal || !rol || !cuando) return irA(PASOS.indexOf(!canal ? "canal" : !rol ? "rol" : "cuando"));
    const completas: Respuestas = { ...respuestas, canal, rol, cuando };
    setFallo(false);
    irA(PASOS.indexOf("calculando"));
    leadId.current ??= crypto.randomUUID(); // el mismo al reintentar
    try {
      const [lead] = await Promise.all([
        enviarLead(completas, contacto, leadId.current),
        new Promise((listo) => setTimeout(listo, ESPERA_MS)),
      ]);
      // Una sola vez por pestaña: recalcular no es un lead nuevo.
      trackEvento({
        nombre: "Lead",
        eventID: `lead-${lead.leadId}`,
        unaVez: { clave: "ugc_evento_lead" },
      });
      if (lead.tipo === "calificado") {
        trackEvento({
          nombre: "LeadCalificado",
          personalizado: true,
          eventID: `lead-calificado-${lead.leadId}`,
          unaVez: { clave: "ugc_evento_lead_calificado" },
        });
      }
      // Si salió de la pantalla durante la espera, no le cambiamos lo que está viendo.
      if (!montado.current) return;
      vaciarBorrador();
      guardarSesion({ respuestas: completas, contacto, ...lead });
      router.push("/resultados");
    } catch {
      setFallo(true);
      irA(PASOS.indexOf("datos"));
    }
  };

  if (actual === "bienvenida") {
    return (
      <section className="intro">
        <LogoEmbudo />
        <span className="kicker">Calculadora gratuita · unos 3 minutos</span>
        <h1 className="h1 sep-8 q-focus" tabIndex={-1} ref={titulo}>
          ¿Cuánto más podrías vender con <span className="accent">creadores de contenido?</span>
        </h1>
        <p className="sub">Responde 8 preguntas rápidas sobre tu marca y obtén:</p>
        <ul className="checks">
          <li>
            <span>
              <b>Tu proyección de ventas a 12 meses</b>, calculada con tus números.
            </span>
          </li>
          <li>
            <span>
              <b>Datos útiles en el camino</b> sobre cómo funciona el Creator Performance Marketing.
            </span>
          </li>
          <li>
            <span>Sin compromiso: tú decides si quieres agendar una llamada.</span>
          </li>
        </ul>
        <button type="button" className="btn btn-block" onClick={() => irA(1)}>
          Empezar
          <Icono de="flecha" />
        </button>
        <p className="note center sep-8">
          +1100 creadores registrados · Tu cuenta de Meta sigue siendo tuya
        </p>
        <div className="card card-flat sep-32">
          <Testimonio de="yakupura" />
        </div>
      </section>
    );
  }

  if (actual === "calculando") {
    return (
      <section className="calc-load" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <h1 className="h2 q" tabIndex={-1} ref={titulo}>
          Calculando tus resultados…
        </h1>
        <ul className="checks">
          <li>Analizando tu inversión y tu ROAS</li>
          <li>Proyectando 12 meses con creadores</li>
          <li className="wait">Preparando tu plan</li>
        </ul>
      </section>
    );
  }

  const numerica = PREGUNTAS.find((p) => p.id === actual);
  const opciones = OPCIONES.find((p) => p.id === actual);
  const porcentaje = Math.round((paso / TOTAL) * 100);
  const encabezado = numerica ??
    opciones ?? {
      titulo: "Tus resultados están listos",
      sub: "Déjanos tus datos para verlos. También te los enviaremos por email.",
    };

  return (
    <section>
      <div className="top">
        <button type="button" className="btn-link" onClick={() => irA(paso - 1)}>
          ← Atrás
        </button>
        <LogoEmbudo chico />
      </div>
      <div className="progress">
        <div className="meta">
          <span>
            Paso {paso} de {TOTAL}
          </span>
          <span>{porcentaje}%</span>
        </div>
        <div className="bar">
          <i style={{ width: `${porcentaje}%` }} />
        </div>
      </div>
      <h1 className="q" id="pregunta" tabIndex={-1} ref={titulo}>
        {encabezado.titulo}
      </h1>
      {"sub" in encabezado && <p className="q-sub">{encabezado.sub}</p>}

      {numerica && (
        <PreguntaNumerica
          key={numerica.id}
          pregunta={numerica}
          numeros={respuestas}
          onCambio={(valor) => cambiarBorrador({ [numerica.campo]: valor })}
          onSiguiente={() => irA(paso + 1)}
        />
      )}

      {opciones && (
        <div className="options" role="group" aria-labelledby="pregunta">
          {opciones.opciones.map(([valor, texto, detalle]) => (
            <button
              key={valor}
              type="button"
              className="opt"
              aria-pressed={respuestas[opciones.id] === valor}
              onClick={() => {
                if (performance.now() - inicioPaso.current < PAUSA_OPCIONES_MS) return;
                cambiarBorrador({ [opciones.id]: valor });
                clearTimeout(avance.current);
                avance.current = setTimeout(() => setPaso(paso + 1), 250);
              }}
            >
              <span className="dot" />
              <span>
                {texto}
                {detalle && <small>{detalle}</small>}
              </span>
            </button>
          ))}
        </div>
      )}

      {actual === "datos" && (
        <FormularioContacto
          contacto={contacto}
          fallo={fallo}
          onCambio={setContacto}
          onEnviar={enviar}
        />
      )}
    </section>
  );
}
