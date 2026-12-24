import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from 'react'

const Contexto = createContext<(texto: string) => void>(() => {})
export const useAviso = () => useContext(Contexto)

/** Confirmação curta no rodapé depois de salvar algo. */
export function ProvedorDeAviso({ children }: { children: ReactNode }) {
  const [texto, setTexto] = useState('')
  const relogio = useRef(0)
  const avisar = useCallback((novo: string) => {
    window.clearTimeout(relogio.current)
    setTexto(novo)
    relogio.current = window.setTimeout(() => setTexto(''), 4000)
  }, [])
  return (
    <Contexto value={avisar}>
      {children}
      <div className="aviso" role="status" data-visivel={texto !== ''}>{texto}</div>
    </Contexto>
  )
}
