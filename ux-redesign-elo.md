# Plano de Redesign UX/UI — Sistema ELO Natal Solidário Àdapo

## Objetivo
Reduzir carga cognitiva no painel executivo (`/app/dashboard` estilo Power BI), unificar `/app/chamamento` + `/app/beneficiarios` em um fluxo único de lista densa com ações rápidas de WhatsApp, status e ficha completa, e aplicar melhorias de usabilidade nas telas operacionais (`/entrega`, `/espera`, `/estoque`, `/admin`, `/login` e `/`).

## Entregas
- [x] Auditoria UX/UI completa por tela cruzada com as Leis de Hick, Miller, Fitts e Von Restorff
- [x] Padronizar canvas interno padrão em modo `sutil` (`ThemeProvider` + `layout.tsx`), mantendo `imersivo` opcional no menu
- [x] Redesenhar `/app/dashboard` estilo Power BI (Meta Geral + barra gradiente + 3 KPIs + Funil/Regiões + Distribuição de Brinquedos)
- [x] Unificar `/app/chamamento` e `/app/beneficiarios` em lista densa paginada, indicadores clicáveis, filtros combinados (WhatsApp + família) e `FamiliaFichaModal` editável completo
- [x] Aplicar melhorias em `Sidebar`/`AppShell`, `EntregaClient`, `EsperaClient` (modal Radix no cancelamento + filtro "com estoque"), `EstoqueClient` (matriz por faixa/gênero), `AdminClient`, `login` e `/`
- [x] Validar `tsc --noEmit`, `npm run lint`, `npm run build` e `ux_audit.py`
