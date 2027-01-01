"use client";

import { useRef, useState } from "react";
import {
  CAMPOS_CONTACTO, erroresContacto, PAISES, type CampoContacto, type Contacto,
} from "@/lib/embudo/lead";
import { siteConfig } from "@/site.config";

type Props = {
  contacto: Contacto;
  fallo: boolean;
  onCambio: (contacto: Contacto) => void;
  onEnviar: () => void;
};

export function FormularioContacto({ contacto, fallo, onCambio, onEnviar }: Props) {
  const [tocados, setTocados] = useState<ReadonlySet<CampoContacto>>(new Set());
  const form = useRef<HTMLFormElement>(null);
  const errores = erroresContacto(contacto);
  const listo = Object.keys(errores).length === 0;

  const tocar = (...campos: CampoContacto[]) => setTocados((t) => new Set([...t, ...campos]));
  const cambiar = (cambio: Partial<Contacto>) => onCambio({ ...contacto, ...cambio });
  const errorDe = (campo: CampoContacto) => (tocados.has(campo) ? errores[campo] : undefined);
  const aria = (campo: CampoContacto) => ({
    id: `c-${campo}`,
    "aria-invalid": errorDe(campo) ? true : undefined,
    "aria-describedby": errorDe(campo) ? `e-${campo}` : undefined,
  });
  const clase = (campo: CampoContacto) => `field${errorDe(campo) ? " is-error" : ""}`;
  const mensaje = (campo: CampoContacto) =>
    errorDe(campo) && (
      <span className="err" id={`e-${campo}`}>
        {errorDe(campo)}
      </span>
    );

  return (
    <form
      className="form"
      noValidate
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        tocar(...CAMPOS_CONTACTO);
        const primero = CAMPOS_CONTACTO.find((campo) => errores[campo]);
        if (primero) form.current?.querySelector<HTMLElement>(`#c-${primero}`)?.focus();
        else onEnviar();
      }}
    >
      {fallo && (
        <p className="alert" role="alert">
          No pudimos enviar tus datos. Revisa tu conexión y vuelve a intentarlo.
        </p>
      )}
      <div className={clase("nombre")}>
        <label htmlFor="c-nombre">Nombre</label>
        <input
          {...aria("nombre")}
          className="input"
          autoComplete="given-name"
          placeholder="Tu nombre"
          maxLength={100}
          value={contacto.nombre}
          onChange={(e) => cambiar({ nombre: e.target.value })}
          onBlur={() => contacto.nombre.trim() && tocar("nombre")}
        />
        {mensaje("nombre")}
      </div>
      <div className={clase("email")}>
        <label htmlFor="c-email">Email</label>
        <input
          {...aria("email")}
          className="input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nombre@tumarca.com"
          maxLength={254}
          value={contacto.email}
          onChange={(e) => cambiar({ email: e.target.value })}
          onBlur={() => contacto.email.trim() && tocar("email")}
        />
        {mensaje("email")}
      </div>
      <div className={clase("whatsapp")}>
        <label htmlFor="c-whatsapp">WhatsApp</label>
        <div className="phone">
          <select
            className="select"
            aria-label="Código de país"
            autoComplete="tel-country-code"
            value={contacto.pais}
            onChange={(e) => {
              if (contacto.whatsapp) tocar("whatsapp");
              cambiar({ pais: e.target.value });
            }}
          >
            {PAISES.map(([codigo, bandera]) => (
              <option key={codigo} value={codigo}>
                {bandera} +{codigo}
              </option>
            ))}
          </select>
          <input
            {...aria("whatsapp")}
            className="input"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="987 654 321"
            maxLength={40}
            value={contacto.whatsapp}
            onChange={(e) => cambiar({ whatsapp: e.target.value })}
            onBlur={() => contacto.whatsapp.trim() && tocar("whatsapp")}
          />
        </div>
        {mensaje("whatsapp")}
      </div>
      <div className={clase("acepta")}>
        <label className="consent consent-lg">
          <input
            {...aria("acepta")}
            type="checkbox"
            checked={contacto.acepta}
            onChange={(e) => {
              tocar("acepta");
              cambiar({ acepta: e.target.checked });
            }}
          />
          <span>Acepto que UGConnect me contacte por WhatsApp y email sobre mis resultados</span>
        </label>
        {mensaje("acepta")}
      </div>
      {/* Sin `disabled`: al tocarlo debe mostrar qué falta. */}
      <button
        type="submit"
        className={`btn btn-block${listo ? "" : " is-disabled"}`}
        aria-disabled={!listo}
      >
        Ver mis resultados
      </button>
      <p className="note foot-note">
        Tus datos están seguros. Lee nuestra{" "}
        <a href={siteConfig.legal.privacy} target="_blank" rel="noopener">
          Política de privacidad
        </a>
        .
      </p>
    </form>
  );
}
