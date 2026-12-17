export const FAIXAS_ETARIAS = ["0-5", "6-10", "11-17"] as const;
export type FaixaEtaria = (typeof FAIXAS_ETARIAS)[number];

export const GENEROS_CRIANCA = ["feminino", "masculino"] as const;
export type GeneroCrianca = (typeof GENEROS_CRIANCA)[number];

export const GENEROS_ESTOQUE = ["feminino", "masculino", "unissex"] as const;
export type GeneroEstoque = (typeof GENEROS_ESTOQUE)[number];

export const STATUS_CONTATO_OPTIONS = [
  "aguardando_contato",
  "mensagem_enviada",
  "confirmado",
  "sem_resposta",
  "numero_invalido",
  "contato_presencial",
  "desistente",
] as const;
export type StatusContato = (typeof STATUS_CONTATO_OPTIONS)[number];

export const STATUS_CONTATO_META: Record<
  StatusContato,
  { label: string; tone: "neutral" | "info" | "warning" | "danger" | "success" }
> = {
  aguardando_contato: { label: "Aguardando contato", tone: "neutral" },
  mensagem_enviada: { label: "Mensagem enviada", tone: "info" },
  confirmado: { label: "Confirmado (vai buscar)", tone: "success" },
  sem_resposta: { label: "Sem resposta", tone: "warning" },
  numero_invalido: { label: "Número inválido / revisar", tone: "danger" },
  contato_presencial: { label: "Contato presencial / recado", tone: "info" },
  desistente: { label: "Desistente", tone: "neutral" },
};

export const GENERO_LABELS: Record<GeneroEstoque, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  unissex: "Unissex",
};

export const REGIOES_CANONICAS = [
  "Novo Angelim",
  "Vila Sapo",
  "Angelim Velho",
  "Alto do Angelim",
  "Piquizeiro",
  "Pão de Açúcar",
  "Conjunto Angelim",
] as const;

export interface SaldoEstoqueResponse {
  cestas: {
    arrecadado: number;
    usadas: number;
    disponivel: number;
  };
  brinquedos_total: {
    arrecadado: number;
    usadas: number;
    disponivel: number;
  };
  brinquedos_matriz: Array<{
    faixa_etaria: FaixaEtaria;
    genero: GeneroEstoque;
    arrecadado: number;
    usadas: number;
    disponivel: number;
  }>;
}
