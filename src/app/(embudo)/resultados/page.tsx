import type { Metadata } from "next";
import { Resultados } from "@/components/embudo/Resultados";

export const metadata: Metadata = { title: "Tus resultados | UGConnect" };

export default function Page() {
  return <Resultados />;
}
