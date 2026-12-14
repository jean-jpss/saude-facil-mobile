import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { clinicas } from '@/api/servicos'
import type { Clinica } from '@/api/tipos'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, BotaoLink, Cabecalho, Carregando, Dialogo, ErroCarregar, EtiquetaAtivo, Texto, Vazio } from '@/componentes/ui'
import { cor } from '@/tema'
import { telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

export default function ClinicasAdmin() {
  const router = useRouter()
  const { dados, carregando, erro, recarregar } = useCarregar(() => clinicas.listar({ incluirInativas: true }))
  const [alvo, setAlvo] = useState<Clinica | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function alternar() {
    if (!alvo) return
    setSalvando(true)
    setErroAcao(null)
    try {
      if (alvo.ativo) await clinicas.desativar(alvo.idClinica)
      else await clinicas.atualizar(alvo.idClinica, { ativo: true })
      setAviso(`${alvo.nome} foi ${alvo.ativo ? 'desativada' : 'reativada'}.`)
      setAlvo(null)
      recarregar()
    } catch (e) {
      setErroAcao(mensagemDeErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Pagina>
      <Cabecalho titulo="Clínicas" subtitulo="Clínica desativada some da busca do paciente, mas o histórico continua guardado."
        acoes={<BotaoLink para="/admin/clinicas/nova" tamanho="medio" icone="mais">Nova clínica</BotaoLink>} />
      {aviso ? <Aviso tipo="sucesso" estilo={{ marginBottom: 16 }}>{aviso}</Aviso> : null}
      {carregando && !dados ? <Carregando /> : erro ? <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} /> : !dados?.length ? (
        <Vazio icone="clinica" titulo="Nenhuma clínica cadastrada" acao={<BotaoLink para="/admin/clinicas/nova" icone="mais">Cadastrar clínica</BotaoLink>} />
      ) : (
        <View style={{ gap: 12 }}>
          {dados.map((c) => (
            <View key={c.idClinica} style={{ gap: 6, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }}>
              <Texto v="titulo" t={19} c={cor.azulEscuro}>{c.nome}</Texto>
              <EtiquetaAtivo ativo={c.ativo} />
              <Texto c={cor.tintaSuave}>{c.endereco.completo}</Texto>
              {c.telefone ? <Texto c={cor.tintaSuave}>{telefoneLegivel(c.telefone)}</Texto> : null}
              {c.especialidades.length ? <Texto>{c.especialidades.join(', ')}</Texto> : <Texto c={cor.perigo}>Sem especialidade cadastrada</Texto>}
              <View style={{ gap: 8, marginTop: 6 }}>
                <Botao variante="secundario" tamanho="medio" icone="editar" onPress={() => router.push(`/admin/clinicas/${c.idClinica}` as Href)}>Editar</Botao>
                <Botao variante="secundario" tamanho="medio" onPress={() => { setAlvo(c); setErroAcao(null) }}>{c.ativo ? 'Desativar' : 'Reativar'}</Botao>
              </View>
            </View>
          ))}
        </View>
      )}

      <Dialogo aberto={!!alvo} aoFechar={() => setAlvo(null)} titulo={alvo?.ativo ? 'Desativar clínica?' : 'Reativar clínica?'}
        acoes={<>
          <Botao variante="secundario" onPress={() => setAlvo(null)} disabled={salvando}>Voltar</Botao>
          <Botao variante={alvo?.ativo ? 'perigo' : 'confirmar'} onPress={alternar} carregando={salvando}>{alvo?.ativo ? 'Desativar' : 'Reativar'}</Botao>
        </>}>
        <Texto>{alvo?.ativo
          ? `${alvo?.nome} deixa de aparecer para os pacientes. Se houver consultas futuras marcadas, o sistema não deixa desativar.`
          : `${alvo?.nome} volta a aparecer para os pacientes.`}</Texto>
        {erroAcao ? <Aviso tipo="erro">{erroAcao}</Aviso> : null}
      </Dialogo>
    </Pagina>
  )
}
