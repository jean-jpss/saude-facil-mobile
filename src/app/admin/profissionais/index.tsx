import { useRouter, type Href } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { profissionais } from '@/api/servicos'
import type { Profissional } from '@/api/tipos'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, BotaoLink, Cabecalho, Campo, Carregando, Dialogo, Entrada, ErroCarregar, EtiquetaAtivo, Texto, Vazio } from '@/componentes/ui'
import { cor } from '@/tema'
import { useCarregar } from '@/utils/useCarregar'

export default function ProfissionaisAdmin() {
  const router = useRouter()
  const [texto, setTexto] = useState('')
  const [busca, setBusca] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setBusca(texto.trim()), 400)
    return () => clearTimeout(t)
  }, [texto])
  const { dados, carregando, erro, recarregar } = useCarregar(() => profissionais.listar({ busca: busca || undefined, incluirInativos: true }), [busca])
  const [alvo, setAlvo] = useState<Profissional | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function alternar() {
    if (!alvo) return
    setSalvando(true)
    setErroAcao(null)
    try {
      if (alvo.ativo) await profissionais.desativar(alvo.idProfissional)
      else await profissionais.atualizar(alvo.idProfissional, { ativo: true })
      setAviso(`${alvo.nome} foi ${alvo.ativo ? 'desativado(a)' : 'reativado(a)'}.`)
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
      <Cabecalho titulo="Profissionais" subtitulo="Cada profissional entra com o e-mail e a senha inicial que você cadastrar."
        acoes={<BotaoLink para="/admin/profissionais/novo" tamanho="medio" icone="mais">Novo profissional</BotaoLink>} />
      <View style={{ marginBottom: 20 }}>
        <Campo rotulo="Procurar"><Entrada value={texto} onChangeText={setTexto} placeholder="Nome ou número do registro" /></Campo>
      </View>
      {aviso ? <Aviso tipo="sucesso" estilo={{ marginBottom: 16 }}>{aviso}</Aviso> : null}
      {carregando && !dados ? <Carregando /> : erro ? <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} /> : !dados?.length ? (
        <Vazio icone="estetoscopio" titulo={busca ? 'Ninguém encontrado' : 'Nenhum profissional cadastrado'} />
      ) : (
        <View style={{ gap: 12 }}>
          {dados.map((p) => (
            <View key={p.idProfissional} style={{ gap: 6, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }}>
              <Texto v="titulo" t={19} c={cor.azulEscuro}>{p.nome}</Texto>
              <EtiquetaAtivo ativo={p.ativo} />
              <Texto c={cor.tintaSuave}>{p.registro}, {p.email}</Texto>
              {p.especialidades.length ? <Texto>{p.especialidades.map((e) => e.nome).join(', ')}</Texto> : <Texto c={cor.perigo}>Sem especialidade</Texto>}
              <Texto c={cor.tintaSuave}>{p.clinicas.filter((c) => c.ativo).map((c) => c.nome).join(', ') || 'Sem clínica'}</Texto>
              <View style={{ gap: 8, marginTop: 6 }}>
                <Botao variante="secundario" tamanho="medio" icone="editar" onPress={() => router.push(`/admin/profissionais/${p.idProfissional}` as Href)}>Editar</Botao>
                <Botao variante="secundario" tamanho="medio" onPress={() => { setAlvo(p); setErroAcao(null) }}>{p.ativo ? 'Desativar' : 'Reativar'}</Botao>
              </View>
            </View>
          ))}
        </View>
      )}

      <Dialogo aberto={!!alvo} aoFechar={() => setAlvo(null)} titulo={alvo?.ativo ? 'Desativar profissional?' : 'Reativar profissional?'}
        acoes={<>
          <Botao variante="secundario" onPress={() => setAlvo(null)} disabled={salvando}>Voltar</Botao>
          <Botao variante={alvo?.ativo ? 'perigo' : 'confirmar'} onPress={alternar} carregando={salvando}>{alvo?.ativo ? 'Desativar' : 'Reativar'}</Botao>
        </>}>
        <Texto>{alvo?.ativo
          ? `${alvo?.nome} deixa de aparecer para os pacientes e não consegue mais entrar no sistema. Com consultas futuras marcadas, o sistema não deixa desativar.`
          : `${alvo?.nome} volta a aparecer para os pacientes e a entrar no sistema.`}</Texto>
        {erroAcao ? <Aviso tipo="erro">{erroAcao}</Aviso> : null}
      </Dialogo>
    </Pagina>
  )
}
