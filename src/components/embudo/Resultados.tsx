"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { piezasEducativas } from "@/content/embudo/piezas-educativas";
import { miles, soles } from "@/lib/embudo/fun-facts";
import { CANALES, PLAZOS, ROLES } from "@/lib/embudo/lead";
import {
  codigoCalculo, INVERSION_MINIMA, proyectar, type Escenario, type Proyeccion,
} from "@/lib/embudo/proyeccion";
import type { Reserva } from "@/lib/embudo/reserva";
import { guardarReserva, useSesion, type Sesion } from "@/lib/embudo/sesion";
import { siteConfig } from "@/site.config";
import { Agenda } from "./Agenda";
import { Icono, LogoEmbudo, Testimonio } from "./piezas";

const INSTAGRAM = siteConfig.social.instagram;
const veces = (v: number) => `${v.toFixed(2)}x`;

export function Resultados() {
  const router = useRouter();
  const sesion = useSesion();

  useEffect(() => {
    if (sesion === null) router.replace("/calculadora");
  }, [sesion, router]);

  return sesion ? <Contenido sesion={sesion} /> : <LogoEmbudo />;
}

function Contenido({ sesion }: { sesion: Sesion }) {
  const router = useRouter();
  const { respuestas: r, contacto, tipo } = sesion;
  const proyeccion = useMemo(() => proyectar(r), [r]);
  const [agendaAbierta, setAgendaAbierta] = useState(false);
  const [dockVisible, setDockVisible] = useState(false);
  const resultados = useRef<HTMLElement>(null);
  const agenda = useRef<HTMLDivElement>(null);
  const nombre = contacto.nombre.trim();

  // El botón fijo aparece al pasar los resultados y se oculta con el calendario a la vista.
  useEffect(() => {
    if (tipo !== "calificado") return;
    const actualizar = () => {
      const r1 = resultados.current?.getBoundingClientRect();
      const r2 = agenda.current?.getBoundingClientRect();
      if (!r1 || !r2) return;
      const alto = window.innerHeight;
      setDockVisible(r1.bottom < alto && !(r2.top < alto && r2.bottom > 0));
    };
    actualizar();
    window.addEventListener("scroll", actualizar, { passive: true });
    window.addEventListener("resize", actualizar);
    return () => {
      window.removeEventListener("scroll", actualizar);
      window.removeEventListener("resize", actualizar);
    };
  }, [tipo]);

  useEffect(() => {
    if (!agendaAbierta) return;
    agenda.current?.focus({ preventScroll: true });
    agenda.current?.scrollIntoView({ block: "start" });
  }, [agendaAbierta]);

  const notas = [
    `Tipo de lead: ${tipo}`,
    `Código de cálculo: ${codigoCalculo(r)}`,
    `Inversión en Meta: ${soles(r.inversion)} al mes`,
    `ROAS: ${r.roas.toFixed(1)}x · Ticket: ${soles(r.ticket)} · Margen: ${r.margen}%`,
    `Contenidos nuevos al mes: ${r.videos}`,
    `Vende en: ${CANALES[r.canal]}`,
    `Rol: ${ROLES[r.rol]}`,
    `Quiere empezar: ${PLAZOS[r.cuando]}`,
  ].join("\n");

  const calendario = (
    <Agenda
      ref={agenda}
      nombre={nombre}
      email={contacto.email.trim()}
      notas={notas}
      onReserva={(reserva: Reserva) => {
        guardarReserva(reserva);
        router.push("/gracias");
      }}
    />
  );

  return (
    <>
      <LogoEmbudo />
      <span className="kicker">Tu proyección a 12 meses</span>
      <h1 className="h1 sep-8">
        {nombre}, esto es lo que podrías lograr en <span className="accent">12 meses</span>
      </h1>
      <div className="mine">
        <div className="chips" role="group" aria-label="Tus datos">
          <span>Inversión <b>{soles(r.inversion)}</b></span>
          <span>ROAS <b>{r.roas.toFixed(1)}x</b></span>
          <span>Ticket <b>{soles(r.ticket)}</b></span>
          <span>Margen <b>{r.margen}%</b></span>
          <span><b>{miles(r.videos)}</b> {r.videos === 1 ? "video" : "videos"} al mes</span>
          <span>Vende: <b>{CANALES[r.canal]}</b></span>
          <span>Empezar: <b>{PLAZOS[r.cuando]}</b></span>
        </div>
        <Link href="/calculadora?editar=1">Cambiar mis números</Link>
      </div>

      <section className="sec" aria-labelledby="h-resultados" ref={resultados}>
        <h2 className="h2" id="h-resultados">Tus resultados</h2>
        {proyeccion.rentable ? (
          <>
            <p className="note sep-8">
              Ventas al mes 12 con un programa de creadores, frente a seguir igual.
            </p>
            {r.inversion < INVERSION_MINIMA && (
              <p className="note sep-8">
                Calculamos con una inversión de {soles(INVERSION_MINIMA)} al mes, la mínima para
                proyectar.
              </p>
            )}
            <TarjetaEscenario tipo="conservador" proyeccion={proyeccion} />
            <TarjetaEscenario tipo="optimista" proyeccion={proyeccion} />
          </>
        ) : (
          <ParaEscalar proyeccion={proyeccion} margen={r.margen} />
        )}
        <ComoCalculamos />
      </section>

      <section className="sec" aria-labelledby="h-marcas">
        <h2 className="h2" id="h-marcas">Marcas que ya trabajan con creadores</h2>
        <div className="quotes sep-16">
          <Testimonio de="yakupura" />
          <Testimonio de="wayra-fit" />
        </div>
      </section>

      <Comparacion videos={r.videos} proyeccion={proyeccion} />

      {tipo === "calificado" && (
        <section className="sec" aria-labelledby="h-programa">
          <span className="kicker">Tu siguiente paso</span>
          <h2 className="h2 sep-8" id="h-programa">Armemos tu primer programa juntos</h2>
          <p className="note sep-8">Llamada de 30 minutos · gratis · con tus números</p>
          <div className="card card-flat offer">
            <p>
              Revisamos tu proyección y, si decides empezar,{" "}
              <b>configuramos tu cuenta y creamos tu primer programa contigo</b>:
            </p>
            <ul className="checks sep-16">
              <li>Presupuesto del programa</li>
              <li>Cuántos creadores comienzan</li>
              <li>Brief para los creadores</li>
              <li>Primeras postulaciones</li>
            </ul>
          </div>
          <div className="plans" role="group" aria-label="Planes">
            <div className="plan">
              <span className="kicker">Plan semestral</span>
              <strong>S/ 334<small>/mes</small></strong>
              <span className="fine">Compromiso de 6 meses</span>
            </div>
            <div className="plan plan-best">
              <span className="kicker">Plan anual</span>
              <strong>S/ 317<small>/mes</small></strong>
              <span className="fine">Compromiso de 12 meses</span>
            </div>
          </div>
          <p className="note sep-8">
            El servicio se paga desde el primer mes. En la llamada vemos qué plan te conviene.
          </p>
          {calendario}
          <Preguntas />
          <div className="dock" data-visible={dockVisible}>
            <a className="btn" href="#agenda">Elegir mi horario</a>
          </div>
        </section>
      )}

      {tipo === "medio" && (
        <section className="sec" aria-labelledby="h-analisis">
          <span className="kicker">Revisa tu bandeja de entrada</span>
          <h2 className="h2 sep-8" id="h-analisis">Te enviamos tu análisis completo por email</h2>
          <p className="note sep-8">
            Si no lo ves en unos minutos, revisa tu carpeta de spam o promociones. Mientras tanto,
            conoce el modelo:
          </p>
          <TarjetasModelo />
          {agendaAbierta ? (
            <>
              <p className="note sep-24 center">Llamada de 30 minutos · gratis · con tus números</p>
              {calendario}
            </>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-block sep-24"
              onClick={() => setAgendaAbierta(true)}
            >
              Prefiero hablar con alguien
            </button>
          )}
        </section>
      )}

      {tipo === "no-calificado" && (
        <section className="sec" aria-labelledby="h-email">
          <span className="kicker">Revisa tu bandeja de entrada</span>
          <h2 className="h2 sep-8" id="h-email">Te enviamos tu análisis por email</h2>
          <p className="note sep-8">
            {piezasEducativas.length > 0
              ? "Mientras tu marca crece, estas piezas te ayudan a preparar el terreno:"
              : "Mientras tu marca crece, en nuestro Instagram compartimos ideas para preparar el terreno."}
          </p>
          {piezasEducativas.length > 0 && (
            <div className="cards3">
              {piezasEducativas.map((pieza) => (
                <a className="piece" key={pieza.url} href={pieza.url} target="_blank" rel="noopener">
                  <span className="th" aria-hidden="true" />
                  <span>
                    <b>{pieza.titulo}</b>
                    <small>{pieza.canal}</small>
                  </span>
                </a>
              ))}
            </div>
          )}
          <a className="btn btn-ghost btn-block sep-24" href={INSTAGRAM} target="_blank" rel="noopener">
            Ver más en Instagram
          </a>
          <p className="center sep-8">
            <Link className="btn-link" href="/calculadora?editar=1">
              Volver a calcular cuando tu marca crezca →
            </Link>
          </p>
        </section>
      )}
    </>
  );
}

type Rentable = Extract<Proyeccion, { rentable: true }>;

function TarjetaEscenario({
  tipo,
  proyeccion,
}: {
  tipo: "conservador" | "optimista";
  proyeccion: Rentable;
}) {
  const e: Escenario = proyeccion[tipo];
  const optimista = tipo === "optimista";
  const maximo = Math.max(proyeccion.conservador.con, proyeccion.optimista.con, e.hoy);
  const ancho = (v: number) => `${Math.max(1, (v / maximo) * 100).toFixed(1)}%`;
  const ventas = e.con - e.hoy;
  return (
    <article className={`card scen${optimista ? " scen-best" : ""}`}>
      <div className="scen-h">
        <h3 className="kicker">Escenario {tipo}</h3>
        <small>
          {optimista
            ? "Si tus anuncios rinden lo esperado"
            : "Si tus anuncios rinden 10% menos de lo esperado"}
        </small>
      </div>
      {ventas > 0 ? (
        <p className="big">
          +{soles(ventas)}
          <small>en ventas adicionales al mes 12, frente a seguir igual</small>
        </p>
      ) : (
        <p className="big">
          Sin cambios
          <small>en este escenario, tus ventas no suben frente a seguir igual</small>
        </p>
      )}
      <div className="chart">
        <div className="row">
          <div className="lab"><span>Seguir igual</span><b>{soles(e.hoy)}/mes</b></div>
          <div className="track"><div className="fill hoy" style={{ width: ancho(e.hoy) }} /></div>
        </div>
        <div className="row">
          <div className="lab"><span>Con creadores</span><b>{soles(e.con)}/mes</b></div>
          <div className="track"><div className="fill ugc" style={{ width: ancho(e.con) }} /></div>
        </div>
      </div>
      <div className="kpis">
        <div className="wide">
          <small>Ganancia adicional en 12 meses, después de ads, creadores y producto</small>
          <strong>{e.ganancia > 0 ? `+${soles(e.ganancia)}` : "Sin ganancia adicional"}</strong>
        </div>
        <div><small>Inversión mensual en Meta al mes 12</small><strong>{soles(e.inversion)}</strong></div>
        <div><small>Videos testeados en 12 meses</small><strong>{miles(e.videos12)}</strong></div>
        <div className="wide">
          <small>Creadores activos en tu programa al mes 12</small>
          <strong>{miles(e.creadores)}</strong>
        </div>
      </div>
    </article>
  );
}

/** Reemplaza a los escenarios cuando crecer no sería rentable. Textos de la landing de la entrega. */
function ParaEscalar({
  proyeccion: p,
  margen,
}: {
  proyeccion: Extract<Proyeccion, { rentable: false }>;
  margen: number;
}) {
  const faltaRoas = p.roas < p.objetivo;
  return (
    <article className="card scen scen-best">
      <h3 className="kicker">Lo que necesitas para escalar</h3>
      <p className="big">
        {faltaRoas ? `ROAS ${veces(p.objetivo)}` : "Revisemos tu caso"}
        <small>
          {faltaRoas
            ? `para subir tu inversión con un margen de ${margen}%`
            : "tus números necesitan un plan a medida"}
        </small>
      </p>
      <p className="need">
        {faltaRoas ? (
          <>
            Con tu margen, cada sol en Meta tiene que traer{" "}
            <b>S/ {p.equilibrio.toFixed(2)} en ventas</b> solo para no perder plata, y{" "}
            {veces(p.objetivo)} para escalar con margen de seguridad. Hoy estás en{" "}
            <b>{veces(p.roas)}</b>: antes de subir inversión hay que encontrar creativos que vendan
            más.
          </>
        ) : (
          "Con estos supuestos, subir la inversión no mejora tu ganancia en 12 meses."
        )}
      </p>
      <div className="kpis">
        <div><small>Tu ROAS hoy</small><strong>{veces(p.roas)}</strong></div>
        <div><small>Equilibrio</small><strong>{veces(p.equilibrio)}</strong></div>
        <div className="wide"><small>ROAS para escalar</small><strong>{veces(p.objetivo)}</strong></div>
      </div>
    </article>
  );
}

function ComoCalculamos() {
  return (
    <details className="how">
      <summary>Cómo calculamos esto</summary>
      <div className="body">
        <p>Usamos tus respuestas y el mismo modelo de la calculadora de UGConnect. Supuestos principales:</p>
        <ul>
          <li><b>Tu inversión en Meta aumenta:</b> sube 30% al mes solo cuando tu ROAS supera el objetivo; si no, se mantiene.</li>
          <li><b>ROAS objetivo para escalar:</b> lo que cuesta cada sol en Meta según tu margen, más un 15% de margen de seguridad.</li>
          <li><b>Testeo:</b> S/ 25 de inversión para probar cada video; 15% de los videos resultan ganadores y rinden unos 3 meses antes de cansarse.</li>
          <li><b>Rendimiento al escalar:</b> el ROAS baja 10% cada vez que la inversión se duplica (desde S/ 8,000 al mes) y sube hasta 25% con más videos probados.</li>
          <li><b>Programa de creadores:</b> con menos de S/ 5,000 al mes, 3 creadores con pago por video; desde S/ 5,000, programa por comisión (15% de la inversión en cada video, con tope).</li>
          <li><b>Costos incluidos en la ganancia:</b> anuncios, pago a creadores, producto enviado a creadores y la tarifa de UGConnect.</li>
          <li><b>Escenario conservador:</b> tus anuncios rinden 10% menos de lo esperado. <b>Optimista:</b> rinden lo esperado.</li>
        </ul>
        <p className="warn">
          Son estimaciones con supuestos de mercado, no garantías de resultados. La proyección asume
          que tu marca aumenta su inversión en Meta; tú decides tu estrategia.
        </p>
      </div>
    </details>
  );
}

function Comparacion({ videos, proyeccion }: { videos: number; proyeccion: Proyeccion }) {
  const filas = [
    {
      titulo: "Tiempo",
      hoy: "Buscas creadores, coordinas por chat y persigues cada entrega a mano.",
      programa: "Los creadores postulan a tu programa y entregan sus videos en la plataforma.",
    },
    {
      titulo: "Riesgo al pagar",
      hoy: "Pagas por adelantado, antes de saber si el video va a vender.",
      programa: "Pagas por video entregado o como comisión sobre lo que decides invertir en cada video.",
    },
  ];
  // Sin proyección no hay una cifra de videos que mostrar.
  if (proyeccion.rentable) {
    const meses = [proyeccion.conservador.videosMes, proyeccion.optimista.videosMes];
    const [menos, mas] = [Math.min(...meses), Math.max(...meses)];
    filas.push({
      titulo: "Contenido que testeas",
      hoy: `Hoy: ${miles(videos)} ${videos === 1 ? "video nuevo" : "videos nuevos"} al mes.`,
      programa: `Al mes 12: ${menos === mas ? miles(mas) : `${miles(menos)} a ${miles(mas)}`} videos testeados al mes.`,
    });
  }
  return (
    <section className="sec" aria-labelledby="h-comparacion">
      <h2 className="h2" id="h-comparacion">Hoy vs tu programa creado en UGConnect</h2>
      <p className="note sep-8">
        Gestionar creadores por WhatsApp y Excel, frente a tenerlos en tu programa de UGConnect.
      </p>
      <div className="vs">
        {filas.map((fila) => (
          <div className="vs-row" key={fila.titulo}>
            <h3>{fila.titulo}</h3>
            <div className="cols">
              <div className="c no"><Icono de="equis" /><div><b>Hoy</b>{fila.hoy}</div></div>
              <div className="c si"><Icono de="check" /><div><b>Tu programa en UGConnect</b>{fila.programa}</div></div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const PREGUNTAS_FRECUENTES = [
  ["¿Cómo sé que funciona y que mi inversión no será en vano?", "Los creadores se convierten en el motor creativo de tu cuenta de Meta Ads: producen videos, tú los pruebas y solo escalas los que venden. La decisión de invertir más siempre es tuya o de quien optimiza tu cuenta, y el pago a los creadores es proporcional a esas decisiones. Así, ninguna de las partes gana a costa de la otra."],
  ["¿Cómo sé cuánto pagarle a cada creador?", "Cada video que se sube desde la plataforma lleva un identificador único que lo conecta con tu cuenta de Meta. Así trazamos las ventas que genera cada creador y, según la comisión que definas en tu programa, la plataforma calcula y reporta el pago que le corresponde."],
  ["¿Qué pasa si un creador no rinde como espero?", "Tú controlas quién forma parte de tu programa: puedes aceptar o retirar creadores en cualquier momento y quedarte con el grupo que mejores resultados te da."],
  ["¿Y si un creador deja de responder?", "Abres un ticket desde la plataforma y nuestro equipo se encarga de tomar las medidas del caso. Mientras tanto, puedes retirarlo de tu programa para que no afecte tu operación."],
  ["¿Puedo tener más de un programa a la vez?", "Sí. Puedes crear todos los programas que necesites, tanto para contenido orgánico como para anuncios pagados."],
];

function Preguntas() {
  return (
    <section className="sec" aria-labelledby="h-faq">
      <h2 className="h3" id="h-faq">Preguntas frecuentes</h2>
      <div className="faq sep-16">
        {PREGUNTAS_FRECUENTES.map(([pregunta, respuesta]) => (
          <details key={pregunta}>
            <summary>{pregunta}</summary>
            <p>{respuesta}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

const CASOS = [
  ["JiYu", "De 50K a 2.5M al mes en 6 meses"],
  ["Final Boss Sour", "De 300K a 2.1M al mes en 6 meses · CPA de $35 a $20"],
  ["Sand Cloud", "+40% en revenue"],
  ["Kiaura Eyewear", "De 350K a 2.1M al mes en 6 meses · CPA de $95 a $80"],
];

function TarjetasModelo() {
  return (
    <div className="cards3">
      <article className="card">
        <span className="kicker">1 · El modelo</span>
        <h3 className="sep-8">Cómo funciona el Creator Performance Marketing</h3>
        <p className="note sep-8">
          Los creadores producen videos, tú los pruebas en Meta Ads y escalas los que venden. El pago
          a cada creador sigue a esas decisiones. Casos del modelo en otras marcas:
        </p>
        <ul className="cases">
          {CASOS.map(([marca, resultado]) => (
            <li key={marca}><b>{marca}</b><span>{resultado}</span></li>
          ))}
        </ul>
        <p className="fine sep-8">Casos del modelo en otros mercados. No son clientes de UGConnect.</p>
      </article>
      <article className="card">
        <span className="kicker">2 · Contenido</span>
        <h3 className="sep-8">Ejemplos de contenido de creadores</h3>
        <p className="note sep-8">Videos creados por creadores en la plataforma.</p>
        <div className="reels" role="group" aria-label="Videos creados en UGConnect" tabIndex={0}>
          {[1, 2, 3, 4, 5].map((n) => (
            <div className="reel" key={n}>
              <Image src={`/embudo/videos/video-0${n}.jpg`} alt={`Video de creador ${n}`} width={118} height={210} />
            </div>
          ))}
        </div>
      </article>
      <article className="card">
        <span className="kicker">3 · Testimonios</span>
        <h3 className="sep-8">Marcas que usan UGConnect</h3>
        <div className="quotes">
          <Testimonio de="yakupura" />
          <Testimonio de="wayra-fit" />
        </div>
      </article>
    </div>
  );
}
