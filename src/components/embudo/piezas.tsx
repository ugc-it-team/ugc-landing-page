import Image from "next/image";

export function LogoEmbudo({ chico = false }: { chico?: boolean }) {
  return (
    <Image
      className="logo"
      src="/brand/logo-full.png"
      alt="UGConnect"
      width={chico ? 105 : 162}
      height={chico ? 22 : 34}
      loading="eager"
    />
  );
}

const TESTIMONIOS = {
  yakupura: {
    marca: "Yakupura",
    texto:
      "«La campaña de Black Friday fue todo un éxito y nos quedamos sin stock. Logramos subir de 4 creadores a 25 creadores por mes con UGConnect.»",
  },
  "wayra-fit": {
    marca: "Wayra Fit",
    texto:
      "«Hemos podido incrementar en 30% la cantidad de contenido UGC para nuestros canales y hemos podido ordenar nuestra variedad de creadores.»",
  },
};

export function Testimonio({ de }: { de: keyof typeof TESTIMONIOS }) {
  const { marca, texto } = TESTIMONIOS[de];
  return (
    <div className="testi">
      <Image className="brand-img" src={`/embudo/logos/${de}.png`} alt="" width={52} height={52} />
      <blockquote className="quote">
        {texto}
        <cite>{marca}</cite>
      </blockquote>
    </div>
  );
}

/** Convierte solo las <b> de los textos editables; el resto se muestra como texto. */
export function TextoConNegritas({ texto }: { texto: string }) {
  return texto
    .split(/<b>(.*?)<\/b>/)
    .map((parte, i) => (i % 2 ? <b key={i}>{parte}</b> : parte));
}

const trazo = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const DIBUJOS = {
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  equis: <path d="M7 7l10 10M17 7L7 17" />,
  foco: (
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
  ),
  video: (
    <>
      <rect x="2.5" y="6" width="13" height="12" rx="2.5" />
      <path d="M15.5 10.5l6-3.5v10l-6-3.5" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.5-4.3A8.5 8.5 0 1 1 20.5 11.6z" />
      <path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.2-1.2 2 1-.4 1.5c-3.5.4-8.1-4.2-7.7-7.7l1.5-.4 1 2z" />
    </>
  ),
  listo: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7.5 12.5l3 3 6-6.5" />
    </>
  ),
};

export const Icono = ({ de }: { de: keyof typeof DIBUJOS }) => <svg {...trazo}>{DIBUJOS[de]}</svg>;
