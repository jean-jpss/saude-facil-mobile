// Endereço da API. Vem da variável EXPO_PUBLIC_API_URL (arquivo .env).
// Sem ela, o app usa a API publicada no Render.
const URL_PADRAO = 'https://saude-palma-mao-api.onrender.com'

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || URL_PADRAO).replace(/\/+$/, '')

// No plano gratuito do Render a API hiberna depois de 15 minutos sem uso, e a
// primeira chamada pode levar cerca de um minuto.
export const TEMPO_LIMITE_MS = 75_000

// A partir deste tempo de espera o app avisa que o servidor está acordando.
export const AVISO_LENTIDAO_MS = 6_000
