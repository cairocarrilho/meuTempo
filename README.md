# Hora.

Aplicação de acompanhamento de horas de desenvolvimento. O frontend fica em `frontend/` e a configuração do banco e políticas de acesso ficam em `supabase/`.

## Requisitos

- Node.js 20.19+ ou 22.12+
- Projeto Supabase

## Configuração

1. No painel Supabase, abra o **SQL Editor**, execute [`supabase/schema.sql`](./supabase/schema.sql) e habilite o provedor de autenticação **E-mail**.
2. Copie `frontend/.env.example` para `frontend/.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os dados do projeto. Use a chave publicável (anon), nunca a `service_role`.
3. Na pasta `frontend`, instale as dependências e inicie o app:

   ```sh
   npm install
   npm run dev
   ```

4. Crie uma conta usando seu e-mail. Se a confirmação de e-mail estiver habilitada no Supabase, confirme o endereço antes de entrar.

## Estrutura

- `frontend/src/components/`: componentes de interface, incluindo autenticação e histórico com busca, filtros e carregamento paginado.
- `frontend/src/services/`: operações de sessões no Supabase.
- `frontend/src/lib/`: inicialização do cliente Supabase.
- `frontend/src/utils/`: formatação e cálculo do tempo.
- `supabase/schema.sql`: tabela, índices e políticas RLS; cada conta só pode consultar e alterar as próprias sessões.

As sessões guardam o início, as pausas, o fim e os segundos acumulados. Uma política de índice garante que cada usuário tenha no máximo uma sessão em andamento ou pausada.
