"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import ExcelJS from "exceljs";
import { z } from "zod";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  calcularFaixaEtaria,
  calcularPendenciasCadastro,
  normalizarGeneroCrianca,
  normalizarRegiao,
  parseIdadeLegada,
  sanitizarCampoTelefone,
} from "@/lib/domain/normalizers";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const RowSchema = z.object({
  nome_responsavel: z.string().min(1),
});

interface ParsedFamily {
  nome_responsavel: string;
  nome_conjuge: string | null;
  contato: string | null;
  contato_secundario: string | null;
  referencia_contato: string | null;
  email: string | null;
  endereco: string | null;
  regiao: string | null;
  observacao: string | null;
  pendencias: string[];
  status_contato: "aguardando_contato" | "numero_invalido" | "contato_presencial";
  isDuplicate: boolean;
  children: Array<{
    nome: string;
    idade: number | null;
    faixa_etaria: "0-5" | "6-10" | "11-17" | null;
    genero: "feminino" | "masculino" | null;
    necessidade_especial: string | null;
    observacao: string | null;
  }>;
}

export function ImportadorCsvModal({
  edicaoId,
  existingNames,
  existingPhones,
  onClose,
}: {
  edicaoId: string;
  existingNames: Set<string>;
  existingPhones: Set<string>;
  onClose: () => void;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [parsedFamilies, setParsedFamilies] = useState<ParsedFamily[] | null>(null);
  const [invalidLines, setInvalidLines] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  function normalizeRowKey(rawRow: Record<string, unknown>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      const cleanK = k
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "_");
      out[cleanK] = v === null || v === undefined ? "" : String(v).trim();
    }
    return out;
  }

  function processRows(rawRows: Record<string, unknown>[]) {
    const familyMap = new Map<string, ParsedFamily>();
    const errs: string[] = [];

    rawRows.forEach((raw, idx) => {
      const r = normalizeRowKey(raw);
      const resp =
        r.nome_responsavel || r.responsavel || r["nome_do_responsavel"] || "";
      const validation = RowSchema.safeParse({ nome_responsavel: resp });
      if (!validation.success) {
        errs.push(`Linha ${idx + 2}: Nome do responsável ausente.`);
        return;
      }

      const phoneRaw = r.contato || r.telefone || r.whatsapp || "";
      const phoneInfo = sanitizarCampoTelefone(phoneRaw);
      const secondaryRaw = r.contato_secundario
        ? sanitizarCampoTelefone(r.contato_secundario).contato
        : null;
      const refRaw = r.referencia_contato || phoneInfo.referenciaContato;
      const addr = r.endereco || null;
      const reg = normalizarRegiao(r.regiao, addr);

      const normResp = resp
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
      const mapKey = `${normResp}::${phoneInfo.contato ?? ""}`;

      if (!familyMap.has(mapKey)) {
        const isDuplicate =
          existingNames.has(normResp) ||
          Boolean(phoneInfo.contato && existingPhones.has(phoneInfo.contato));

        familyMap.set(mapKey, {
          nome_responsavel: resp,
          nome_conjuge: r.nome_conjuge || r.conjuge || null,
          contato: phoneInfo.contato,
          contato_secundario: phoneInfo.contatoSecundario || secondaryRaw,
          referencia_contato: refRaw || null,
          email: r.email || null,
          endereco: addr,
          regiao: reg,
          observacao: r.observacao_familia || r.observacao || null,
          pendencias: [],
          status_contato: phoneInfo.statusSugerido,
          isDuplicate,
          children: [],
        });
      }

      const fam = familyMap.get(mapKey)!;
      const childRaw = r.crianca_nome || r.crianca || r.criancas || "";
      if (childRaw) {
        const names =
          childRaw.includes(",") || childRaw.includes(";")
            ? childRaw
                .split(/[,;]+/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [childRaw];

        for (const cname of names) {
          const idade = parseIdadeLegada(r.crianca_idade || r.idade);
          const faixaExplicit = r.crianca_faixa_etaria || r.faixa_etaria;
          const faixa =
            faixaExplicit === "0-5" ||
            faixaExplicit === "6-10" ||
            faixaExplicit === "11-17"
              ? faixaExplicit
              : calcularFaixaEtaria(idade);
          const genero = normalizarGeneroCrianca(r.crianca_genero || r.genero);

          fam.children.push({
            nome: cname,
            idade,
            faixa_etaria: faixa,
            genero,
            necessidade_especial: r.crianca_necessidade || r.necessidade || null,
            observacao: r.crianca_observacao || null,
          });
        }
      }
    });

    const parsedList = Array.from(familyMap.values()).map((fam) => ({
      ...fam,
      pendencias: calcularPendenciasCadastro({
        nome_responsavel: fam.nome_responsavel,
        endereco: fam.endereco,
        contato: fam.contato,
        referencia_contato: fam.referencia_contato,
        status_contato: fam.status_contato,
        criancas: fam.children,
      }),
    }));

    setInvalidLines(errs);
    setParsedFamilies(parsedList);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null);
    setDoneMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "csv") {
      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => processRows(results.data),
        error: (err) => setErrorMsg(`Erro ao ler CSV: ${err.message}`),
      });
    } else if (ext === "xlsx") {
      try {
        const buffer = await file.arrayBuffer();
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buffer);
        const ws = wb.worksheets[0];
        if (!ws) {
          setErrorMsg("Nenhuma aba encontrada no arquivo Excel.");
          return;
        }
        const headers: string[] = [];
        const rows: Record<string, unknown>[] = [];
        ws.eachRow((row, rowNum) => {
          const vals = row.values as unknown[];
          if (rowNum === 1) {
            for (let i = 1; i < vals.length; i++) {
              headers[i] = vals[i] ? String(vals[i]).trim() : `col_${i}`;
            }
          } else {
            const obj: Record<string, unknown> = {};
            let nonEmpty = false;
            for (let i = 1; i < headers.length; i++) {
              const cellVal = vals[i];
              if (cellVal !== null && cellVal !== undefined && String(cellVal).trim() !== "") {
                nonEmpty = true;
              }
              obj[headers[i]] = cellVal ?? "";
            }
            if (nonEmpty) rows.push(obj);
          }
        });
        processRows(rows);
      } catch (err) {
        setErrorMsg(
          `Erro ao processar Excel: ${err instanceof Error ? err.message : "formato inválido"}`
        );
      }
    } else {
      setErrorMsg("Envie um arquivo .csv ou .xlsx.");
    }
  }

  async function handleConfirmImport() {
    if (!parsedFamilies) return;
    const toInsert = parsedFamilies.filter((f) => !f.isDuplicate);
    if (toInsert.length === 0) {
      setErrorMsg("Todas as famílias deste arquivo já constam na edição ativa.");
      return;
    }

    setImporting(true);
    setErrorMsg(null);
    let insertedFams = 0;
    let insertedChildren = 0;

    for (const fam of toInsert) {
      const { data: ben, error: benErr } = await supabase
        .from("beneficiarios")
        .insert({
          edicao_id: edicaoId,
          nome_responsavel: fam.nome_responsavel,
          nome_conjuge: fam.nome_conjuge,
          contato: fam.contato,
          contato_secundario: fam.contato_secundario,
          referencia_contato: fam.referencia_contato,
          email: fam.email,
          endereco: fam.endereco,
          regiao: fam.regiao,
          observacao: fam.observacao,
          pendencias_validacao: fam.pendencias.length ? fam.pendencias.join("; ") : null,
          status_contato: fam.status_contato,
        })
        .select("id")
        .single();

      if (benErr || !ben) {
        setErrorMsg(`Erro ao inserir ${fam.nome_responsavel}: ${benErr?.message}`);
        setImporting(false);
        return;
      }
      insertedFams++;

      if (fam.children.length > 0) {
        const { error: criErr } = await supabase.from("criancas").insert(
          fam.children.map((c) => ({
            beneficiario_id: ben.id,
            nome: c.nome,
            idade: c.idade,
            faixa_etaria: c.faixa_etaria,
            genero: c.genero,
            necessidade_especial: c.necessidade_especial,
            observacao: c.observacao,
          }))
        );
        if (criErr) {
          setErrorMsg(
            `Erro ao inserir crianças de ${fam.nome_responsavel}: ${criErr.message}`
          );
          setImporting(false);
          return;
        }
        insertedChildren += fam.children.length;
      }
    }

    setImporting(false);
    setDoneMsg(
      `Importação concluída: ${insertedFams} famílias e ${insertedChildren} crianças adicionadas!`
    );
    router.refresh();
  }

  return (
    <Modal
      open={true}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Importar Planilha CSV / Excel"
      description="Layout: 1 linha por criança (nome_responsavel, contato, endereco, regiao, crianca_nome, crianca_idade, crianca_genero...)"
      maxWidthClass="max-w-2xl"
      accent="pine"
    >
      <div className="space-y-4">
        <label
          htmlFor="csv-upload-input"
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-secondary)] p-6 cursor-pointer hover:border-[var(--color-success)] transition"
        >
          <Upload className="h-7 w-7 text-[var(--color-success)] mb-2" />
          <span className="text-sm font-bold text-[var(--text-primary)]">
            Selecionar arquivo .csv ou .xlsx
          </span>
          <span className="text-xs text-[var(--text-secondary)] mt-1">
            Compatível com dados-organizados/importacao_mvp_beneficiarios.csv
          </span>
          <input
            id="csv-upload-input"
            type="file"
            accept=".csv,.xlsx"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        {errorMsg && <Alert variant="error">{errorMsg}</Alert>}
        {doneMsg && <Alert variant="success">{doneMsg}</Alert>}

        {parsedFamilies && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
                <p className="text-xs text-[var(--text-secondary)]">Famílias novas</p>
                <p className="font-display text-xl font-extrabold tabular-nums text-[var(--color-success)]">
                  {parsedFamilies.filter((f) => !f.isDuplicate).length}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
                <p className="text-xs text-[var(--text-secondary)]">Duplicadas</p>
                <p className="font-display text-xl font-extrabold tabular-nums text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]">
                  {parsedFamilies.filter((f) => f.isDuplicate).length}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
                <p className="text-xs text-[var(--text-secondary)]">Linhas com erro</p>
                <p className="font-display text-xl font-extrabold tabular-nums text-[var(--color-danger)]">
                  {invalidLines.length}
                </p>
              </div>
            </div>

            {invalidLines.length > 0 && (
              <div className="max-h-28 overflow-y-auto rounded-xl border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] p-3 text-xs text-[var(--color-danger)] space-y-1">
                {invalidLines.map((l, idx) => (
                  <p key={idx}>{l}</p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={onClose}>
                Fechar
              </Button>
              <Button
                variant="pine"
                disabled={importing || parsedFamilies.every((f) => f.isDuplicate)}
                onClick={handleConfirmImport}
              >
                {importing ? "Importando..." : "Confirmar Importação"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
