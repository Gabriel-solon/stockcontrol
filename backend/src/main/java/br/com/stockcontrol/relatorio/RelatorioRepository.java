package br.com.stockcontrol.relatorio;

import br.com.stockcontrol.comum.Periodo;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Consultas de leitura em SQL puro: agregações e funções de janela ficam mais claras (e mais rápidas)
 * assim do que carregando entidades JPA. Vendas canceladas não entram em nenhuma delas.
 */
@Repository
public class RelatorioRepository {

    /**
     * Itens das vendas concluídas no período. O desconto da venda é rateado entre os itens na proporção
     * do valor de cada um, para que a soma das receitas bata com o faturamento.
     */
    private static final String ITENS_DO_PERIODO = """
            with itens as (
                select i.produto_id,
                       i.quantidade,
                       i.quantidade * i.preco_unitario
                           * coalesce(v.total / nullif(v.total + v.desconto, 0), 0) as receita,
                       i.quantidade * i.custo_unitario as custo
                from item_venda i
                join venda v on v.id = i.venda_id
                where v.status = 'CONCLUIDA'
                  and v.criada_em >= cast(:de as timestamp) at time zone :fuso
                  and v.criada_em < (cast(:ate as timestamp) + interval '1 day') at time zone :fuso
            )
            """;

    private final JdbcClient jdbc;
    private final String fuso;

    public RelatorioRepository(JdbcClient jdbc, @Value("${app.fuso}") String fuso) {
        this.jdbc = jdbc;
        this.fuso = fuso;
    }

    public ResumoVendas resumo(Periodo periodo) {
        return jdbc.sql("""
                        with vendas as (
                            select v.id, v.total,
                                   (select sum(i.quantidade * i.custo_unitario)
                                    from item_venda i where i.venda_id = v.id) as custo
                            from venda v
                            where v.status = 'CONCLUIDA'
                              and v.criada_em >= cast(:de as timestamp) at time zone :fuso
                              and v.criada_em < (cast(:ate as timestamp) + interval '1 day') at time zone :fuso
                        )
                        select count(*)                               as vendas,
                               coalesce(sum(total), 0)                as faturamento,
                               coalesce(round(sum(total - custo), 2), 0) as lucro,
                               coalesce(round(avg(total), 2), 0)      as ticket_medio
                        from vendas
                        """)
                .param("de", periodo.de()).param("ate", periodo.ate()).param("fuso", fuso)
                .query(ResumoVendas.class).single();
    }

    /** generate_series garante uma linha por dia, inclusive nos dias sem venda. */
    public List<VendasDia> vendasPorDia(Periodo periodo) {
        return jdbc.sql("""
                        select cast(d.dia as date) as dia, count(v.id) as vendas, coalesce(sum(v.total), 0) as total
                        from generate_series(cast(:de as timestamp), cast(:ate as timestamp), interval '1 day') as d (dia)
                        left join venda v
                               on v.status = 'CONCLUIDA'
                              and v.criada_em >= d.dia at time zone :fuso
                              and v.criada_em < (d.dia + interval '1 day') at time zone :fuso
                        group by d.dia
                        order by d.dia
                        """)
                .param("de", periodo.de()).param("ate", periodo.ate()).param("fuso", fuso)
                .query(VendasDia.class).list();
    }

    public List<ProdutoVendido> maisVendidos(Periodo periodo, int limite) {
        return jdbc.sql(ITENS_DO_PERIODO + """
                        select rank() over (order by sum(i.quantidade) desc)      as posicao,
                               p.id                                               as produto_id,
                               p.sku, p.nome, p.categoria,
                               sum(i.quantidade)                                  as quantidade,
                               round(sum(i.receita), 2)                           as receita,
                               round(sum(i.receita - i.custo), 2)                 as lucro,
                               coalesce(round(100 * sum(i.receita)
                                   / nullif(sum(sum(i.receita)) over (), 0), 1), 0) as participacao
                        from itens i
                        join produto p on p.id = i.produto_id
                        group by p.id
                        order by quantidade desc, receita desc, p.id
                        limit :limite
                        """)
                .param("de", periodo.de()).param("ate", periodo.ate()).param("fuso", fuso).param("limite", limite)
                .query(ProdutoVendido.class).list();
    }

    public ValorEstoque valorEstoque() {
        return jdbc.sql("""
                        select count(*)                                             as produtos,
                               coalesce(sum(estoque_atual), 0)                      as unidades,
                               coalesce(round(sum(estoque_atual * preco_custo), 2), 0) as valor_custo
                        from produto
                        where ativo
                        """)
                .query(ValorEstoque.class).single();
    }
}
