// Ações que levam a consulta para fora do app: lembrete no calendário do
// celular, rota no mapa, ligação para a clínica e envio para um familiar.
// Respondem a três desejos da pesquisa: lembrete antes da consulta (10 de 18),
// ver o endereço e como chegar (9 de 18) e um familiar acompanhar (6 de 18).

import { Alert, Linking, Share } from 'react-native'
import type { Agendamento } from '@/api/tipos'
import { dataPorExtenso, hora } from './datas'
import { somenteDigitos } from './formatos'

/** Link do Google Maps que busca o endereço (API de URLs do Google Maps, sem chave). */
export function urlMapa(endereco: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`
}

export function urlTelefone(telefone: string | null | undefined) {
  const d = somenteDigitos(telefone)
  return d ? `tel:+55${d}` : ''
}

/** Abre um link no app certo do celular (mapa, discador, navegador). */
export async function abrirLink(url: string) {
  try {
    await Linking.openURL(url)
  } catch {
    Alert.alert('Não foi possível abrir', 'Este aparelho não conseguiu abrir o link.')
  }
}

function textoDaConsulta(a: Agendamento) {
  return [
    `Consulta de ${a.especialidade.nome} marcada pelo Saúde Fácil`,
    `${dataPorExtenso(a.dataHora, true)}, às ${hora(a.dataHora)}`,
    `Com ${a.profissional.nome}`,
    `${a.clinica.nome}: ${a.clinica.endereco}`,
    'Chegue 15 minutos antes e leve um documento com foto.',
  ].join('\n')
}

/** Compartilha pelo menu do próprio celular (WhatsApp, mensagens e outros). */
export async function compartilharConsulta(a: Agendamento): Promise<'compartilhado' | 'cancelado'> {
  try {
    const r = await Share.share({ message: textoDaConsulta(a) })
    return r.action === Share.dismissedAction ? 'cancelado' : 'compartilhado'
  } catch {
    return 'cancelado'
  }
}

function dataGoogle(instante: number) {
  return new Date(instante).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/**
 * Abre o Google Agenda com a consulta já preenchida (modelo de evento por
 * link, sem chave). A duração de 30 minutos é a padrão das janelas na API.
 * O lembrete do próprio Google Agenda avisa antes do horário.
 */
export function urlLembrete(a: Agendamento) {
  const inicio = Date.parse(a.dataHora)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Consulta de ${a.especialidade.nome}`,
    dates: `${dataGoogle(inicio)}/${dataGoogle(inicio + 30 * 60_000)}`,
    details: textoDaConsulta(a),
    location: `${a.clinica.nome}, ${a.clinica.endereco}`,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
