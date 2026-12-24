import { type ReactNode, useEffect, useRef } from 'react'

/** Caixa de diálogo nativa: prende o foco e fecha com Esc sem código extra. */
export function Janela({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const janela = ref.current!
    if (!janela.open) janela.showModal()
  }, [])
  return (
    <dialog ref={ref} className="janela" onClose={aoFechar} aria-label={titulo}>
      <header>
        <h2>{titulo}</h2>
        <button type="button" className="fechar" aria-label="Fechar" onClick={() => ref.current!.close()}>
          <svg viewBox="0 0 16 16" width="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
      </header>
      {children}
    </dialog>
  )
}
