import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { embudoActivo } from "@/lib/embudo/entrega";
import { siteConfig } from "@/site.config";
import "./embudo.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  // El layout raíz apunta la canónica a la landing; aquí no corresponde.
  alternates: {},
};

export default async function EmbudoLayout({ children }: { children: React.ReactNode }) {
  // Se decide en cada petición, para encenderlo sin volver a compilar.
  await connection();
  if (!embudoActivo()) notFound();

  return (
    <div className="embudo">
      <div className="page">
        <div className="glow g1" aria-hidden="true" />
        <div className="glow g2" aria-hidden="true" />
        <main id="contenido" className="wrap">
          {children}
        </main>
        <footer className="foot">
          © {new Date().getFullYear()} UGConnect ·{" "}
          <a href={siteConfig.legal.privacy} target="_blank" rel="noopener">
            Política de privacidad
          </a>
        </footer>
      </div>
    </div>
  );
}
