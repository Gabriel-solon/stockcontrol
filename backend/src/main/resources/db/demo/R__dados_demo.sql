-- Dados fictícios de uma loja de materiais de construção: 90 dias de vendas.
-- Só roda com o perfil "demo" e não faz nada se já existir algum produto.
do $$
declare
    v_usuario  bigint;
    v_venda    bigint;
    v_quando   timestamptz;
    v_subtotal numeric(14, 2);
    v_desconto numeric(12, 2);
    v_qtd      integer;
    v_saldo    integer;
    v_dia      integer;
    v_n        integer;
    p          record;
    c          record;
begin
    if exists (select 1 from produto) then
        return;
    end if;
    perform setseed(0.42);

    -- a senha não é um hash válido: ninguém consegue entrar com este usuário
    insert into usuario (nome, email, senha_hash, ativo)
    values ('Marina (demo)', 'marina@demo.example', 'sem-acesso', false)
    returning id into v_usuario;

    insert into fornecedor (nome, cnpj, email, telefone) values
        ('Ferragens Serra Azul', '11222333000181', 'vendas@serraazul.example', '(11) 5550-0101'),
        ('Tintas Horizonte',     '22333444000181', 'pedidos@horizonte.example', '(19) 5550-0102'),
        ('Elétrica Paraná',      '33444555000181', 'comercial@eletricaparana.example', '(41) 5550-0103'),
        ('Hidro Sul',            '44555666000181', 'contato@hidrosul.example', '(51) 5550-0104');

    create temporary table seed_produto on commit drop as
    select * from (values
        ('FER-001', 'Furadeira de impacto 650 W',       'Ferramentas', 189.00, 299.90,  18,  6, 1, 3, 1, 0.5),
        ('FER-002', 'Jogo de chaves de fenda, 6 peças', 'Ferramentas',  24.50,  49.90,  40, 12, 1, 5, 2, 0.5),
        ('FER-003', 'Trena 5 m',                        'Ferramentas',   9.80,  22.90,  60, 15, 1, 6, 2, 0.5),
        ('FER-004', 'Martelo unha 27 mm',               'Ferramentas',  18.20,  39.90,  30, 10, 1, 3, 1, 0.5),
        ('FIX-001', 'Parafuso 6 x 40 mm, caixa com 100','Fixação',      11.40,  24.90, 120, 40, 1, 9, 5, 0.5),
        ('FIX-002', 'Bucha 8 mm, pacote com 50',        'Fixação',       5.10,  12.90,  90, 40, 1, 9, 5, 0.1),
        ('TIN-001', 'Tinta acrílica branca 18 L',       'Tintas',      218.00, 339.00,  14,  8, 2, 5, 2, 0.1),
        ('TIN-002', 'Rolo de lã 23 cm',                 'Tintas',       10.90,  24.90,  70, 20, 2, 6, 3, 0.5),
        ('TIN-003', 'Fita crepe 48 mm',                 'Tintas',        6.30,  14.90,  90, 25, 2, 7, 4, 0.5),
        ('ELE-001', 'Cabo flexível 2,5 mm, 100 m',      'Elétrica',    142.00, 229.00,  18, 10, 3, 5, 2, 0.1),
        ('ELE-002', 'Lâmpada LED 9 W',                  'Elétrica',      4.90,  11.90, 200, 60, 3, 9, 8, 0.5),
        ('ELE-003', 'Disjuntor 20 A',                   'Elétrica',      8.70,  18.90,  80, 20, 3, 5, 3, 0.5),
        ('HID-001', 'Tubo PVC 25 mm, 6 m',              'Hidráulica',   16.80,  32.90,  60, 30, 4, 6, 6, 0.1),
        ('HID-002', 'Torneira de cozinha cromada',      'Hidráulica',   58.00, 109.90,  20,  6, 4, 3, 1, 0.5),
        ('HID-003', 'Veda-rosca 18 mm x 25 m',          'Hidráulica',    3.20,   8.90, 140, 35, 4, 7, 4, 0.5)
    ) as t (sku, nome, categoria, custo, preco, inicial, minimo, fornecedor, peso, qtd_max, chance_reposicao);

    insert into produto (sku, nome, categoria, preco_custo, preco_venda, estoque_atual, estoque_minimo, fornecedor_id, criado_em)
    select s.sku, s.nome, s.categoria, s.custo, s.preco, s.inicial, s.minimo, f.id, now() - interval '91 days'
    from seed_produto s
    join (select id, row_number() over (order by id) as n from fornecedor) f on f.n = s.fornecedor
    order by s.sku;

    insert into movimentacao_estoque (produto_id, tipo, motivo, quantidade, saldo_apos, custo_unitario, usuario_id, criada_em)
    select id, 'ENTRADA', 'ESTOQUE_INICIAL', estoque_atual, estoque_atual, preco_custo, v_usuario, criado_em from produto;

    for v_dia in reverse 90..1 loop
        -- reposição pela manhã; nos últimos dias alguns produtos ficam sem repor, para gerar alertas
        for p in
            select pr.id, pr.preco_custo, ceil(s.inicial / 2.0)::int as inicial
            from produto pr join seed_produto s on s.sku = pr.sku
            where pr.estoque_atual <= pr.estoque_minimo
              and random() < case when v_dia > 14 then 0.6 else s.chance_reposicao end
            order by pr.id
        loop
            update produto set estoque_atual = estoque_atual + p.inicial where id = p.id returning estoque_atual into v_saldo;
            insert into movimentacao_estoque (produto_id, tipo, motivo, quantidade, saldo_apos, custo_unitario, usuario_id, criada_em)
            values (p.id, 'ENTRADA', 'COMPRA', p.inicial, v_saldo, p.preco_custo, v_usuario,
                    (current_date - v_dia + time '07:30') at time zone 'America/Sao_Paulo');
        end loop;

        -- domingo fechado, sábado mais movimentado
        v_n := case extract(isodow from current_date - v_dia)
                   when 7 then 0
                   when 6 then 4 + floor(random() * 3)
                   else 2 + floor(random() * 3) end;

        for i in 1..v_n loop
            v_quando := (current_date - v_dia + time '08:30' + i * interval '80 minutes' + random() * interval '50 minutes')
                        at time zone 'America/Sao_Paulo';
            insert into venda (cliente_nome, forma_pagamento, status, total, usuario_id, criada_em)
            values ((array [null, null, 'Construtora Aroeira', 'João Batista', 'Reformas Lima', 'Cláudia Menezes'])[1 + floor(random() * 6)],
                    (array ['PIX', 'PIX', 'CREDITO', 'DEBITO', 'DINHEIRO', 'BOLETO'])[1 + floor(random() * 6)],
                    'CONCLUIDA', 0, v_usuario, v_quando)
            returning id into v_venda;

            for p in
                select pr.id, pr.preco_venda, pr.preco_custo, pr.estoque_atual, s.qtd_max
                from produto pr join seed_produto s on s.sku = pr.sku
                where pr.estoque_atual > 0
                order by power(random(), 1.0 / s.peso) desc   -- sorteio ponderado
                limit 1 + floor(random() * 3)::int
            loop
                v_qtd := least(1 + floor(random() * p.qtd_max)::int, p.estoque_atual);
                insert into item_venda (venda_id, produto_id, quantidade, preco_unitario, custo_unitario)
                values (v_venda, p.id, v_qtd, p.preco_venda, p.preco_custo);
                update produto set estoque_atual = estoque_atual - v_qtd where id = p.id returning estoque_atual into v_saldo;
                insert into movimentacao_estoque (produto_id, tipo, motivo, quantidade, saldo_apos, custo_unitario, venda_id, usuario_id, criada_em)
                values (p.id, 'SAIDA', 'VENDA', v_qtd, v_saldo, p.preco_custo, v_venda, v_usuario, v_quando);
            end loop;

            select sum(quantidade * preco_unitario) into v_subtotal from item_venda where venda_id = v_venda;
            v_desconto := case when v_subtotal > 300 and random() < 0.4 then round(v_subtotal * 0.05, 2) else 0 end;
            update venda set desconto = v_desconto, total = v_subtotal - v_desconto where id = v_venda;
        end loop;
    end loop;

    -- pedido grande de uma obra, que deixa quatro produtos abaixo do mínimo
    v_quando := (current_date - 1 + time '17:30') at time zone 'America/Sao_Paulo';
    insert into venda (cliente_nome, forma_pagamento, status, total, usuario_id, criada_em)
    values ('Construtora Aroeira', 'BOLETO', 'CONCLUIDA', 0, v_usuario, v_quando) returning id into v_venda;
    for p in
        select pr.id, pr.preco_venda, pr.preco_custo, pr.estoque_atual - a.sobra as qtd, a.sobra
        from produto pr
        join (values ('HID-001', 0), ('TIN-001', 3), ('ELE-001', 6), ('FIX-002', 14)) as a (sku, sobra) on a.sku = pr.sku
        where pr.estoque_atual > a.sobra
        order by pr.id
    loop
        insert into item_venda (venda_id, produto_id, quantidade, preco_unitario, custo_unitario)
        values (v_venda, p.id, p.qtd, p.preco_venda, p.preco_custo);
        update produto set estoque_atual = p.sobra where id = p.id;
        insert into movimentacao_estoque (produto_id, tipo, motivo, quantidade, saldo_apos, custo_unitario, venda_id, usuario_id, criada_em)
        values (p.id, 'SAIDA', 'VENDA', p.qtd, p.sobra, p.preco_custo, v_venda, v_usuario, v_quando);
    end loop;
    select coalesce(sum(quantidade * preco_unitario), 0) into v_subtotal from item_venda where venda_id = v_venda;
    v_desconto := round(v_subtotal * 0.05, 2);
    update venda set desconto = v_desconto, total = v_subtotal - v_desconto where id = v_venda;

    -- duas vendas canceladas, com o estoque devolvido
    for c in
        select v.id from venda v
        where v.id < v_venda
          and not exists (select 1 from item_venda i join produto pr on pr.id = i.produto_id
                          where i.venda_id = v.id and pr.sku in ('HID-001', 'TIN-001', 'ELE-001', 'FIX-002'))
        order by v.id desc limit 2
    loop
        v_quando := (current_date - 1 + time '19:00') at time zone 'America/Sao_Paulo';
        update venda set status = 'CANCELADA', cancelada_em = v_quando where id = c.id;
        for p in select produto_id, quantidade, custo_unitario from item_venda where venda_id = c.id order by produto_id loop
            update produto set estoque_atual = estoque_atual + p.quantidade where id = p.produto_id returning estoque_atual into v_saldo;
            insert into movimentacao_estoque (produto_id, tipo, motivo, quantidade, saldo_apos, custo_unitario, venda_id, usuario_id, criada_em)
            values (p.produto_id, 'ENTRADA', 'CANCELAMENTO_VENDA', p.quantidade, v_saldo, p.custo_unitario, c.id, v_usuario, v_quando);
        end loop;
    end loop;
end
$$;
