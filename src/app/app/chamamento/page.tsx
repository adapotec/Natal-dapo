import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function ChamamentoRedirectPage() {
  redirect("/app/beneficiarios?contato=aguardando_contato");
}
