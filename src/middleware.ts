import { NextResponse, type NextRequest } from "next/server";
import { estaInstalado, sessaoValida } from "@/lib/auth";
import { chaveApiValida } from "@/lib/api-tokens";

// Porteiro das rotas /api quando o painel fica exposto na internet.
// Liga com PEGA_OFERTA_EXIGIR_LOGIN=1 (sem a variável, nada muda: uso local).
// Passa quem tem sessão do painel ou uma chave de API válida.
export const config = {
  runtime: "nodejs",
  matcher: ["/api/:path*"],
};

const LIVRES = [/^\/api\/auth$/, /^\/api\/cupons\/[^/]+\/reportar$/];

export function middleware(req: NextRequest) {
  if (process.env.PEGA_OFERTA_EXIGIR_LOGIN !== "1") return NextResponse.next();

  const caminho = req.nextUrl.pathname;
  if (LIVRES.some((r) => r.test(caminho))) return NextResponse.next();

  const auth = (req.headers.get("authorization") || "").trim();
  const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  const chave = bearer || (req.headers.get("x-api-key") || "").trim();
  if (chave && chaveApiValida(chave)) return NextResponse.next();

  // O atalho "x-pega-interno" só vale na máquina local; de fora, exige chave.
  if (req.headers.get("x-pega-interno")) {
    return NextResponse.json({ erro: "Chave de API obrigatória." }, { status: 401 });
  }

  // Antes da primeira conta existir, o assistente de instalação usa a API.
  if (!caminho.startsWith("/api/v1/") && !estaInstalado()) return NextResponse.next();

  const sessao = req.cookies.get("po_sessao")?.value;
  if (sessao && sessaoValida(sessao)) return NextResponse.next();

  return NextResponse.json({ erro: "Faça login para continuar." }, { status: 401 });
}
