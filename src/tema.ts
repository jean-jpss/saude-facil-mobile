// Saúde Fácil, identidade visual (mesmas cores e fontes do front web).
// Base no protótipo do Figma, ajustada para o público da pesquisa: 16 de 18
// participantes tinham 60 anos ou mais e "letra pequena" foi a barreira mais
// citada. Fontes: Atkinson Hyperlegible no texto e Nunito nos títulos.

export const cor = {
  azul: '#17375e',
  azulEscuro: '#0f2742',
  azulClaro: '#e7eef7',
  agua: '#0b7468',
  aguaVivo: '#2ec4b6',
  aguaFundo: '#e2f4f1',
  aguaTexto: '#064e46',
  sol: '#f5b921',
  solFundo: '#fff4d6',
  papel: '#f2f5f8',
  branco: '#ffffff',
  tinta: '#13202f',
  tintaSuave: '#475569',
  linha: '#c9d3df',
  linhaForte: '#8a99ab',
  perigo: '#b42318',
  perigoFundo: '#fdecea',
  perigoTexto: '#7a1810',
  aviso: '#7a4f00',
  cinzaFundo: '#e8edf2',
} as const

export const fonte = {
  texto: 'AtkinsonHyperlegible_400Regular',
  negrito: 'AtkinsonHyperlegible_700Bold',
  titulo: 'Nunito_800ExtraBold',
  tituloForte: 'Nunito_900Black',
} as const

/** Tamanho base do texto em px (18 no tamanho normal, como no front web). */
export const BASE = 18
