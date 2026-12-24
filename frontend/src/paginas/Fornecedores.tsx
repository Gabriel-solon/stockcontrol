import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/cliente'
import type { Fornecedor } from '../api/tipos'
import { useAviso } from '../componentes/Aviso'
import { Cabecalho, Campo, Erro } from '../componentes/Basicos'
import { Confirmar } from '../componentes/Confirmar'
import { Janela } from '../componentes/Janela'
import { cnpj } from '../formato'

export function Fornecedores() {
  const { data, error } = useQuery({ queryKey: ['fornecedores'], queryFn: () => api.get<Fornecedor[]>('/fornecedores') })
  const [editando, setEditando] = useState<Fornecedor | 'novo'>()
  const [excluindo, setExcluindo] = useState<Fornecedor>()
  return (
    <>
      <Cabecalho titulo="Fornecedores"><button onClick={() => setEditando('novo')}>Cadastrar fornecedor</button></Cabecalho>
      <Erro erro={error} />
      {data?.length === 0 && <p className="vazio">Nenhum fornecedor ainda. Cadastre de quem você compra para ligar aos produtos.</p>}
      {data && data.length > 0 && (
        <div className="rolagem">
          <table>
            <thead><tr><th>Nome</th><th>CNPJ</th><th>E-mail</th><th>Telefone</th><th><span className="oculto">Ações</span></th></tr></thead>
            <tbody>
              {data.map((f) => (
                <tr key={f.id}>
                  <td><strong>{f.nome}</strong></td>
                  <td className="tab">{f.cnpj ? cnpj(f.cnpj) : 'Não informado'}</td>
                  <td>{f.email ? <a href={`mailto:${f.email}`}>{f.email}</a> : 'Não informado'}</td>
                  <td className="tab">{f.telefone ?? 'Não informado'}</td>
                  <td className="botoes">
                    <button className="link" onClick={() => setEditando(f)} aria-label={`Editar ${f.nome}`}>Editar</button>
                    <button className="link" onClick={() => setExcluindo(f)} aria-label={`Excluir ${f.nome}`}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && <FormFornecedor fornecedor={editando === 'novo' ? undefined : editando} aoFechar={() => setEditando(undefined)} />}
      {excluindo && (
        <Confirmar titulo="Excluir fornecedor" acao="Excluir fornecedor" aviso="Fornecedor excluído." aoFechar={() => setExcluindo(undefined)}
          executar={() => api.excluir(`/fornecedores/${excluindo.id}`)}>
          {excluindo.nome} sai da lista. Os produtos ligados a ele não mudam.
        </Confirmar>
      )}
    </>
  )
}

function FormFornecedor({ fornecedor: f, aoFechar }: { fornecedor?: Fornecedor; aoFechar: () => void }) {
  const consultas = useQueryClient()
  const avisar = useAviso()
  const salvar = useMutation({
    mutationFn: (corpo: object) => (f ? api.put(`/fornecedores/${f.id}`, corpo) : api.post('/fornecedores', corpo)),
    onSuccess: () => {
      consultas.invalidateQueries()
      avisar(f ? 'Alterações salvas.' : 'Fornecedor cadastrado.')
      aoFechar()
    },
  })
  return (
    <Janela titulo={f ? 'Editar fornecedor' : 'Cadastrar fornecedor'} aoFechar={aoFechar}>
      <form onSubmit={(e) => {
        e.preventDefault()
        const corpo = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
        salvar.mutate({ ...corpo, email: corpo.email || null })
      }}>
        <Campo rotulo="Nome" nome="nome" erro={salvar.error}><input name="nome" required maxLength={160} defaultValue={f?.nome} autoFocus /></Campo>
        <Campo rotulo="CNPJ (opcional)" nome="cnpj" erro={salvar.error}><input name="cnpj" maxLength={18} defaultValue={f?.cnpj ? cnpj(f.cnpj) : ''} /></Campo>
        <div className="colunas">
          <Campo rotulo="E-mail (opcional)" nome="email" erro={salvar.error}><input name="email" type="email" maxLength={160} defaultValue={f?.email ?? ''} /></Campo>
          <Campo rotulo="Telefone (opcional)" nome="telefone" erro={salvar.error}><input name="telefone" type="tel" maxLength={30} defaultValue={f?.telefone ?? ''} /></Campo>
        </div>
        <Erro erro={salvar.error} />
        <footer><button disabled={salvar.isPending}>{f ? 'Salvar alterações' : 'Cadastrar fornecedor'}</button></footer>
      </form>
    </Janela>
  )
}
