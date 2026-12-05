# Hora.

Aplicação de acompanhamento de horas de desenvolvimento. O frontend fica em `frontend/` e a configuração do banco e políticas de acesso ficam em `supabase/`.

## Requisitos

- Node.js 20.19+ ou 22.12+
- Projeto Supabase

## Configuração

1. No painel Supabase, abra o **SQL Editor**, execute [`supabase/schema.sql`](./supabase/schema.sql) e habilite o provedor de autenticação **E-mail**.
2. Para recursos adicionados depois da estrutura inicial, execute separadamente a migração correspondente em `supabase/migrations/`. Para os projetos, execute [`supabase/migrations/002_add_projects.sql`](./supabase/migrations/002_add_projects.sql).
3. Copie `frontend/.env.example` para `frontend/.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os dados do projeto. Use a chave publicável (anon), nunca a `service_role`.
4. Na pasta `frontend`, instale as dependências e inicie o app:

   ```sh
   npm install
   npm run dev
   ```

5. Crie uma conta usando seu e-mail. Se a confirmação de e-mail estiver habilitada no Supabase, confirme o endereço antes de entrar.

## Estrutura

- `frontend/src/components/`: componentes de interface, incluindo autenticação e histórico com busca, filtros e carregamento paginado.
- A tela **Projetos** permite criar projetos e consultar o tempo total e todos os registros vinculados a cada projeto.
- Ao iniciar uma sessão, é possível selecionar um projeto ou deixar o campo como **Sem projeto** para preservar o uso atual.
- `frontend/src/services/`: operações de sessões no Supabase.
- `frontend/src/lib/`: inicialização do cliente Supabase.
- `frontend/src/utils/`: formatação e cálculo do tempo.
- `supabase/schema.sql`: tabela, índices e políticas RLS; cada conta só pode consultar e alterar as próprias sessões.

As sessões guardam o início, as pausas, o fim e os segundos acumulados. Uma política de índice garante que cada usuário tenha no máximo uma sessão em andamento ou pausada.
