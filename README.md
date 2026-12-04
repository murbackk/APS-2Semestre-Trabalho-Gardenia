
# Gardenia 🌷

## Sobre o projeto

Gardenia é um jogo de jardinagem desenvolvido como projeto acadêmico. Nele, o jogador pode plantar sementes, regar plantas, colher flores, remover plantas e administrar os recursos disponíveis no jardim.

O jogo possui diferentes ambientes, incluindo o jardim inicial e o Dream Garden, além de funcionalidades de cadastro, login, perfil do jogador, ranking e salvamento de progresso.

O projeto permite jogar como visitante, mantendo o progresso armazenado localmente no navegador, ou como usuário autenticado, com os dados persistidos no Supabase.

## Tecnologias utilizadas

- React
- Vite
- JavaScript
- React Router
- Supabase
- Zod
- CSS

## Requisitos para instalação

Antes de executar o projeto, é necessário ter instalado:

- Node.js
- npm
- Git (opcional, para clonar o repositório)
- Uma conta no Supabase

## Como instalar o projeto

1. Clone o repositório ou baixe os arquivos do Gardenia.
2. Abra a pasta do projeto no VS Code.
3. Abra o terminal integrado.
4. Execute o comando para instalar as dependências:

```bash
npm install
```

5. Configure as variáveis de ambiente conforme explicado na seção abaixo.

## Variáveis de ambiente

O Gardenia utiliza duas variáveis de ambiente para realizar a conexão com o Supabase:

| Variável | Descrição |
|---|---|
| VITE_SUPABASE_URL | URL do projeto Supabase |
| VITE_SUPABASE_ANON_KEY | Chave pública anon do Supabase |

Para configurar:

1. Crie uma cópia do arquivo `.env.example`.
2. Renomeie a cópia para `.env`.
3. Preencha os valores com as credenciais do seu projeto Supabase.

Exemplo:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA
```

As credenciais reais não devem ser publicadas no GitHub.

**Importante:** não utilize a chave `service_role` no frontend. O projeto utiliza a chave pública anon/publishable, protegida pelas políticas de segurança do Supabase.

## Configuração do Supabase

O Supabase é utilizado para autenticação, armazenamento do progresso dos usuários e gerenciamento do ranking.

### Preparação do banco de dados

No painel do Supabase:

1. Acesse seu projeto.
2. Entre na opção SQL Editor.
3. Crie uma nova consulta.
4. Execute o script localizado em `DOCUMENTACAO/SUPABASE/schema.sql`.
5. Verifique se as tabelas e políticas foram criadas corretamente.

O Gardenia utiliza as seguintes estruturas:

- **profiles:** armazena o identificador e o nome de exibição dos jogadores.
- **game_progress:** armazena o progresso do jogo, incluindo corações, moedas, inventário e plantas.
- **scores:** armazena a melhor pontuação de cada jogador.
- **submit_score:** função responsável por registrar ou atualizar a pontuação do usuário autenticado.

### Políticas de segurança

As tabelas utilizam Row Level Security (RLS), que controla o acesso aos dados.

As políticas devem garantir que:

- Cada usuário autenticado possa consultar e alterar somente seu próprio progresso.
- Cada usuário possa gerenciar seu próprio perfil.
- Os perfis e as pontuações possam ser consultados para exibição do ranking.
- A pontuação seja registrada por meio da função `submit_score`.

### Autenticação

A autenticação é realizada pelo Supabase Auth.

No painel do Supabase, configure o provedor de autenticação por e-mail de acordo com as necessidades do projeto.

### Atualizações do ranking

O Gardenia utiliza atualizações em tempo real para acompanhar alterações nas tabelas `scores` e `profiles`.

Para isso, habilite essas tabelas na publicação `supabase_realtime`, caso ainda não estejam habilitadas.

**Observação:** o projeto recebido não contém o esquema original do banco Supabase. Portanto, o script SQL fornecido é uma configuração inicial de referência e deve ser comparado com o banco existente antes da execução.

## Como executar a aplicação

Após instalar as dependências e configurar o arquivo `.env`, execute:

```bash
npm run dev
```

O Vite iniciará o servidor de desenvolvimento.

Acesse o endereço exibido no terminal, normalmente:

http://localhost:5173

## Verificação e compilação

Para verificar o código:

```bash
npm run lint
```

Para gerar a versão de produção:

```bash
npm run build
```

Para visualizar a versão de produção localmente:

```bash
npm run preview
```

Os arquivos gerados serão armazenados na pasta `dist`.

## Aplicação publicada

 [Acesse Gardenia](https://aps-2-semestre-trabalho-gardenia.vercel.app)

O endereço público deverá ser atualizado após a publicação do Gardenia em uma plataforma de hospedagem.

## Estrutura do projeto

```text
Gardenia/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── lib/
│   ├── pages/
│   └── services/
├── DOCUMENTACAO/
│   └── SUPABASE
├── .env.example
├── .gitignore
├── index.html
├── package.json
└── README.md
```

## Segurança

- Não publique o arquivo `.env`.
- Não compartilhe credenciais privadas.
- Utilize apenas a chave pública anon/publishable no frontend.
- Mantenha as políticas RLS habilitadas nas tabelas do Supabase.

---
**Projeto Gardenia — APS**
