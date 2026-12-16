# PRD — Sistema de Gestão: Natal Ádapo

**Versão:** 1.1 (MVP — Especificação Revisada)  
**Status:** Aprovado para Desenvolvimento  
**Stack Principal:** Next.js (App Router, React) + Supabase (PostgreSQL, Auth, RLS, RPC) + Vercel  

---

## 1. Visão Geral do Produto

### 1.1 Resumo
O **Sistema Natal Solidário** é uma aplicação web voltada para a gestão operacional e transparência pública de ações sociais anuais de distribuição de cestas básicas e brinquedos. Ele substitui o controle manual em planilhas por um fluxo estruturado que cobre desde a arrecadação de estoque e chamamento via WhatsApp até a vinculação de senhas físicas (`C<n>` e `B<n>`), gestão de Lista de Espera (total ou parcial) e conferência de entrega no Dia D.

### 1.2 Problema Resolvido
A análise das planilhas históricas da operação (`Senhas Natal 2024.xlsx`, `NATAL ÁDAPO 2025 (1).xlsx` e `BANCO DE DADOS DAS CRIANÇAS.xlsx`) evidenciou gargalos críticos do controle manual:
- **Chamamento lento e sujeito a duplicidade:** Voluntários precisam procurar telefones manualmente (muitas vezes corrompidos em notação científica pelo Excel ou contendo recados textuais) e correm o risco de contatar a mesma família duas vezes ou sofrer bloqueio no WhatsApp por mensagens repetitivas.
- **Logística dupla propensa a erros:** Controlar simultaneamente senhas de adultos (cesta básica) e múltiplas senhas de crianças vinculadas ao mesmo responsável (brinquedos) gerou no passado anotações concatenadas em uma única célula (`46 - 38 - 9 - 18`) e até duplicidade de número de senha entre famílias distintas.
- **Falta de trava de estoque por categoria e transparência:** Risco de distribuir mais senhas do que o estoque real (de cestas ou de brinquedos por faixa etária/gênero) e ausência de um painel público automatizado para prestação de contas à comunidade e doadores.

### 1.3 Objetivos do Produto
1. Automatizar o controle de arrecadação (cestas e brinquedos categorizados nas faixas `0-5`, `6-10` e `11-17`) com trava transacional de estoque e gestão de Lista de Espera (inclusive parcial apenas para brinquedos).
2. Agilizar o chamamento de beneficiários via integração segura com WhatsApp (`wa.me`) usando mensagens rotativas anti-spam e trava contra concorrência.
3. Reduzir o tempo de conferência e entrega no Dia D com interface *mobile-first* e identificação inequívoca por senha prefixada (`C10` para cesta, `B10` para brinquedo).
4. Garantir transparência pública em tempo real (multi-edição) em total conformidade com a LGPD.

---

## 2. Público-Alvo e Perfis de Acesso (RBAC)

Não haverá cadastro aberto (*self-signup*). O acesso autenticado é estritamente controlado por convite/criação do Administrador.

| Perfil | Dispositivo Principal | Permissões e Responsabilidades |
| :--- | :--- | :--- |
| **Público Geral** (Não autenticado) | Celular / Desktop | Visualizar o Portal de Transparência: descrição do projeto, placar em tempo real da edição ativa (dados agregados) e histórico de edições anteriores. **Zero acesso a dados pessoais.** |
| **Voluntário** (Autenticado ativo) | Celular (*Mobile-first*) | Buscar beneficiários; reservar e disparar contato via pop-up do WhatsApp e atualizar status de contato; vincular números de senhas físicas (`C<n>` e `B<n>`); incluir família ou criança na Lista de Espera; editar idade/gênero/necessidades de crianças; realizar check-in de entrega no Dia D mediante apresentação da senha física. |
| **Administrador** (Autenticado ativo) | Desktop / Celular | Acesso total. Criar/gerenciar edições anuais (incluindo local/horário de retirada); importar histórico de anos anteriores; cadastrar/convidar e desativar voluntários (revogando acesso imediato); gerenciar estoque de cestas e brinquedos (entradas e ajustes/estornos); importar planilhas CSV/Excel e cadastrar beneficiários avulsos; gerenciar templates de WhatsApp; cancelar senhas; gerenciar e converter Lista de Espera; executar fluxo de exceção (**Senha Perdida**). |

---

## 3. Escopo do Projeto

### 3.1 Dentro do Escopo (MVP — Versão 1.1)
- Portal Público de Transparência multi-edição (placar atual + histórico importado de 2024/2025 e futuras edições).
- Autenticação restrita (RBAC: Admin e Voluntário) via Supabase Auth com verificação de `ativo = true` em RLS.
- Gestão de Edições (`rascunho`, `ativa`, `encerrada`) com dados operacionais (`local_retirada`, `horario_retirada`, `data_evento`) e importação de resumo histórico.
- Gestão de Estoque de Cestas (entradas e ajustes + origem/doador) e Brinquedos (`masculino`, `feminino`, `unissex` nas faixas **`0-5`**, **`6-10`** e **`11-17`** + origem).
- Importação padronizada de beneficiários via CSV/Excel (com saneamento automático de telefones, regiões e preview de inconsistências) + cadastro individual pelo Admin, partindo da base consolidada em [dados-organizados/](file:///c:/Users/Aroso%20&%20Pontin%20Adv/Desktop/Kayro/Gest%C3%A3o%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo/dados-organizados/relatorio_extracao_e_qualidade.md).
- Gestão de Crianças vinculadas ao responsável (idade, faixa etária, gênero e necessidades especiais/observações).
- Central de Chamamento WhatsApp com templates rotativos vinculados à edição e reserva atômica contra concorrência.
- Vinculação de senhas físicas prefixadas (**`C<numero>`** para cesta e **`B<numero>`** para brinquedo) com trava transacional de estoque e **Lista de Espera desacoplada por tipo** (permitindo retirada da cesta e espera apenas por brinquedo).
- Check-in de Entrega no Dia D (busca rápida por `C<n>` ou `B<n>`, conferência de titular/cônjuge, crianças, necessidades especiais e baixa individual/lote).
- Fluxo exclusivo de Admin para liberação de **Senha Perdida** e cancelamento de senhas com devolução automática ao estoque.

### 3.2 Fora do Escopo (Versões Futuras)
- Disparo automático de mensagens via API Oficial do WhatsApp (Meta Cloud API) ou bots.
- Geração/impressão de senhas com QR Code pelo sistema.
- Portal de autoinscrição para beneficiários ou área logada para doadores com emissão de recibos fiscais.
- Modo 100% offline (PWA com sincronização tardia).

---

## 4. Requisitos Funcionais

### Módulo 1: Portal Público de Transparência
- **RF01 — Painel da Edição Atual:** Como visitante, quero ver o andamento em tempo real da edição ativa (cestas arrecadadas vs. entregues, brinquedos arrecadados vs. entregues, famílias e crianças atendidas) para acompanhar o impacto da ação.
  - *Critérios de Aceite:* Exibir contadores atualizados automaticamente via View/RPC agregada; não trafegar nomes, telefones, endereços ou qualquer dado pessoal.
- **RF02 — Histórico Multi-Edição:** Como visitante, quero consultar os resultados consolidados de anos anteriores (ex.: 2024 e 2025) e entender o projeto.
  - *Critérios de Aceite:* Listar edições `encerrada` com os campos padronizados de `resumo_historico` (calculados pelo sistema ou importados manualmente pelo Admin).

### Módulo 2: Gestão Administrativa, Edições e Estoque
- **RF03 — Gestão de Edições e Usuários:** Como Admin, quero criar novas edições anuais (em modo `rascunho` até ativação), configurar local e horário de retirada, importar totais históricos e gerenciar contas de voluntários.
  - *Critérios de Aceite:* Apenas uma edição pode ter `status = 'ativa'` no banco (garantido por índice único parcial); Admin pode criar/convidar e desativar voluntários (marcando `profiles.ativo = false` e aplicando banimento no Supabase Auth para revogação imediata).
- **RF04 — Controle de Estoque de Cestas:** Como Admin, quero registrar entradas e eventuais ajustes negativos/estornos de cestas informando quantidade e origem (ex.: `"Doação financeira - Empresa X"`) para controlar o limite de senhas.
  - *Critérios de Aceite:* O saldo disponível é calculado em tempo real (`Total Líquido Arrecadado - Senhas de Cesta Ativas ou Entregues`). Não permitir ajuste negativo que reduza o estoque total abaixo das senhas de cesta já ativas/entregues.
- **RF05 — Controle de Estoque de Brinquedos:** Como Admin, quero registrar entradas e ajustes de brinquedos especificando quantidade, gênero (`masculino`, `feminino`, `unissex`), faixa etária oficial (**`0-5`**, **`6-10`**, **`11-17`**) e origem.
  - *Critérios de Aceite:* Exibir saldo total e matriz segmentada `(faixa_etaria × genero)` mostrando `Arrecadado`, `Reservado/Entregue` e `Disponível`.

### Módulo 3: Beneficiários, Importação Padronizada e Crianças
- **RF06 — Importação Padronizada e Cadastro de Beneficiários:** Como Admin, quero importar planilhas CSV/Excel no layout oficial do sistema e também cadastrar famílias individualmente.
  - *Critérios de Aceite:*
    - **Layout Oficial de Importação (1 linha = 1 criança; famílias sem crianças ocupam 1 linha com campos infantis vazios):**
      `nome_responsavel`, `nome_conjuge`, `contato`, `contato_secundario`, `referencia_contato`, `email`, `endereco`, `regiao`, `observacao_familia`, `crianca_nome`, `crianca_idade`, `crianca_faixa_etaria`, `crianca_genero`, `crianca_necessidade`, `crianca_observacao`.
    - O importador deve: (a) agrupar automaticamente linhas da mesma família; (b) converter telefones em notação científica do Excel e sanitizar dígitos; (c) normalizar variações de `regiao`; (d) detectar duplicidades já existentes na edição ativa por nome/telefone; e (e) exibir pré-relatório antes de gravar, destacando registros com `sem_telefone`, `telefone_10_digitos`, `telefone_incompleto` ou `contato_apenas_referencia` sem bloquear a importação das famílias válidas.
- **RF07 — Gestão de Dados das Crianças:** Como Admin ou Voluntário, quero complementar ou corrigir a idade, gênero (`masculino`, `feminino`) e necessidades especiais/observações de cada criança vinculada ao responsável.
  - *Critérios de Aceite:* Ao informar a `idade`, o sistema calcula/sugere automaticamente a `faixa_etaria` (`0-5`, `6-10`, `11-17`, considerando `0` para bebês em meses). Permitir edição rápida inline tanto na ficha da família quanto no modal de vinculação de senha.

### Módulo 4: Central de Chamamento (WhatsApp Anti-Spam)
- **RF08 — Gestão de Templates Rotativos:** Como Admin, quero cadastrar múltiplos modelos de mensagem com variáveis dinâmicas (`{nome}`, `{local}`, `{horario}`).
  - *Critérios de Aceite:* Permitir criar, editar e ativar/desativar templates; `{local}` e `{horario}` são preenchidos automaticamente a partir da edição ativa.
- **RF09 — Reserva Atômica e Disparo Seguro via Pop-up:** Como Voluntário, quero clicar em `"Chamar no WhatsApp"` para sortear um template ativo, reservar o atendimento contra outros voluntários e abrir o `https://wa.me/55...` manualmente no WhatsApp/Web.
  - *Critérios de Aceite:* Ao clicar, uma RPC atômica verifica e atualiza o status de `aguardando_contato` para `mensagem_enviada` (registrando `ultimo_contato_em` e `ultimo_contato_por`) antes de liberar o link `wa.me` (em ação direta ou modal de confirmação instantânea para não acionar bloqueadores de pop-up). Caso outro voluntário já tenha capturado a família milissegundos antes, o sistema aborta e exibe aviso. Permitir também marcar manualmente os status `sem_resposta`, `numero_invalido`, `contato_presencial` (para famílias com recado/sem WhatsApp) ou `desistente`.

### Módulo 5: Vinculação de Senhas (`C<n>` / `B<n>`) e Lista de Espera Parcial
- **RF10 — Vinculação de Senha Física Prefixada:** Como Voluntário ou Admin, quando o beneficiário comparece à sede, quero digitar o número da senha física de cesta (**`C<numero>`**, ex.: `C10`) e das senhas de brinquedo (**`B<numero>`**, ex.: `B10`, uma por criança vinculada).
  - *Critérios de Aceite:*
    - Itens ainda sem senha constam na interface como *Sem senha vinculada*. Ao confirmar, a senha é gravada com `status = 'senha_entregue'`, `vinculada_em` e `vinculada_por`.
    - Normalização automática: entradas como `c010` ou `10` no campo de Cesta convertem-se para `C10`; no campo de Brinquedo, para `B10`.
    - O sistema impede duplicidade de `numero_senha` dentro da mesma edição (exceto senhas explicitamente `cancelada`) e impede vincular mais de 1 senha ativa de cesta por família ou mais de 1 senha ativa de brinquedo por criança.
    - Para vincular uma senha `B<n>`, a criança deve estar com `faixa_etaria` (`0-5`, `6-10` ou `11-17`) e `genero` (`masculino` ou `feminino`) preenchidos.
- **RF11 — Trava de Estoque por Categoria e Lista de Espera Parcial:** Como sistema, devo validar em tempo real o estoque de cestas e o estoque compatível de brinquedos por faixa etária e gênero, direcionando itens sem saldo para a Lista de Espera sem bloquear itens que ainda tenham saldo.
  - *Critérios de Aceite:*
    - **Cesta:** Se `saldo_cestas <= 0`, bloqueia nova senha `C<n>` e oferece inclusão na fila `lista_espera (tipo = 'cesta')`.
    - **Brinquedo (por faixa etária e gênero):** Para uma criança de `(faixa, genero)`, o saldo disponível é `estoque_especifico(faixa, genero) + saldo_unissex(faixa) - senhas_ativas_consumindo(faixa, genero)`. O sistema consome primeiro o estoque específico do gênero; se zerar, utiliza automaticamente o saldo `unissex` da mesma faixa etária. Se ambos zerarem, bloqueia a senha `B<n>` daquela criança e permite incluí-la na fila `lista_espera (tipo = 'brinquedo')`.
    - **Lista de Espera Parcial:** Uma família pode retirar normalmente a senha da cesta (`C10`) e ficar registrada na Lista de Espera **exclusivamente para brinquedo** (de uma ou mais crianças). A ficha da família e a listagem devem exibir selos inequívocos (ex.: `Cesta: C10 (Garantida)` + `Brinquedo (João): Lista de Espera • 6-10 • Masculino`).
    - As filas de espera ficam ordenadas cronologicamente (`created_at` ASC) separadas por Cestas e por Brinquedos (filtráveis por `faixa_etaria` e `genero`) para conversão quando houver nova doação ou cancelamento.

### Módulo 6: Check-in no Dia D e Exceções
- **RF12 — Baixa de Entrega (Voluntário):** Como Voluntário no Dia D, quero digitar o código da senha física recebida (**`C10`** ou **`B10`**), conferir o nome do Responsável (ou Cônjuge), visualizar todas as senhas/crianças e eventuais pendências de Lista de Espera daquela família, e confirmar a entrega.
  - *Critérios de Aceite:* Ao confirmar, o status da(s) senha(s) selecionada(s) passa de `senha_entregue` para `entregue`, registrando `entregue_por` e `entregue_em`. Permite confirmar cesta e brinquedos juntos ou separadamente (entrega parcial).
- **RF13 — Exceção de Senha Perdida (Exclusivo Admin):** Como Admin, quero buscar um beneficiário pelo nome caso tenha perdido o papel da senha física, verificar se ele realmente retirou a senha anteriormente (`status = 'senha_entregue'`) e dar baixa na entrega.
  - *Critérios de Aceite:* Aba/fluxo visível e autorizado apenas para perfil `admin`. Exige confirmação e marca automaticamente `senha_perdida = true` (com campo `observacao_entrega` opcional) para apuração de KPI.

---

## 5. Requisitos Não Funcionais

- **RNF01 — Responsividade (*Mobile-First*):** As telas operacionais de Voluntário (Chamamento, Vinculação de Senha e Check-in Dia D) devem ser otimizadas para uso com uma mão em smartphones (botões grandes, seletores rápidos `C` / `B` com teclado numérico, leitura instantânea de status). Telas de Admin (Importação CSV, Estoque, Configurações) devem ser otimizadas para Desktop sem quebrar em mobile.
- **RNF02 — Performance:** A busca por código de senha (`C<n>` / `B<n>`) no Dia D deve retornar resultados em menos de 500ms em conexões 4G/Wi-Fi padrão, apoiada por índices dedicados em `senhas (edicao_id, numero_senha)` e nas chaves estrangeiras.
- **RNF03 — Segurança, Autenticação e RLS:**
  - Autenticação via Supabase Auth com **Row Level Security (RLS)** ativado e forçado em todas as tabelas de negócio.
  - Funções auxiliares de autorização (`private.is_active_user()`, `private.is_admin()`) definidas em schema `private` não exposto na API pública, com `SECURITY DEFINER SET search_path = ''` e uso de `(select auth.uid())` para cache por consulta, verificando sempre `profiles.ativo = true`.
  - Proteção dupla de rotas `/app/*` no middleware do Next.js e nas políticas de banco.
- **RNF04 — Conformidade com LGPD:**
  - Dados pessoais (nome, telefone, endereço, dados de crianças, necessidades especiais) são estritamente privados e acessíveis apenas a usuários autenticados e ativos (`ativo = true`).
  - O Portal Público (`/`) consome exclusivamente uma `View` ou função `RPC` agregada (`SECURITY DEFINER` retornando apenas totais numéricos), sem jamais expor registros nominais ao cliente anônimo.
- **RNF05 — Integridade Concorrente:** Atualizações de chamamento WhatsApp, vinculação de senhas, validação de estoque por categoria e conversão de lista de espera devem executar em funções PostgreSQL transacionais (`RPC`) com bloqueio transacional (`pg_advisory_xact_lock` por edição/recurso) e constraints únicas parciais para eliminar *race conditions*.

---

## 6. Mapa de Telas e Fluxos de Usuário

### 6.1 Mapa de Rotas Principais
- `/` — **Portal Público de Transparência** (Sobre o projeto, placar da edição ativa, histórico de edições encerradas).
- `/login` — **Acesso Restrito** (Login com e-mail e senha para Voluntários e Admins).
- `/app/dashboard` — **Painel Operacional** (Resumo de estoque de cestas e matriz de brinquedos, senhas emitidas vs. entregues, filas de espera por tipo/faixa etária, alertas de cadastros pendentes).
- `/app/chamamento` — **Central de WhatsApp** (Lista filtrável por `status_contato`, `regiao` e pendência de telefone com reserva atômica e disparo rápido).
- `/app/beneficiarios` — **Gestão de Famílias e Senhas** (Busca, cadastro individual, importação CSV, edição de crianças, vinculação de senhas `C<n>`/`B<n>` e envio para Lista de Espera total/parcial).
- `/app/entrega` — **Check-in Dia D** (Busca rápida por código `C<n>` ou `B<n>`, conferência unificada da família/crianças e baixa; aba de *Senha Perdida* visível apenas para Admin).
- `/app/estoque` — **Arrecadação e Estoque** *(Admin)* (Lançamento de entradas e ajustes de cestas e brinquedos por gênero e faixa etária `0-5`, `6-10`, `11-17`).
- `/app/espera` — **Gestão de Lista de Espera** *(Voluntário consulta / Admin converte)* (Filas cronológicas separadas de `Cesta` e `Brinquedo` por faixa/gênero).
- `/app/admin` — **Configurações** *(Admin)* (Edições anuais, local/horário, importação de histórico, gestão/desativação de usuários e templates de WhatsApp).

### 6.2 Fluxos Críticos Passo a Passo

**Fluxo A: Chamamento, Retirada de Senha e Lista de Espera Parcial**
1. Voluntário acessa `/app/chamamento`, filtra por `aguardando_contato` e clica em **Chamar no WhatsApp**.
2. RPC atômica reserva o beneficiário (`mensagem_enviada`), sorteia um template ativo preenchido com `{nome}`, `{local}`, `{horario}` da edição ativa e abre o `wa.me/55...`.
3. Beneficiário comparece à sede. Voluntário localiza a família em `/app/beneficiarios`.
4. Na tela de vinculação:
   - Se houver estoque de cesta: digita a senha de cesta (ex.: `C10`). Se não houver estoque, clica em **Incluir na Espera (Cesta)**.
   - Para cada criança vinculada: verifica/edita `idade` (faixa `0-5`, `6-10` ou `11-17`) e `genero`. Se houver saldo compatível (gênero específico ou fallback `unissex`), digita a senha do brinquedo (ex.: `B10`). Se o estoque compatível tiver zerado, o botão de senha fica bloqueado para aquela criança e o voluntário clica em **Incluir na Espera (Brinquedo)** — podendo assim a família sair com a senha `C10` garantida e a(s) criança(s) em Lista de Espera específica de brinquedo.
5. Ao confirmar, a RPC transacional valida saldos e unicidade com lock e grava senhas (`status = 'senha_entregue'`) e eventuais itens em `lista_espera`.

**Fluxo B: Entrega no Dia D (Com Senha Física `C<n>` ou `B<n>`)**
1. Voluntário abre `/app/entrega` no celular.
2. Digita o código da senha entregue (ex.: `C10` ou `B10`, com atalho de prefixo `C` / `B` + teclado numérico).
3. Sistema exibe o card completo da família: **Nome do Responsável**, **Nome do Cônjuge**, **Status da Senha buscada**, **Observações / Necessidades Especiais das Crianças**, lista de **todas as senhas da família** (`C...` e `B...`) e eventual aviso claro caso alguma criança esteja em **Lista de Espera (Brinquedo)** (evitando confusão na fila).
4. Voluntário confere documento/identidade, entrega os itens correspondentes e clica em **Confirmar Entrega** (total ou item a item).
5. Status das senhas entregues muda para `entregue` e o placar do Portal Público é atualizado.

**Fluxo C: Exceção de Senha Perdida (Exclusivo Admin)**
1. Beneficiário chega no Dia D sem a senha física e é direcionado ao Admin.
2. Admin acessa `/app/entrega` → aba **Perda de Senha**, busca pelo Nome do Responsável ou Cônjuge.
3. Sistema confirma quais itens estão com `status = 'senha_entregue'` (ainda não `entregue`).
4. Admin entrega a cesta/brinquedos, adiciona observação (opcional) e clica em **Confirmar Entrega (Senha Perdida)**.
5. Sistema dá baixa nos itens selecionados e registra `senha_perdida = true`.

---

## 7. Regras de Negócio e Casos de Borda

1. **Formato e Unicidade de Senha Física:** Toda senha segue estritamente o padrão **`C<numero>`** (cesta, ex.: `C10`) ou **`B<numero>`** (brinquedo, ex.: `B10`), normalizado sem zeros à esquerda (`C010` → `C10`). Não é permitido vincular o mesmo `numero_senha` dentro da mesma `edicao_id` enquanto houver registro não `cancelada`. Adicionalmente, cada família pode ter no máximo 1 senha ativa de cesta e cada criança no máximo 1 senha ativa de brinquedo por edição.
2. **Trava Rígida de Estoque (Cesta vs. Brinquedo por Categoria):** A validação ocorre dentro de transação no PostgreSQL com `pg_advisory_xact_lock`. Para cestas, valida saldo global da edição; para brinquedos, exige `faixa_etaria` (`0-5`, `6-10`, `11-17`) e `genero` (`masculino`, `feminino`) da criança e valida saldo no bucket específico da faixa + saldo remanescente `unissex` da mesma faixa (consumindo o específico primeiro).
3. **Lista de Espera Parcial Desacoplada:** A espera é registrada por item (`cesta` ou `brinquedo` por `crianca_id`) na tabela `lista_espera`, nunca sobrescrevendo o status de contato WhatsApp e nunca bloqueando a retirada da cesta caso apenas o estoque de brinquedo tenha se esgotado. Quando o Admin converte um item da Lista de Espera (por nova doação ou cancelamento), o status da espera muda para `convertida` e vincula-se a nova senha `C<n>` ou `B<n>`.
4. **Cancelamento e Devolução Exata de Estoque:** Apenas o Admin pode cancelar uma senha já vinculada (`status = 'cancelada'`, registrando `cancelada_em`, `cancelada_por` e `motivo_cancelamento`). O cancelamento libera automaticamente 1 unidade de cesta ou 1 unidade do exato bucket `(faixa_etaria_estoque, genero_estoque)` de brinquedo consumido pela senha.
5. **Entrega Parcial e Prevenção de Dupla Entrega:** Cada senha (`C...` e cada `B...`) possui status individual. Se uma senha digitada no Dia D já tiver `status = 'entregue'`, o sistema exibe alerta vermelho em destaque informando **quem entregou e o horário exato** (`entregue_por` e `entregue_em`), bloqueando nova baixa.
6. **Retirada pelo Cônjuge e Contatos Alternativos:** Busca e tela de conferência destacam `nome_conjuge` ao lado de `nome_responsavel`. Para famílias sem WhatsApp próprio, o campo `referencia_contato` exibe o recado (ex.: `"Falar com Joaninha"` / `"Ir na casa"`) na Central de Chamamento.
7. **Tratamento de Planilhas CSV/Excel e Deduplicação:** O importador sanitiza telefones (resolvendo notação científica do Excel como `9.89851E10`, removendo `+55` e separando múltiplos telefones por `/` em `contato` e `contato_secundario`), normaliza nomes de `regiao` e preserva linhas com telefone inválido/ausente em fila de revisão sem travar o lote. Na consolidação de famílias, nomes idênticos ou variações ortográficas com mesmo telefone são unificados, enquanto famílias diferentes que compartilham telefone de parente/vizinho são mantidas separadas com alerta visual.
8. **Faixas Etárias Oficiais de Brinquedos:** Padrão obrigatório em estoque e cadastro infantil: **`0-5`** (inclui bebês com meses/dias = `0` anos), **`6-10`** e **`11-17`**. Crianças cadastradas em base legada com idade `>= 18` anos recebem sinalização de *"Fora da faixa 0-17"* e não consomem estoque de brinquedo sem ajuste manual do Admin.
9. **Atenção a Necessidades Especiais:** O campo `necessidade_especial` da criança (ex.: `Neurodivergente`, `Espectro autista`, `Baixa comunicação verbal`) é exibido em badge de destaque na vinculação de senha e no check-in do Dia D para acolhimento adequado pela equipe.
10. **Revogação Imediata de Voluntários:** Desativar um usuário (`ativo = false`) bloqueia imediatamente todas as leituras e mutações via políticas RLS e aciona o banimento da conta no Supabase Auth.

---

## 8. Arquitetura Técnica e Modelagem de Dados

### 8.1 Stack e Infraestrutura
- **Frontend & BFF:** Next.js (App Router) + React + TypeScript + Tailwind CSS + Lucide Icons.
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Row Level Security, Views/RPCs transacionais).
- **Parse de Planilhas:** Biblioteca `papaparse` (CSV) e `xlsx`/`exceljs` (Excel) no cliente com normalização dedicada e validação via `zod`.
- **Hospedagem e CI/CD:** GitHub integrado à Vercel.

### 8.2 Modelagem de Dados (PostgreSQL / Supabase)

#### `edicoes`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `ano` | `integer` (Unique) | Ano da edição (ex.: `2024`, `2025`, `2026`) |
| `titulo` | `text` | Nome da campanha |
| `status` | `text` | `rascunho`, `ativa`, `encerrada` (`CHECK`) |
| `local_retirada` | `text` (Nullable) | Local padrão usado na variável `{local}` do WhatsApp |
| `horario_retirada` | `text` (Nullable) | Horário padrão usado na variável `{horario}` do WhatsApp |
| `data_evento` | `date` (Nullable) | Data prevista do Dia D |
| `is_historico_importado` | `boolean` | `true` para edições antigas importadas apenas com resumo |
| `resumo_historico` | `jsonb` (Nullable) | JSON padronizado: `{ cestas_arrecadadas, cestas_entregues, brinquedos_arrecadados, brinquedos_entregues, familias_atendidas, criancas_atendidas, detalhes_legado }` |
| `created_at` | `timestamptz` | Data de criação |

> **Constraint Crítica:** Índice único parcial `CREATE UNIQUE INDEX edicoes_unica_ativa_idx ON edicoes (status) WHERE status = 'ativa';`.

#### `profiles` (vinculada a `auth.users`)
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK/FK) | Referência a `auth.users.id` |
| `nome` | `text` | Nome completo do usuário |
| `role` | `text` | `admin`, `voluntario` (`CHECK`) |
| `ativo` | `boolean` | Default `true`. Verificado em todas as policies RLS |
| `created_at` | `timestamptz` | Data de criação |

#### `estoque_cestas`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `edicao_id` | `uuid` (FK, Index) | Referência a `edicoes.id` |
| `tipo_movimento` | `text` | `entrada`, `ajuste_saida` (`CHECK`) |
| `quantidade` | `integer` | Valor positivo (`> 0`); `ajuste_saida` subtrai no cálculo de saldo |
| `origem` | `text` | Ex.: `"Doação financeira - Empresa X"` ou motivo do ajuste |
| `created_by` | `uuid` (FK, Index) | Admin que lançou (`profiles.id`) |
| `created_at` | `timestamptz` | Data do lançamento |

#### `estoque_brinquedos`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `edicao_id` | `uuid` (FK, Index) | Referência a `edicoes.id` |
| `tipo_movimento` | `text` | `entrada`, `ajuste_saida` (`CHECK`) |
| `quantidade` | `integer` | Valor positivo (`> 0`) |
| `genero` | `text` | `masculino`, `feminino`, `unissex` (`CHECK`) |
| `faixa_etaria` | `text` | `0-5`, `6-10`, `11-17` (`CHECK`) |
| `origem` | `text` | Origem da doação ou motivo do ajuste |
| `created_by` | `uuid` (FK, Index) | Admin que lançou (`profiles.id`) |
| `created_at` | `timestamptz` | Data do lançamento |

#### `beneficiarios`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `edicao_id` | `uuid` (FK, Index) | Referência a `edicoes.id` |
| `codigo_legado` | `text` (Nullable) | Identificador de origem da migração (ex.: `FAM-0001`) |
| `nome_responsavel` | `text` | Nome completo do titular |
| `nome_conjuge` | `text` (Nullable) | Nome do cônjuge autorizado a retirar |
| `contato` | `text` (Nullable) | Telefone/WhatsApp principal sanitizado (somente dígitos) |
| `contato_secundario` | `text` (Nullable) | Telefone secundário sanitizado |
| `referencia_contato` | `text` (Nullable) | Instrução alternativa quando não há número direto (ex.: `"Falar com Joaninha"`) |
| `email` | `text` (Nullable) | E-mail de contato (quando informado) |
| `endereco` | `text` (Nullable) | Endereço residencial |
| `regiao` | `text` (Nullable) | Região normalizada (ex.: `Novo Angelim`, `Vila Sapo`, `Angelim Velho`, `Piquizeiro`) |
| `observacao` | `text` (Nullable) | Notas gerais sobre a família |
| `participacoes_anteriores` | `text` (Nullable) | Histórico de campanhas anteriores consolidadas |
| `pendencias_validacao` | `text` (Nullable) | Flags de revisão cadastral (ex.: `TELEFONE_10_DIGITOS`, `SEM_TELEFONE`, `REGIAO_NAO_IDENTIFICADA`) |
| `status_contato` | `text` | `aguardando_contato`, `mensagem_enviada`, `sem_resposta`, `numero_invalido`, `contato_presencial`, `desistente` (`CHECK`) |
| `ultimo_contato_em` | `timestamptz` (Nullable) | Data/hora do último disparo no WhatsApp |
| `ultimo_contato_por` | `uuid` (FK, Nullable, Index) | Voluntário que disparou o contato (`profiles.id`) |
| `created_at` | `timestamptz` | Data de criação |

#### `criancas`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `beneficiario_id` | `uuid` (FK, Index) | Referência a `beneficiarios.id` (`ON DELETE CASCADE`) |
| `codigo_legado` | `text` (Nullable) | Identificador de origem da migração (ex.: `CRI-0001`) |
| `nome` | `text` | Nome da criança |
| `idade` | `integer` (Nullable) | Idade em anos (`0` para bebês em meses/dias) |
| `faixa_etaria` | `text` (Nullable) | `0-5`, `6-10`, `11-17` (`CHECK`, opcional se idade não informada ou `>17`) |
| `genero` | `text` (Nullable) | `masculino`, `feminino` (`CHECK`) |
| `necessidade_especial` | `text` (Nullable) | Ex.: `Neurodivergente`, `Espectro autista`, `Baixa comunicação verbal` |
| `observacao` | `text` (Nullable) | Notas específicas sobre a criança |
| `created_at` | `timestamptz` | Data de criação |

#### `senhas`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `edicao_id` | `uuid` (FK, Index) | Referência a `edicoes.id` |
| `beneficiario_id` | `uuid` (FK, Index) | Referência a `beneficiarios.id` |
| `crianca_id` | `uuid` (FK, Nullable, Index) | `NULL` quando `tipo = 'cesta'`; obrigatório quando `tipo = 'brinquedo'` |
| `tipo` | `text` | `cesta`, `brinquedo` (`CHECK`) |
| `numero_senha` | `text` | Código prefixado padronizado (`C10`, `B10`) |
| `faixa_etaria_estoque` | `text` (Nullable) | Preenchido quando `tipo = 'brinquedo'`: `0-5`, `6-10`, `11-17` |
| `genero_estoque` | `text` (Nullable) | Bucket efetivamente consumido (`masculino`, `feminino` ou `unissex`) para devolução exata em cancelamentos |
| `status` | `text` | `senha_entregue`, `entregue`, `cancelada` (`CHECK`) |
| `senha_perdida` | `boolean` | Default `false`. Marcado como `true` no fluxo de exceção Admin |
| `observacao_entrega` | `text` (Nullable) | Motivo/nota em caso de perda de senha |
| `vinculada_em` | `timestamptz` | Data/hora da retirada da senha na sede |
| `vinculada_por` | `uuid` (FK, Index) | Usuário que vinculou a senha (`profiles.id`) |
| `entregue_em` | `timestamptz` (Nullable) | Data/hora da entrega no Dia D |
| `entregue_por` | `uuid` (FK, Nullable, Index) | Usuário que confirmou a entrega (`profiles.id`) |
| `cancelada_em` | `timestamptz` (Nullable) | Data/hora do cancelamento (Admin) |
| `cancelada_por` | `uuid` (FK, Nullable, Index) | Admin que cancelou (`profiles.id`) |
| `motivo_cancelamento` | `text` (Nullable) | Justificativa do cancelamento |

> **Constraints Críticas em `senhas`:**
> - Formato prefixado: `CHECK ((tipo = 'cesta' AND crianca_id IS NULL AND numero_senha ~ '^C[1-9][0-9]*$') OR (tipo = 'brinquedo' AND crianca_id IS NOT NULL AND faixa_etaria_estoque IN ('0-5','6-10','11-17') AND genero_estoque IN ('masculino','feminino','unissex') AND numero_senha ~ '^B[1-9][0-9]*$'))`
> - Unicidade da senha ativa por edição: `CREATE UNIQUE INDEX senhas_ativas_num_idx ON senhas (edicao_id, numero_senha) WHERE status <> 'cancelada';`
> - Máximo 1 cesta ativa por família na edição: `CREATE UNIQUE INDEX senhas_unica_cesta_familia_idx ON senhas (edicao_id, beneficiario_id) WHERE tipo = 'cesta' AND status <> 'cancelada';`
> - Máximo 1 brinquedo ativo por criança na edição: `CREATE UNIQUE INDEX senhas_unico_brinquedo_crianca_idx ON senhas (edicao_id, crianca_id) WHERE tipo = 'brinquedo' AND status <> 'cancelada';`

#### `lista_espera`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `edicao_id` | `uuid` (FK, Index) | Referência a `edicoes.id` |
| `beneficiario_id` | `uuid` (FK, Index) | Referência a `beneficiarios.id` |
| `crianca_id` | `uuid` (FK, Nullable, Index) | Obrigatório quando `tipo = 'brinquedo'`; `NULL` quando `tipo = 'cesta'` |
| `tipo` | `text` | `cesta`, `brinquedo` (`CHECK`) |
| `faixa_etaria_esperada` | `text` (Nullable) | `0-5`, `6-10`, `11-17` (obrigatório quando `tipo = 'brinquedo'`) |
| `genero_esperado` | `text` (Nullable) | `masculino`, `feminino` (obrigatório quando `tipo = 'brinquedo'`) |
| `status` | `text` | `aguardando`, `convertida`, `cancelada` (`CHECK`) |
| `observacao` | `text` (Nullable) | Contexto da espera (ex.: `"Família já retirou cesta C10; aguarda apenas brinquedo"`) |
| `created_by` | `uuid` (FK, Index) | Usuário que incluiu na fila (`profiles.id`) |
| `created_at` | `timestamptz` | Timestamp para ordenação FIFO estrita |
| `convertida_em` | `timestamptz` (Nullable) | Data/hora de conversão em senha ativa |

> **Constraints Críticas em `lista_espera`:**
> - Evitar duplicidade na fila ativa:
>   - `CREATE UNIQUE INDEX espera_cesta_ativa_idx ON lista_espera (edicao_id, beneficiario_id) WHERE tipo = 'cesta' AND status = 'aguardando';`
>   - `CREATE UNIQUE INDEX espera_brinquedo_ativa_idx ON lista_espera (edicao_id, crianca_id) WHERE tipo = 'brinquedo' AND status = 'aguardando';`

#### `templates_whatsapp`
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | Identificador único |
| `edicao_id` | `uuid` (FK, Nullable, Index) | Referência opcional a `edicoes.id` (`NULL` = template global reutilizável) |
| `titulo` | `text` | Identificação interna do modelo |
| `mensagem` | `text` | Texto com placeholders (`{nome}`, `{local}`, `{horario}`) |
| `ativo` | `boolean` | Define se entra no sorteio rotativo |
| `created_at` | `timestamptz` | Data de criação |

#### `portal_resumo_edicoes` (Tabela Agregada Pública — LGPD-Safe)
| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `edicao_id` | `uuid` (PK/FK) | Referência a `edicoes.id` |
| `ano` | `integer` (Unique) | Ano da edição |
| `titulo` | `text` | Nome da campanha |
| `status` | `text` | `rascunho`, `ativa`, `encerrada` |
| `is_historico_importado` | `boolean` | Indica se vem de resumo histórico |
| `cestas_arrecadadas` | `integer` | Total líquido de cestas arrecadadas |
| `cestas_entregues` | `integer` | Total de cestas entregues |
| `brinquedos_arrecadados` | `integer` | Total líquido de brinquedos arrecadados |
| `brinquedos_entregues` | `integer` | Total de brinquedos entregues |
| `familias_atendidas` | `integer` | Total de famílias atendidas |
| `criancas_atendidas` | `integer` | Total de crianças atendidas |
| `resumo_historico` | `jsonb` (Nullable) | Detalhes adicionais de edições encerradas |
| `updated_at` | `timestamptz` | Última sincronização via trigger |

---

## 9. Métricas de Sucesso (KPIs)

| Métrica | Como Medir | Objetivo |
| :--- | :--- | :--- |
| **Taxa de Efetivação (Cestas e Brinquedos)** | `(Senhas com status = 'entregue' / Senhas com status IN ('senha_entregue', 'entregue')) * 100` *(excluindo `cancelada`, apurada separadamente para `C` e `B`)* | Medir o comparecimento real e eficácia do chamamento. |
| **Índice de Perda de Senha** | `(Entregas com senha_perdida = true / Total de Entregas) * 100` | Quantificar perdas de papel para avaliar melhorias logísticas futuras. |
| **Aproveitamento da Lista de Espera** | Total de itens convertidos (`status = 'convertida'`) em `lista_espera` para `cesta` e para `brinquedo` | Garantir 100% de aproveitamento do estoque arrecadado sem deixar famílias desavisadas. |
| **Zero Bloqueios no WhatsApp** | Número de contas de voluntários banidas durante o chamamento | Validar a eficácia dos templates rotativos + abertura manual (`wa.me`). |
| **Tempo Médio de Check-in** | Amostragem cronometrada na fila do Dia D (ou intervalo entre abertura do card de busca de senha e confirmação da baixa) | Reduzir drasticamente as filas em comparação à planilha anterior. |

---

## 10. Base Histórica Extraída, Organizada e Carregada (`dados-organizados/` + Supabase)

Os arquivos legados de [Banco de dados anterior](file:///c:/Users/Aroso%20&%20Pontin%20Adv/Desktop/Kayro/Gest%C3%A3o%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo/Banco%20de%20dados%20anterior) foram extraídos, cruzados, deduplicados e estruturados em [dados-organizados/](file:///c:/Users/Aroso%20&%20Pontin%20Adv/Desktop/Kayro/Gest%C3%A3o%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo/dados-organizados/relatorio_extracao_e_qualidade.md) e carregados no projeto Supabase (`rofqqlsfbteptuibzdfc`):

- **Cadastros Mestres Consolidados (Edição Ativa `2026`):** `380` famílias únicas (`338` `aguardando_contato`, `30` `numero_invalido`, `12` `contato_presencial`) e `200` crianças únicas (`50` na faixa `0-5`, `76` em `6-10`, `50` em `11-17` e `24` sem idade informada; `88` feminino, `74` masculino e `38` sem gênero informado).
- **Arquivo Pronto para Reimportação/Referência:** [importacao_mvp_beneficiarios.csv](file:///c:/Users/Aroso%20&%20Pontin%20Adv/Desktop/Kayro/Gest%C3%A3o%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo/dados-organizados/importacao_mvp_beneficiarios.csv) (`453` linhas no layout oficial 1-criança-por-linha).
- **Resumos Históricos Carregados em `edicoes` / `portal_resumo_edicoes` (`historico_edicoes_resumo.json`):**
  - **Natal 2024:** `203` famílias cadastradas (`31` em lista de espera), `158` senhas de cesta emitidas, `148` cestas entregues e `18` não entregues.
  - **Natal 2025:** `367` famílias únicas cadastradas, `199` senhas de cesta emitidas, `208` cestas entregues, `152` senhas de brinquedo somadas (`151` números registrados, com duplicidade na senha `98`).
- **Pendências Mapeadas para Revisão da Equipe:** `86` famílias sem região identificada, `61` sem telefone, `50` com telefone compartilhado, `23` com telefone de 10 dígitos (verificar 9º dígito), `12` apenas com referência textual presencial, `7` telefones truncados pelo Excel, `1` responsável ausente e `3` linhas órfãs apenas com telefone em 2025.

---

## 11. Fases de Entrega (Roadmap)

### Sprint 1 — Fundação, Auth e Estoque
- Configuração do repositório Next.js, Supabase (schema completo, constraints, índices de FK, funções `private.*` + RLS, RPCs transacionais com `pg_advisory_xact_lock`) e deploy contínuo na Vercel.
- Autenticação, perfis RBAC (`admin`/`voluntario`) e gestão/desativação imediata de usuários.
- Gestão de Edições (`rascunho`/`ativa`/`encerrada`, local/horário) e Controle de Estoque (Cestas e Brinquedos nas faixas `0-5`, `6-10`, `11-17` e gêneros `masculino`, `feminino`, `unissex`).

### Sprint 2 — Beneficiários, Importação Padronizada e WhatsApp
- Importador de planilhas CSV/Excel no layout oficial (`importacao_mvp_beneficiarios.csv`) com saneamento de telefones/regiões e relatório de pendências + cadastro individual.
- Tela de edição de família e complemento de idade, gênero e necessidades especiais das crianças.
- Cadastro de templates de WhatsApp e Central de Chamamento com reserva atômica anti-duplicidade.

### Sprint 3 — Senhas (`C<n>` / `B<n>`), Lista de Espera Parcial e Dia D
- Vinculação de senhas físicas `C<n>` e `B<n>` com trava transacional por categoria (fallback `unissex`) e inclusão em `lista_espera` desacoplada por tipo (cesta vs. brinquedo).
- Tela de Gestão e Conversão da Lista de Espera.
- Tela *mobile-first* de Check-in no Dia D (busca por `C<n>`/`B<n>`, conferência unificada de família, crianças e lista de espera parcial).
- Fluxo exclusivo de Admin para **Senha Perdida** e cancelamento de senhas com devolução exata de estoque.

### Sprint 4 — Portal Público, Carga Histórica e Testes
- Desenvolvimento do Portal Público de Transparência (consumindo Views/RPCs agregadas seguras).
- Carga das edições históricas de 2024 e 2025 (`historico_edicoes_resumo.json`) e importação da base consolidada após revisão das pendências pela equipe.
- Testes de carga/concorrência com voluntários simulando o Dia D e ajustes finais de UX.
