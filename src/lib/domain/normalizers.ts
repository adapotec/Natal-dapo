import type {
  FaixaEtaria,
  GeneroCrianca,
  SaldoEstoqueResponse,
} from "./constants";

export function calcularFaixaEtaria(idade: number | null | undefined): FaixaEtaria | null {
  if (idade === null || idade === undefined || Number.isNaN(idade) || idade < 0) {
    return null;
  }
  if (idade <= 5) return "0-5";
  if (idade <= 10) return "6-10";
  if (idade <= 17) return "11-17";
  return null;
}

export function parseIdadeLegada(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim().toLowerCase();
  if (!str) return null;
  if (/(mes|dia|bebe|bebê|recem|recém|semana)/.test(str)) {
    return 0;
  }
  const m = str.match(/^(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Math.round(Number(m[1]));
  if (Number.isNaN(n) || n < 0 || n > 25) return null;
  return n;
}

export function normalizarGeneroCrianca(raw: unknown): GeneroCrianca | null {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (["f", "fem", "feminino", "feminina"].includes(s)) return "feminino";
  if (["m", "masc", "masculino", "masculina"].includes(s)) return "masculino";
  return null;
}

export function normalizarNumeroSenha(
  raw: string,
  tipo: "cesta" | "brinquedo"
): string | null {
  const clean = raw.toUpperCase().trim().replace(/\s+/g, "");
  const prefix = tipo === "cesta" ? "C" : "B";
  const withoutPrefix = clean.replace(/^[CB]/, "");
  const digits = withoutPrefix.replace(/^0+/, "");
  if (!/^[1-9][0-9]*$/.test(digits)) {
    return null;
  }
  return `${prefix}${digits}`;
}

export function detectarTipoSenha(raw: string): {
  tipo: "cesta" | "brinquedo" | null;
  codigo: string | null;
} {
  const clean = raw.toUpperCase().trim().replace(/\s+/g, "");
  if (clean.startsWith("C")) {
    return { tipo: "cesta", codigo: normalizarNumeroSenha(clean, "cesta") };
  }
  if (clean.startsWith("B")) {
    return { tipo: "brinquedo", codigo: normalizarNumeroSenha(clean, "brinquedo") };
  }
  return { tipo: null, codigo: null };
}

function phoneQualityRank(digits: string): number {
  if (!digits) return 0;
  if (digits.length === 11) return 3;
  if (digits.length === 10) return 2;
  return 1;
}

export function sanitizarCampoTelefone(raw: unknown): {
  contato: string | null;
  contatoSecundario: string | null;
  referenciaContato: string | null;
  statusSugerido: "aguardando_contato" | "numero_invalido" | "contato_presencial";
  alerta: string | null;
} {
  if (!raw || !String(raw).trim()) {
    return {
      contato: null,
      contatoSecundario: null,
      referenciaContato: null,
      statusSugerido: "aguardando_contato",
      alerta: "Sem telefone",
    };
  }

  const parts = String(raw)
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);

  const nums: string[] = [];
  const refs: string[] = [];

  for (const part of parts) {
    let work = part;
    if (/^\d+(?:\.\d+)?e\d+$/i.test(work)) {
      const parsed = Math.round(Number(work));
      if (!Number.isNaN(parsed)) work = String(parsed);
    } else if (/^\d+\.0$/.test(work)) {
      work = work.slice(0, -2);
    }

    let digits = work.replace(/\D/g, "");
    if (!digits) {
      refs.push(part);
      continue;
    }
    if (digits.length > 11 && digits.startsWith("55")) {
      digits = digits.slice(2);
    }
    if (!nums.includes(digits)) {
      nums.push(digits);
    }
  }

  nums.sort((a, b) => phoneQualityRank(b) - phoneQualityRank(a) || b.length - a.length);

  const primary = nums[0] ?? null;
  const secondary = nums[1] && nums[1].length >= 10 ? nums[1] : null;
  const ref = refs.length ? refs.join(" | ") : null;

  if (!primary) {
    return {
      contato: null,
      contatoSecundario: null,
      referenciaContato: ref,
      statusSugerido: "contato_presencial",
      alerta: "Apenas referência de recado",
    };
  }

  if (primary.length === 11) {
    return {
      contato: primary,
      contatoSecundario: secondary,
      referenciaContato: ref,
      statusSugerido: "aguardando_contato",
      alerta: null,
    };
  }

  return {
    contato: primary,
    contatoSecundario: secondary,
    referenciaContato: ref,
    statusSugerido: "numero_invalido",
    alerta: primary.length === 10 ? "10 dígitos (verificar 9º dígito)" : "Telefone incompleto",
  };
}

export function normalizarRegiao(regiao: unknown, endereco?: unknown): string | null {
  for (const src of [regiao, endereco]) {
    if (!src) continue;
    const low = String(src)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    if (!low) continue;
    if (low.includes("vila sapo")) return "Vila Sapo";
    if (low.includes("alto do angelim")) return "Alto do Angelim";
    if (low.includes("angelim velho")) return "Angelim Velho";
    if (
      low.includes("novo angelim") ||
      low.includes("novo ange") ||
      low.includes("novo amgelim") ||
      low.includes("novo abngelim")
    ) {
      return "Novo Angelim";
    }
    if (low.includes("piquizeiro")) return "Piquizeiro";
    if (low.includes("pao de acucar")) return "Pão de Açúcar";
    if (low.includes("conjunto")) return "Conjunto Angelim";
  }
  const clean = regiao ? String(regiao).trim() : "";
  return clean || null;
}

export function formatarTelefoneBR(digits: string | null | undefined): string {
  if (!digits) return "—";
  const d = digits.replace(/\D/g, "");
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  if (d.length === 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(digits: string, message: string): string {
  const clean = digits.replace(/\D/g, "");
  const full = clean.startsWith("55") ? clean : `55${clean}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

/**
 * Returns available toy stock for a target age band and gender, including unisex fallback.
 */
export function getToySaldoDisponivel(
  saldo: SaldoEstoqueResponse | null,
  faixa: string | null | undefined,
  genero: string | null | undefined
): number {
  if (!saldo || !faixa || !genero) return 0;
  if (genero === "unissex") {
    return (
      saldo.brinquedos_matriz.find(
        (m) => m.faixa_etaria === faixa && m.genero === "unissex"
      )?.disponivel ?? 0
    );
  }
  const esp =
    saldo.brinquedos_matriz.find(
      (m) => m.faixa_etaria === faixa && m.genero === genero
    )?.disponivel ?? 0;
  const uni =
    saldo.brinquedos_matriz.find(
      (m) => m.faixa_etaria === faixa && m.genero === "unissex"
    )?.disponivel ?? 0;
  return esp + uni;
}

const AWAITING_CONFIRMATION_STATUSES = new Set([
  "mensagem_enviada",
  "sem_resposta",
]);

/**
 * Checks whether a beneficiary has an outreach message sent without confirmation yet.
 */
export function isAwaitingWhatsAppConfirmation(statusContato: string): boolean {
  return AWAITING_CONFIRMATION_STATUSES.has(statusContato);
}

/**
 * Builds the contextual WhatsApp message for the beneficiary list button based on status.
 */
export function buildBeneficiarioWhatsAppMessage(
  nomeResponsavel: string,
  statusContato: string
): string {
  const trimmed = nomeResponsavel.trim();
  const firstName =
    trimmed && !trimmed.startsWith("[") ? trimmed.split(/\s+/)[0] : "";
  const greeting = firstName ? `Olá, ${firstName}!` : "Olá!";

  if (isAwaitingWhatsAppConfirmation(statusContato)) {
    return (
      `${greeting} Aqui é da equipe do Natal Solidário Àdapo.\n\n` +
      `Ainda não recebemos sua confirmação na mensagem anterior. ` +
      `Aguardamos uma resposta até as 20h; se não houver retorno, ` +
      `infelizmente teremos que passar a oportunidade para outra pessoa.`
    );
  }

  return `${greeting} Contato da equipe Natal Solidário Àdapo.`;
}

export function traduzirErroRpc(errorMsg: string | undefined): string {
  if (!errorMsg) return "Ocorreu um erro inesperado na operação.";
  if (errorMsg.includes("ESTOQUE_CESTA_ESGOTADO")) {
    return "Estoque de cestas esgotado! Inclua a família na Lista de Espera.";
  }
  if (errorMsg.includes("ESTOQUE_BRINQUEDO_ESGOTADO")) {
    const parts = errorMsg.split(":");
    return `Estoque de brinquedos esgotado para ${parts[1] ?? "esta faixa"} (${parts[2] ?? "gênero"}). Inclua a criança na Lista de Espera.`;
  }
  if (errorMsg.includes("CRIANCA_SEM_FAIXA_OU_GENERO")) {
    return "Preencha a idade/faixa etária e o gênero da criança antes de vincular a senha de brinquedo.";
  }
  if (errorMsg.includes("FAIXA_ESTOQUE_INVALIDA")) {
    return "Faixa etária de estoque inválida. Selecione 0-5, 6-10 ou 11-17.";
  }
  if (errorMsg.includes("GENERO_ESTOQUE_INVALIDO")) {
    return "Categoria de gênero inválida. Selecione Feminino, Masculino ou Unissex.";
  }
  if (errorMsg.includes("FORMATO_SENHA_CESTA_INVALIDO")) {
    return "Código inválido para cesta. Use o padrão C10 (ou apenas o número, ex.: 10).";
  }
  if (errorMsg.includes("FORMATO_SENHA_BRINQUEDO_INVALIDO")) {
    return "Código inválido para brinquedo. Use o padrão B10 (ou apenas o número, ex.: 10).";
  }
  if (errorMsg.includes("senhas_ativas_num_idx")) {
    return "Este número de senha já está vinculado nesta edição.";
  }
  if (errorMsg.includes("senhas_unica_cesta_familia_idx") || errorMsg.includes("FAMILIA_JA_POSSUI_CESTA")) {
    return "Esta família já possui uma senha de cesta vinculada. Para liberar outra, utilize a opção '+ Adicionar cesta extra'.";
  }
  if (errorMsg.includes("senhas_unico_brinquedo_crianca_idx")) {
    return "Esta criança já possui uma senha de brinquedo ativa nesta edição.";
  }
  if (errorMsg.includes("SENHA_JA_ENTREGUE")) {
    const [, num, por, quando] = errorMsg.split(":");
    return `ALERTA DE DUPLA ENTREGA: A senha ${num ?? ""} já foi entregue por ${por ?? "outro voluntário"} em ${quando ?? "data anterior"}.`;
  }
  if (errorMsg.includes("BENEFICIARIO_JA_CONTATADO")) {
    return "Outro voluntário acabou de iniciar o contato com esta família.";
  }
  if (errorMsg.includes("BENEFICIARIO_SEM_TELEFONE_VALIDO")) {
    return "Beneficiário sem telefone válido (10 ou 11 dígitos) para WhatsApp.";
  }
  if (errorMsg.includes("NENHUM_TEMPLATE_ATIVO")) {
    return "Nenhum template de WhatsApp ativo. Peça ao Admin para ativar ao menos um modelo.";
  }
  if (errorMsg.includes("SALDO_CESTA_MENOR_QUE_SENHAS_ATIVAS")) {
    return "Não é possível reduzir o estoque abaixo da quantidade de senhas de cesta já vinculadas.";
  }
  if (errorMsg.includes("SALDO_BRINQUEDO_MENOR_QUE_SENHAS_ATIVAS")) {
    return "Não é possível reduzir este estoque abaixo das senhas de brinquedo já vinculadas nesta faixa/gênero.";
  }
  if (errorMsg.includes("APENAS_ADMIN_PODE_CONFIRMAR_ENTREGA")) {
    return "Apenas Administradores podem confirmar entregas de cestas e brinquedos.";
  }
  if (errorMsg.includes("APENAS_ADMIN_PODE_VINCULAR_SENHA")) {
    return "Apenas Administradores podem vincular ou converter senhas C e B.";
  }
  if (errorMsg.includes("APENAS_ADMIN")) {
    return "Ação restrita a Administradores.";
  }
  if (errorMsg.includes("FAMILIA_POSSUI_SENHA_ATIVA")) {
    return "Esta família possui senha vinculada ou entregue. Cancele as senhas antes de excluir a família.";
  }
  if (errorMsg.includes("CRIANCA_POSSUI_SENHA_ATIVA")) {
    return "Esta criança possui senha de brinquedo vinculada ou entregue. Cancele a senha antes de excluir o cadastro.";
  }
  if (errorMsg.includes("BENEFICIARIO_NAO_ENCONTRADO")) {
    return "Família não encontrada ou já excluída.";
  }
  if (errorMsg.includes("CRIANCA_NAO_ENCONTRADA")) {
    return "Criança não encontrada ou já excluída.";
  }
  return errorMsg;
}

export interface PendenciaCadastroInput {
  nome_responsavel: string | null | undefined;
  endereco: string | null | undefined;
  contato: string | null | undefined;
  referencia_contato?: string | null;
  status_contato?: string | null;
  criancas?: Array<{
    nome: string | null | undefined;
    idade?: number | null;
    faixa_etaria?: string | null;
    genero?: string | null;
  }>;
}

export function calcularPendenciasCadastro(
  input: PendenciaCadastroInput
): string[] {
  const parts: string[] = [];
  const resp = (input.nome_responsavel ?? "").trim();
  const end = (input.endereco ?? "").trim();
  const digits = (input.contato ?? "").replace(/\D/g, "");
  const ref = (input.referencia_contato ?? "").trim();
  const isPresencialOk =
    input.status_contato === "contato_presencial" && ref.length > 0;

  if (!resp || /respons[aá]vel\s+n[aã]o\s+informado/i.test(resp)) {
    parts.push("Responsável não informado");
  }

  if (!end) {
    parts.push("Sem endereço");
  }

  if (input.status_contato === "numero_invalido") {
    if (digits.length === 10) {
      parts.push("Telefone com 10 dígitos (verificar 9º dígito)");
    } else if (digits.length > 0 && digits.length < 11) {
      parts.push("Telefone incompleto");
    } else {
      parts.push("Número inválido");
    }
  } else if (digits.length !== 11 && !isPresencialOk) {
    if (digits.length === 0) {
      parts.push(ref ? "Contato apenas por referência" : "Sem telefone");
    } else if (digits.length === 10) {
      parts.push("Telefone com 10 dígitos (verificar 9º dígito)");
    } else {
      parts.push("Telefone incompleto");
    }
  }

  const incompletas = (input.criancas ?? []).filter(
    (c) =>
      !(c.nome ?? "").trim() ||
      c.idade === null ||
      c.idade === undefined ||
      !c.faixa_etaria ||
      !c.genero
  );
  if (incompletas.length === 1) {
    const cname = (incompletas[0].nome ?? "").trim() || "Sem nome";
    parts.push(`Criança sem idade/gênero (${cname})`);
  } else if (incompletas.length > 1) {
    parts.push(`${incompletas.length} crianças sem idade/gênero`);
  }

  return parts;
}

export function normalizarTextoBusca(
  value: string | null | undefined
): string {
  if (!value) return "";
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function fonetizarTextoBusca(
  value: string | null | undefined
): string {
  const norm = normalizarTextoBusca(value);
  if (!norm) return "";
  return norm
    .split(" ")
    .map((tok) => {
      if (!tok || /^\d+$/.test(tok)) return tok;
      return tok
        .replace(/ph/g, "f")
        .replace(/th/g, "t")
        .replace(/ch(?!r)/g, "x")
        .replace(/qu([ei])/g, "k$1")
        .replace(/c([ei])/g, "s$1")
        .replace(/c/g, "k")
        .replace(/g([ei])/g, "j$1")
        .replace(/z/g, "s")
        .replace(/y/g, "i")
        .replace(/w/g, "v")
        .replace(/(^|[aeiou])h+/g, "$1")
        .replace(/h/g, "")
        .replace(/([a-z])\1+/g, "$1")
        .replace(/n$/g, "m");
    })
    .join(" ");
}

function tokenCorresponde(
  targetNorm: string,
  targetPhon: string,
  tok: string
): boolean {
  if (targetNorm.includes(tok)) return true;
  if (tok.length >= 3) {
    const phonTok = fonetizarTextoBusca(tok);
    return phonTok.length >= 2 && targetPhon.includes(phonTok);
  }
  return false;
}

export function correspondeBuscaTexto(
  query: string,
  fields: Array<string | null | undefined>,
  digitFields: Array<string | null | undefined> = []
): number {
  const trimmed = query.trim();
  if (!trimmed) return 1;

  const queryDigits = trimmed.replace(/\D/g, "");
  if (
    queryDigits.length >= 4 &&
    digitFields.some((df) => (df ?? "").replace(/\D/g, "").includes(queryDigits))
  ) {
    return 90;
  }

  const normQuery = normalizarTextoBusca(trimmed);
  const tokens = normQuery.split(" ").filter(Boolean);
  if (tokens.length === 0) {
    return queryDigits.length > 0 ? 0 : 1;
  }

  const normFields = fields.map(normalizarTextoBusca).filter(Boolean);
  const primaryNorm = normFields[0] ?? "";
  const fullNorm = normFields.join(" ");

  if (primaryNorm.startsWith(normQuery)) return 120;
  if (primaryNorm.includes(normQuery)) return 100;
  if (tokens.every((t) => primaryNorm.includes(t))) return 85;
  if (fullNorm.includes(normQuery)) return 70;
  if (tokens.every((t) => fullNorm.includes(t))) return 55;

  const primaryPhon = fonetizarTextoBusca(fields[0]);
  const fullPhon = fonetizarTextoBusca(fields.filter(Boolean).join(" "));

  if (tokens.every((t) => tokenCorresponde(primaryNorm, primaryPhon, t))) {
    return 40;
  }
  if (tokens.every((t) => tokenCorresponde(fullNorm, fullPhon, t))) {
    return 25;
  }

  return 0;
}
