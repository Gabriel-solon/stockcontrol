import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useAviso } from './Aviso'
import { Erro } from './Basicos'
import { Janela } from './Janela'

export function Confirmar({ titulo, children, acao, executar, aviso, aoFechar }: {
  titulo: string; children: ReactNode; acao: string; executar: () => Promise<unknown>; aviso: string; aoFechar: () => void
}) {
  const consultas = useQueryClient()
  const avisar = useAviso()
  const confirmar = useMutation({
    mutationFn: executar,
    onSuccess: () => {
      consultas.invalidateQueries()
      avisar(aviso)
      aoFechar()
    },
  })
  return (
    <Janela titulo={titulo} aoFechar={aoFechar}>
      <p>{children}</p>
      <Erro erro={confirmar.error} />
      <footer>
        <button type="button" className="secundario" onClick={aoFechar}>Voltar</button>
        <button type="button" className="perigo" disabled={confirmar.isPending} onClick={() => confirmar.mutate()}>{acao}</button>
      </footer>
    </Janela>
  )
}
