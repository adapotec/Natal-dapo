# Adaptação ao Design System Elo — Natal Solidário Àdapo

## Goal
Integrar visual e estruturalmente o módulo Natal Solidário ao Design System oficial do **Sistema ELO (Instituto Àdapo)**: paleta institucional (`#F2632D`, `#1C9C82`, `#93368F`, `#F9C859`, `#8B4A2E`, `#D64545`), modo fundo imersivo/sutil + dark mode (`ThemeProvider`), Soft Bento (`rounded-2xl` / `rounded-xl`), logos oficiais em `public/logo/` e shell Sidebar retrátil + Topbar do Elo.

## Tasks
- [x] Importar ativos oficiais em `public/logo/` e adotar tokens de `globals.css` + tipografia (`Inter`, `Plus Jakarta Sans`, `IBM Plex Mono`) do Elo
- [x] Implementar `ThemeProvider`, `ThemeToggle`, `MobileNavContext`, `EloLogo`, `Sidebar` e `Topbar` seguindo a arquitetura do Elo
- [x] Padronizar primitivos UI (`Badge`, `Button`, `Card`, `PageHeader`, `Field`, `Modal` Radix, `Alert`, `ProgressStepper`, `TicketStub`, `Skeleton`) aos tokens CSS `--bg-*`, `--text-*`, `--color-*` e `.card-contrast`
- [x] Adaptar Portal Público (`/`), Login (`/login`), Dashboard e telas operacionais (`/app/*`) ao layout e tokens do Elo mantendo 100% da lógica Natal Solidário
- [x] Validar `tsc --noEmit`, `npm run lint`, `npm run build` e `ux_audit.py`

## Done When
- [x] Toda a interface compartilha a identidade oficial do Sistema ELO do Instituto Àdapo sem erros de compilação, lint ou UX.
