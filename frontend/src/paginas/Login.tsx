import { useMutation } from '@tanstack/react-query'
import { api, type Sessao } from '../api/cliente'
import { Campo, Erro } from '../componentes/Basicos'

export function Login({ aoEntrar }: { aoEntrar: (s: Sessao) => void }) {
  const entrar = useMutation({
    mutationFn: (f: FormData) => api.post<Sessao>('/auth/login', { email: f.get('email'), senha: f.get('senha') }),
    onSuccess: aoEntrar,
  })
  return (
    <div className="login">
      <form onSubmit={(e) => { e.preventDefault(); entrar.mutate(new FormData(e.currentTarget)) }}>
        <h1>StockControl</h1>
        <Campo rotulo="E-mail" nome="email" erro={entrar.error}>
          <input name="email" type="email" autoComplete="username" required autoFocus />
        </Campo>
        <Campo rotulo="Senha" nome="senha" erro={entrar.error}>
          <input name="senha" type="password" autoComplete="current-password" required />
        </Campo>
        <Erro erro={entrar.error} />
        <button disabled={entrar.isPending}>Entrar</button>
      </form>
    </div>
  )
}
