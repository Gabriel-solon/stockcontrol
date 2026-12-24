# StockControl

Gestão de estoque e vendas para pequenas e médias empresas.

![Painel](docs/painel.png)

## O que faz

- Cadastro de produtos e fornecedores, com validação de CNPJ (numérico e alfanumérico)
- Entrada e saída de mercadorias, com cálculo do custo médio
- Histórico de movimentações, com filtros por produto, tipo e data
- Alerta de estoque baixo
- Registro e cancelamento de vendas
- Relatório de produtos mais vendidos, com exportação em CSV
- Painel com faturamento, lucro bruto, valor em estoque e itens para repor

**Tecnologias:** Java 21, Spring Boot 3.5, JPA/Hibernate, PostgreSQL 17, Flyway, React 19, TypeScript, Vite e Docker.

## Como rodar

Você só precisa do Docker:

```bash
docker compose up --build
```

Abra http://localhost:3000 e entre com `admin@stockcontrol.example` e a senha `admin123`. O banco já vem com 90 dias de vendas fictícias. A API leva alguns segundos para subir; se o login falhar logo no início, tente de novo.

Para usar com dados reais, copie `.env.example` para `.env`, troque as senhas e rode `docker compose down -v` antes de subir de novo. **O `-v` apaga o banco atual.**

### Para desenvolver

Precisa de Java 21, Maven e Node 22.

```bash
docker compose up -d banco

cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=demo

# em outro terminal
cd frontend
npm install
npm run dev          # http://localhost:5173
```

`npm run dev:demo` abre só a interface, com dados em memória e sem backend.

### Testes

```bash
cd backend && mvn verify
```

Os testes de integração sobem um PostgreSQL com Testcontainers, então o Docker precisa estar ligado.

## Banco de dados

```mermaid
erDiagram
    FORNECEDOR |o--o{ PRODUTO : fornece
    PRODUTO ||--o{ ITEM_VENDA : "vendido em"
    VENDA ||--|{ ITEM_VENDA : contém
    PRODUTO ||--o{ MOVIMENTACAO_ESTOQUE : movimenta
    VENDA |o--o{ MOVIMENTACAO_ESTOQUE : gera
    USUARIO ||--o{ VENDA : registra
    USUARIO ||--o{ MOVIMENTACAO_ESTOQUE : registra
```

O esquema está em [`V1__estrutura_inicial.sql`](backend/src/main/resources/db/migration/V1__estrutura_inicial.sql). O Flyway cria as tabelas, e o Hibernate só confere se as entidades batem com elas.

## Regras de negócio

| Regra | Onde está |
|---|---|
| O estoque só muda por movimentação, gravada na mesma transação | `EstoqueService` |
| Duas vendas simultâneas não vendem a mesma unidade: a linha do produto é bloqueada (`SELECT ... FOR UPDATE`), sempre em ordem de id para evitar deadlock | `ProdutoRepository.buscarComBloqueio` |
| O estoque nunca fica negativo: a aplicação valida, e uma `CHECK` no banco garante | `Produto.sair`, `V1` |
| Compra recalcula o custo médio ponderado | `Produto.entrar` |
| Preço e custo são copiados para a venda: reajustes não mudam o histórico nem o lucro passado | `ItemVenda` |
| O preço vem do cadastro, nunca do navegador | `VendaService.registrar` |
| Cancelar devolve o estoque uma única vez e tira a venda dos relatórios, sem apagar nada | `VendaService.cancelar` |
| Excluir produto ou fornecedor é exclusão lógica | `inativar` |

## Relatórios em SQL

As consultas ficam em [`RelatorioRepository`](backend/src/main/java/br/com/stockcontrol/relatorio/RelatorioRepository.java), escritas em SQL puro com `JdbcClient`:

- **Mais vendidos:** CTE, `rank()` e participação na receita com `sum(sum(...)) over ()`. O desconto da venda é rateado entre os itens para o total bater com o faturamento.
- **Vendas por dia:** `generate_series` com `left join`, para os dias sem venda aparecerem com zero.
- **Fuso horário:** o dia começa e termina no horário de São Paulo, não no do servidor.

## API

Todas as rotas, menos o login, pedem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Para quê |
|---|---|---|
| POST | `/api/auth/login` | Entrar |
| GET, POST | `/api/produtos` | Listar (`busca`, `categoria`, `estoqueBaixo`, `pagina`, `tamanho`) e cadastrar |
| PUT, DELETE | `/api/produtos/{id}` | Editar e excluir |
| GET | `/api/produtos/estoque-baixo` | Produtos no mínimo ou abaixo |
| GET | `/api/produtos/categorias` | Categorias em uso |
| GET, POST | `/api/fornecedores` | Listar e cadastrar |
| PUT, DELETE | `/api/fornecedores/{id}` | Editar e excluir |
| GET, POST | `/api/movimentacoes` | Histórico (`produtoId`, `tipo`, `de`, `ate`) e lançamento |
| GET, POST | `/api/vendas` | Listar (`de`, `ate`, `status`) e registrar |
| GET | `/api/vendas/{id}` | Detalhe com itens |
| POST | `/api/vendas/{id}/cancelamento` | Cancelar |
| GET | `/api/relatorios/vendas` | Resumo, vendas por dia e ranking (`de`, `ate`, `limite`) |
| GET | `/api/dashboard` | Dados do painel |

Os erros seguem o formato Problem Details (RFC 9457).

## Limites atuais

- Todos os usuários têm as mesmas permissões, e só o primeiro é criado pela configuração. Não há tela de usuários.
- Não emite nota fiscal nem controla contas a pagar e a receber.
