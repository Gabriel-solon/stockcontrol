export const DEMO = import.meta.env.VITE_DEMO === 'true'

export type Params = Record<string, string | number | boolean | null | undefined>

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    readonly campos: Record<string, string> = {},
  ) {
    super(mensagem)
  }
}

export type Sessao = { token: string; nome: string }
const CHAVE = 'stockcontrol.sessao'

export function lerSessao(): Sessao | null {
  if (DEMO) return { token: '', nome: 'Visitante' }
  const texto = sessionStorage.getItem(CHAVE)
  return texto ? JSON.parse(texto) : null
}

export function guardarSessao(sessao: Sessao | null) {
  if (sessao) sessionStorage.setItem(CHAVE, JSON.stringify(sessao))
  else sessionStorage.removeItem(CHAVE)
}

/** O App registra aqui o que fazer quando o login expira. */
let aoExpirar = () => {}
export const definirAoExpirar = (acao: () => void) => {
  aoExpirar = acao
}

async function chamar<T>(metodo: string, caminho: string, params: Params = {}, corpo?: unknown): Promise<T> {
  if (DEMO) {
    const { responder } = await import('./demo')
    return responder(metodo, caminho, params, corpo) as T
  }

  const busca = new URLSearchParams()
  for (const [nome, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== null && valor !== '') busca.set(nome, String(valor))
  }
  const cabecalhos: Record<string, string> = {}
  const sessao = lerSessao()
  if (sessao && caminho !== '/auth/login') cabecalhos.Authorization = `Bearer ${sessao.token}`
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'

  let resposta: Response
  try {
    resposta = await fetch(`/api${caminho}${busca.size ? `?${busca}` : ''}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(0, 'Não foi possível falar com o servidor. Confira a conexão e tente de novo.')
  }

  if (resposta.ok) return resposta.status === 204 ? (undefined as T) : resposta.json()

  if (resposta.status === 401 && caminho !== '/auth/login') {
    aoExpirar()
    throw new ErroApi(401, 'Seu login expirou. Entre de novo.')
  }
  const problema = await resposta.json().catch(() => null)
  throw new ErroApi(resposta.status, problema?.detail ?? 'O servidor não conseguiu concluir o pedido. Tente de novo.', problema?.erros)
}

export const api = {
  get: <T>(caminho: string, params?: Params) => chamar<T>('GET', caminho, params),
  post: <T>(caminho: string, corpo?: unknown) => chamar<T>('POST', caminho, {}, corpo),
  put: <T>(caminho: string, corpo: unknown) => chamar<T>('PUT', caminho, {}, corpo),
  excluir: (caminho: string) => chamar<void>('DELETE', caminho),
}
