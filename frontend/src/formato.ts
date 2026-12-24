const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const realInteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const inteiro = new Intl.NumberFormat('pt-BR')
const dataHora = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export const moeda = (n: number) => real.format(n)
export const moedaInteira = (n: number) => realInteiro.format(n)
export const numero = (n: number) => inteiro.format(n)
export const quando = (iso: string) => dataHora.format(new Date(iso)).replace(',', '')
/** 2026-03-31 vira 31/03/2026 sem passar por Date, que trocaria o dia conforme o fuso. */
export const dia = (iso: string) => iso.split('-').reverse().join('/')
export const diaCurto = (iso: string) => dia(iso).slice(0, 5)
export const plural = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`
export const cnpj = (c: string) => c.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5')

export function hoje(menosDias = 0) {
  const d = new Date()
  d.setDate(d.getDate() - menosDias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
