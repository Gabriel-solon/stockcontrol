import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router'
import { DEMO, definirAoExpirar, guardarSessao, lerSessao, type Sessao } from './api/cliente'
import { Fornecedores } from './paginas/Fornecedores'
import { Login } from './paginas/Login'
import { Movimentacoes } from './paginas/Movimentacoes'
import { NovaVenda } from './paginas/NovaVenda'
import { Painel } from './paginas/Painel'
import { Produtos } from './paginas/Produtos'
import { Relatorios } from './paginas/Relatorios'
import { Vendas } from './paginas/Vendas'

const MENU = [
  ['/', 'Painel'],
  ['/vendas', 'Vendas'],
  ['/produtos', 'Produtos'],
  ['/movimentacoes', 'Movimentações'],
  ['/fornecedores', 'Fornecedores'],
  ['/relatorios', 'Relatórios'],
]

export function App() {
  const [sessao, setSessao] = useState(lerSessao)
  const consultas = useQueryClient()

  const mudarSessao = useCallback((nova: Sessao | null) => {
    guardarSessao(nova)
    if (!nova) consultas.clear()
    setSessao(nova)
  }, [consultas])
  useEffect(() => definirAoExpirar(() => mudarSessao(null)), [mudarSessao])

  if (!sessao) return <Login aoEntrar={mudarSessao} />

  return (
    <div className="estrutura">
      <aside>
        <p className="marca">StockControl</p>
        <nav aria-label="Principal">
          {MENU.map(([caminho, nome]) => <NavLink key={caminho} to={caminho} end={caminho === '/'}>{nome}</NavLink>)}
        </nav>
        <div className="usuario">
          {DEMO ? <p>Demonstração com dados fictícios. Recarregue a página para recomeçar.</p> : (
            <>
              <p>{sessao.nome}</p>
              <button type="button" onClick={() => mudarSessao(null)}>Sair</button>
            </>
          )}
        </div>
      </aside>
      <main>
        <Routes>
          <Route path="/" element={<Painel />} />
          <Route path="/vendas" element={<Vendas />} />
          <Route path="/vendas/nova" element={<NovaVenda />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/movimentacoes" element={<Movimentacoes />} />
          <Route path="/fornecedores" element={<Fornecedores />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="*" element={<h1>Página não encontrada</h1>} />
        </Routes>
      </main>
    </div>
  )
}
