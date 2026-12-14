import { somenteDigitos } from './formatos'

/** Dígitos verificadores do CNPJ (mesma regra da API, src/validacaoCnpj.js). */
export function cnpjValido(valor: string) {
  const c = somenteDigitos(valor)
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false
  const calc = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const soma = pesos.reduce((s, p, i) => s + Number(c[i]) * p, 0)
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13])
}

export const CONSELHOS = ['CRM', 'CRO', 'CRP', 'COREN', 'CREFITO', 'CRN', 'CRF', 'CREFONO']
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO']
