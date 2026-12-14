import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { gravarComum, lerComum } from '@/armazenamento'

// "Letra pequena" foi a dificuldade mais citada na pesquisa (10 de 18), e
// "letra maior e tela simples" apareceu entre os recursos desejados (7 de 18).
// A escolha muda a escala de todos os textos e dos tamanhos mínimos dos botões.
export type TamanhoLetra = 'normal' | 'grande' | 'maior'
const CHAVE = 'saude-facil.letra'

// 18, 20 e 22 px de base, como no front web.
export const ESCALA: Record<TamanhoLetra, number> = { normal: 1, grande: 20 / 18, maior: 22 / 18 }

interface Valor {
  letra: TamanhoLetra
  setLetra: (t: TamanhoLetra) => void
  /** Converte um tamanho em px (no tamanho normal) para o tamanho escolhido. */
  fs: (px: number) => number
}

const Contexto = createContext<Valor | null>(null)

export function ProvedorPreferencias({ children }: { children: ReactNode }) {
  const [letra, setLetraEstado] = useState<TamanhoLetra>('normal')

  useEffect(() => {
    lerComum(CHAVE).then((v) => {
      if (v === 'grande' || v === 'maior') setLetraEstado(v)
    })
  }, [])

  const setLetra = (t: TamanhoLetra) => {
    setLetraEstado(t)
    void gravarComum(CHAVE, t)
  }

  const escala = ESCALA[letra]
  return <Contexto.Provider value={{ letra, setLetra, fs: (px) => Math.round(px * escala * 10) / 10 }}>{children}</Contexto.Provider>
}

export function usePreferencias() {
  const v = useContext(Contexto)
  if (!v) throw new Error('usePreferencias precisa estar dentro de ProvedorPreferencias')
  return v
}
