create table usuario (
    id          bigint generated always as identity primary key,
    nome        varchar(120) not null,
    email       varchar(160) not null,
    senha_hash  varchar(100) not null,
    ativo       boolean      not null default true,
    criado_em   timestamptz  not null default now()
);
create unique index uk_usuario_email on usuario (lower(email));

create table fornecedor (
    id          bigint generated always as identity primary key,
    nome        varchar(160) not null,
    cnpj        varchar(14) constraint uk_fornecedor_cnpj unique,
    email       varchar(160),
    telefone    varchar(30),
    ativo       boolean      not null default true,
    criado_em   timestamptz  not null default now()
);

create table produto (
    id             bigint generated always as identity primary key,
    sku            varchar(40)    not null constraint uk_produto_sku unique,
    nome           varchar(160)   not null,
    categoria      varchar(80)    not null,
    -- custo médio ponderado: 4 casas para não acumular erro de arredondamento
    preco_custo    numeric(14, 4) not null,
    preco_venda    numeric(12, 2) not null,
    estoque_atual  integer        not null default 0,
    estoque_minimo integer        not null default 0,
    fornecedor_id  bigint references fornecedor (id),
    ativo          boolean        not null default true,
    criado_em      timestamptz    not null default now(),
    -- última barreira: mesmo com erro na aplicação, o estoque nunca fica negativo
    constraint ck_produto_estoque check (estoque_atual >= 0),
    constraint ck_produto_minimo check (estoque_minimo >= 0),
    constraint ck_produto_precos check (preco_custo >= 0 and preco_venda >= 0)
);
create index ix_produto_fornecedor on produto (fornecedor_id);
create index ix_produto_estoque_baixo on produto (estoque_atual)
    where ativo and estoque_atual <= estoque_minimo;

create table venda (
    id               bigint generated always as identity primary key,
    cliente_nome     varchar(160),
    forma_pagamento  varchar(20)    not null,
    status           varchar(20)    not null,
    desconto         numeric(12, 2) not null default 0,
    total            numeric(14, 2) not null,
    usuario_id       bigint         not null references usuario (id),
    criada_em        timestamptz    not null default now(),
    cancelada_em     timestamptz,
    constraint ck_venda_status check (status in ('CONCLUIDA', 'CANCELADA')),
    constraint ck_venda_pagamento check (forma_pagamento in ('PIX', 'DINHEIRO', 'DEBITO', 'CREDITO', 'BOLETO')),
    constraint ck_venda_valores check (desconto >= 0 and total >= 0),
    constraint ck_venda_cancelamento check ((status = 'CANCELADA') = (cancelada_em is not null))
);
create index ix_venda_criada_em on venda (criada_em desc);
create index ix_venda_usuario on venda (usuario_id);

create table item_venda (
    id              bigint generated always as identity primary key,
    venda_id        bigint         not null references venda (id),
    produto_id      bigint         not null references produto (id),
    quantidade      integer        not null check (quantidade > 0),
    -- preço e custo congelados no momento da venda: reajustes não mudam o histórico
    preco_unitario  numeric(12, 2) not null,
    custo_unitario  numeric(14, 4) not null,
    constraint uk_item_venda_produto unique (venda_id, produto_id)
);
create index ix_item_venda_produto on item_venda (produto_id);

create table movimentacao_estoque (
    id              bigint generated always as identity primary key,
    produto_id      bigint      not null references produto (id),
    tipo            varchar(10) not null,
    motivo          varchar(30) not null,
    quantidade      integer     not null check (quantidade > 0),
    saldo_apos      integer     not null check (saldo_apos >= 0),
    custo_unitario  numeric(14, 4),
    venda_id        bigint references venda (id),
    usuario_id      bigint      not null references usuario (id),
    observacao      varchar(300),
    criada_em       timestamptz not null default now(),
    constraint ck_mov_tipo check (tipo in ('ENTRADA', 'SAIDA')),
    constraint ck_mov_motivo check (motivo in ('ESTOQUE_INICIAL', 'COMPRA', 'DEVOLUCAO', 'CANCELAMENTO_VENDA',
                                               'VENDA', 'PERDA', 'USO_INTERNO', 'AJUSTE'))
);
create index ix_mov_produto_data on movimentacao_estoque (produto_id, criada_em desc);
create index ix_mov_data on movimentacao_estoque (criada_em desc);
create index ix_mov_venda on movimentacao_estoque (venda_id);
create index ix_mov_usuario on movimentacao_estoque (usuario_id);
