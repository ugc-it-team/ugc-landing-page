import type { Metadata } from "next";
import { Calculadora } from "@/components/embudo/Calculadora";

export const metadata: Metadata = { title: "Calcula tu crecimiento con creadores | UGConnect" };

export default async function Page({ searchParams }: PageProps<"/calculadora">) {
  const { editar } = await searchParams;
  return <Calculadora editar={editar === "1"} />;
}
