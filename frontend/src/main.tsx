import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-semi-condensed/latin-600.css'
import './estilo.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import { ErroApi, DEMO } from './api/cliente'
import { App } from './App'
import { ProvedorDeAviso } from './componentes/Aviso'

const consultas = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // só insiste quando o problema pode ser passageiro
      retry: (tentativas, erro) => tentativas < 2 && !(erro instanceof ErroApi && erro.status >= 400 && erro.status < 500),
    },
  },
})
const Rotas = DEMO ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={consultas}>
      <ProvedorDeAviso>
        <Rotas><App /></Rotas>
      </ProvedorDeAviso>
    </QueryClientProvider>
  </StrictMode>,
)
