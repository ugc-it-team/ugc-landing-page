"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import funFacts from "@/content/embudo/fun-facts.json";
import { elegirFunFact, soles, type FunFacts } from "@/lib/embudo/fun-facts";
import { formatear, interpretar, type Pregunta } from "@/lib/embudo/preguntas";
import type { Numeros } from "@/lib/embudo/proyeccion";
import { Icono, TextoConNegritas } from "./piezas";

type Props = {
  pregunta: Pregunta;
  numeros: Numeros;
  onCambio: (valor: number) => void;
  onSiguiente: () => void;
};

export function PreguntaNumerica({ pregunta: p, numeros, onCambio, onSiguiente }: Props) {
  const valor = numeros[p.campo];
  /** Texto a medio escribir; null cuando la casilla muestra el valor confirmado. */
  const [borrador, setBorrador] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const siguiente = useRef<HTMLButtonElement>(null);
  const detalle = useRef<HTMLDivElement>(null);
  const idAyuda = useId();

  const mostrado = borrador ?? formatear(p, valor);
  const dato = elegirFunFact(funFacts as FunFacts, p.id, numeros);

  const confirmarTexto = () => {
    if (borrador === null) return;
    const nuevo = interpretar(p, borrador);
    if (nuevo !== null) onCambio(nuevo);
    setBorrador(null);
  };

  useEffect(() => {
    if (!abierto) return;
    // Espera a que la tarjeta termine de abrirse para desplazarse hasta el botón.
    const espera = setTimeout(() => {
      siguiente.current?.focus({ preventScroll: true });
      detalle.current?.scrollIntoView({ block: "nearest" });
    }, 360);
    return () => clearTimeout(espera);
  }, [abierto]);

  return (
    <>
      <div className="bigval">
        {p.prefijo && <span>{p.prefijo}</span>}
        <input
          inputMode="decimal"
          autoComplete="off"
          aria-label={p.titulo}
          aria-describedby={idAyuda}
          style={{ width: `${Math.max(2, mostrado.length + 0.4)}ch` }}
          value={mostrado}
          maxLength={14}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setBorrador(e.target.value)}
          onBlur={confirmarTexto}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            confirmarTexto();
            setAbierto(true);
          }}
        />
        {p.sufijo && <span>{p.sufijo}</span>}
      </div>
      <input
        type="range"
        className="slider"
        min={p.min}
        max={p.max}
        step={p.paso}
        value={Math.min(p.max, Math.max(p.min, valor))}
        aria-label={`${p.titulo} (barra)`}
        aria-valuetext={`${p.prefijo ?? ""} ${formatear(p, valor)}${p.sufijo ?? ""}`.trim()}
        onChange={(e) => {
          setBorrador(null);
          onCambio(Number(Number(e.target.value).toFixed(p.decimales)));
        }}
      />
      <div className="range-labels" id={idAyuda}>
        <span>{p.etiquetas[0]}</span>
        <span>{p.etiquetas[1]}</span>
      </div>
      {p.campo === "roas" && (
        <p className="helper" aria-live="polite">
          Vendes {soles(valor * 100)} por cada S/ 100 en anuncios
        </p>
      )}

      {!abierto && (
        <button type="button" className="btn btn-block confirm" onClick={() => setAbierto(true)}>
          Confirmar
        </button>
      )}
      <div className={`reveal${abierto ? " on" : ""}`} aria-live="polite" ref={detalle}>
        <div>
          {abierto && (
            <>
              <aside className="fact" aria-label="Dato curioso" data-variante={dato.id}>
                {dato.logo ? (
                  <Image className="brand-img" src={dato.logo} alt="" width={52} height={52} />
                ) : (
                  <span className="ic">
                    <Icono de="foco" />
                  </span>
                )}
                <div>
                  <span className="kicker">{funFacts.titulo}</span>
                  <p>
                    <TextoConNegritas texto={dato.texto} />
                  </p>
                </div>
              </aside>
              <button type="button" className="btn btn-block" ref={siguiente} onClick={onSiguiente}>
                Siguiente
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
