# Saúde Fácil Mobile

Aplicativo móvel (React Native com Expo) do Projeto Integrador "Saúde na Palma da Mão", Senac PE, turma 185, equipe Os Dominus.

É o terceiro repositório do projeto. Ele reaproveita a mesma API do front web e segue a mesma identidade visual, as mesmas regras de agendamento e os mesmos textos do front de Laiza.

| Repositório | Função |
| --- | --- |
| `saude-facil-front` | Front web (React + Vite), publicado na Vercel |
| `saude-palma-mao-api` | API REST (Node, Express, PostgreSQL) com a IA de pré-triagem, publicada no Render |
| `saude-facil-mobile` (este) | App móvel React Native, mesmo back-end |

## O que o app faz

Os três perfis do sistema entram pela mesma tela de login. Cada perfil vê só a sua área.

**Paciente**
- Cadastro e login (e-mail ou CPF)
- Marcar consulta em 4 etapas: especialidade, profissional, dia e horário, revisão
- Ajuda para escolher o médico (pergunta guiada)
- Pré-triagem por conversa com IA (`POST /triagens`), com aviso de emergência (192) e botão para marcar a especialidade sugerida
- Minhas consultas, detalhe, cancelamento até 8 horas antes
- Lembrete no Google Agenda, como chegar (mapa), ligar para a clínica e avisar um familiar
- Clínicas e endereços, perfil e tamanho da letra (normal, grande, muito grande)

**Profissional**
- Agenda com filtros (hoje, amanhã, próximas, dia escolhido, situação)
- Confirmar consulta e marcar como realizada
- Abrir e fechar horários de atendimento

**Administrador**
- Painel com resumo do dia
- Consultas de todos os profissionais (inclui cancelar)
- Cadastro de clínicas, profissionais, especialidades e consulta de pacientes

## Como rodar no celular (Expo Go)

Pré-requisitos: Node.js 20 ou mais novo e o app **Expo Go** instalado no celular (Android ou iPhone). O celular e o computador precisam estar na mesma rede Wi-Fi.

```powershell
npm install
npx expo start
```

1. O terminal mostra um QR Code.
2. Android: abra o Expo Go e use "Scan QR code". iPhone: use a câmera do celular e toque no aviso para abrir no Expo Go.
3. Se a rede bloquear a conexão (Wi-Fi de faculdade, por exemplo), use `npx expo start --tunnel` (o Expo pede para instalar o pacote `@expo/ngrok` na primeira vez).

Para ver no navegador do computador: `npx expo start --web`. Na versão web, a API só responde se a origem estiver em `ORIGENS_PERMITIDAS` no Render (por exemplo `http://localhost:8081`). No celular com Expo Go não existe esse bloqueio.

## Configuração da API

Por padrão o app usa a API publicada: `https://saude-palma-mao-api.onrender.com`.

Para apontar para outra API (por exemplo, a API rodando no seu computador), copie `.env.example` para `.env` e troque o endereço:

```
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000
```

Use o IP do computador na rede, não `localhost`, porque o celular não enxerga o `localhost` do computador. O arquivo `.env` não vai para o Git.

Atenção: a API no plano gratuito do Render hiberna depois de 15 minutos sem uso. A primeira chamada pode levar cerca de um minuto, e o app mostra o aviso "O servidor está acordando".

## Contas de teste

O app usa o mesmo banco da API, então as contas são as mesmas do front web. As credenciais de demonstração (paciente, profissional e administrador) são enviadas junto com a entrega, e não ficam neste repositório.

Também é possível criar uma conta de paciente pela opção "Criar minha conta", usando dados fictícios.

## Verificações

```powershell
npm run verificar-tipos
```

Roda o `tsc --noEmit` (conferência de tipos do TypeScript).

## Estrutura

```
src/
  app/                  rotas (Expo Router, uma pasta por perfil)
    index.tsx           login
    cadastro.tsx        cadastro do paciente
    paciente/           início, agendar, consultas, clínicas, perfil, guia, pré-triagem
    profissional/       agenda, horários, conta
    admin/              painel, consultas, clínicas, profissionais, especialidades, pacientes, conta
  api/                  comunicação com a API (mesmos serviços do front web)
  componentes/          botões, campos, avisos, ficha da consulta, menus
  contexto/             sessão (login) e preferências (tamanho da letra)
  utils/                datas (fuso do Recife), máscaras e validações, ações (mapa, lembrete)
  tema.ts               cores e fontes
```

## Decisões de projeto

- **Mesma API, nenhum back-end novo.** O app só consome as rotas que o front web já usa, mais `POST /triagens`.
- **Chave da IA fica só no servidor.** O app nunca recebe nem guarda a chave do Gemini. Ele envia a mensagem para a API, e a API fala com a IA.
- **Sessão guardada com segurança.** O token fica no armazenamento seguro do sistema (Keychain no iPhone, Keystore no Android) via `expo-secure-store`. Na versão web usa o armazenamento do navegador.
- **Acessibilidade para o público idoso.** Letra com três tamanhos, botões com altura mínima de 58 px, fontes Atkinson Hyperlegible e Nunito, ícones sempre com texto, uma decisão por tela no agendamento.
- **Fuso do Recife.** As datas chegam da API em UTC e são mostradas em UTC-3 (sem horário de verão).
- **Sem seletor nativo de data.** Datas e horas usam campos com máscara (dd/mm/aaaa e HH:MM), para funcionar igual no Expo Go, no Android e no iPhone.
- **A IA é orientação inicial, não diagnóstico.** O aviso aparece em toda conclusão da pré-triagem.

## Limitações conhecidas

- Foi testado no Expo Go em celular, com os perfis de paciente, profissional e administrador, contra a API publicada no Render.
- O projeto usa o Expo SDK 58. O Expo Go instalado no celular precisa aceitar essa versão. Se ele reclamar, atualize o Expo Go na loja.
- O lembrete abre o Google Agenda por link (funciona com conta Google). Não grava direto no calendário do aparelho.
- A entrada de voz para falar com a IA não está incluída.
- O comando `npx expo lint` não foi executado (precisa baixar configuração da internet).
