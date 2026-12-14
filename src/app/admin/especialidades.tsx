import { useRef, useState, type ComponentRef } from 'react'
import { ScrollView, View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { especialidades } from '@/api/servicos'
import type { Especialidade } from '@/api/tipos'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, Cabecalho, Campo, Carregando, Dialogo, Entrada, ErroCarregar, EtiquetaAtivo, Secao, Texto } from '@/componentes/ui'
import { cor } from '@/tema'
import { useCarregar } from '@/utils/useCarregar'

export default function EspecialidadesAdmin() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => especialidades.listar(true))
  const [editando, setEditando] = useState<Especialidade | null>(null)
  const [alvo, setAlvo] = useState<Especialidade | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null)

  async function alternar() {
    if (!alvo) return
    setSalvando(true)
    setErroAcao(null)
    try {
      if (alvo.ativo) await especialidades.desativar(alvo.idEspecialidade)
      else await especialidades.atualizar(alvo.idEspecialidade, { ativo: true })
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
    <Pagina refRolagem={rolagem}>
      <Cabecalho titulo="Especialidades"
        subtitulo="A descrição aparece para o paciente na hora de escolher. Use palavras do dia a dia, sem termos técnicos." />

      <FormEspecialidade key={editando?.idEspecialidade ?? 'nova'} especialidade={editando}
        aoSalvar={(nome) => { setAviso(editando ? `${nome} foi atualizada.` : `${nome} foi cadastrada.`); setEditando(null); recarregar() }}
        aoCancelar={() => setEditando(null)} />

      {aviso ? <Aviso tipo="sucesso" estilo={{ marginTop: 20 }}>{aviso}</Aviso> : null}

      <Secao titulo="Cadastradas">
        {carregando && !dados ? <Carregando /> : erro ? <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} /> : (
          <View style={{ gap: 12 }}>
            {(dados ?? []).map((e) => (
              <View key={e.idEspecialidade} style={{ gap: 6, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }}>
                <Texto v="negrito" t={19}>{e.nome}</Texto>
                <EtiquetaAtivo ativo={e.ativo} />
                <Texto c={cor.tintaSuave}>{e.descricao || 'Sem descrição'}</Texto>
                <View style={{ gap: 8, marginTop: 6 }}>
                  <Botao variante="secundario" tamanho="medio" icone="editar" onPress={() => { setEditando(e); rolagem.current?.scrollTo({ y: 0, animated: true }) }}>Editar</Botao>
                  <Botao variante="secundario" tamanho="medio" onPress={() => { setAlvo(e); setErroAcao(null) }}>{e.ativo ? 'Desativar' : 'Reativar'}</Botao>
                </View>
              </View>
            ))}
          </View>
        )}
      </Secao>

      <Dialogo aberto={!!alvo} aoFechar={() => setAlvo(null)} titulo={alvo?.ativo ? 'Desativar especialidade?' : 'Reativar especialidade?'}
        acoes={<>
          <Botao variante="secundario" onPress={() => setAlvo(null)} disabled={salvando}>Voltar</Botao>
          <Botao variante={alvo?.ativo ? 'perigo' : 'confirmar'} onPress={alternar} carregando={salvando}>{alvo?.ativo ? 'Desativar' : 'Reativar'}</Botao>
        </>}>
        <Texto>{alvo?.ativo ? `${alvo?.nome} deixa de aparecer para os pacientes. Com consultas futuras marcadas, o sistema não deixa desativar.` : `${alvo?.nome} volta a aparecer para os pacientes.`}</Texto>
        {erroAcao ? <Aviso tipo="erro">{erroAcao}</Aviso> : null}
      </Dialogo>
    </Pagina>
  )
}

function FormEspecialidade({ especialidade, aoSalvar, aoCancelar }: { especialidade: Especialidade | null; aoSalvar: (nome: string) => void; aoCancelar: () => void }) {
  const [nome, setNome] = useState(especialidade?.nome ?? '')
  const [descricao, setDescricao] = useState(especialidade?.descricao ?? '')
  const [erroNome, setErroNome] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function salvar() {
    if (nome.trim().length < 3) {
      setErroNome('O nome precisa ter pelo menos 3 letras.')
      return
    }
    setErroNome(null)
    setSalvando(true)
    setErro(null)
    try {
      if (especialidade) await especialidades.atualizar(especialidade.idEspecialidade, { nome: nome.trim(), descricao: descricao.trim() || null })
      else await especialidades.criar({ nome: nome.trim(), descricao: descricao.trim() || null })
      aoSalvar(nome.trim())
    } catch (err) {
      setErro(mensagemDeErro(err))
      setSalvando(false)
    }
  }

  return (
    <View style={{ gap: 16, borderWidth: 2, borderColor: 'rgba(23,55,94,0.2)', borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
      <Texto v="titulo" t={20} c={cor.azulEscuro}>{especialidade ? `Editar ${especialidade.nome}` : 'Nova especialidade'}</Texto>
      <Campo rotulo="Nome" erro={erroNome}><Entrada value={nome} onChangeText={setNome} invalido={!!erroNome} /></Campo>
      <Campo rotulo="Descrição para o paciente" opcional ajuda="Exemplo: Cuida do coração e da pressão alta.">
        <Entrada multiline value={descricao} onChangeText={setDescricao} />
      </Campo>
      {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
      <Botao variante="confirmar" icone="check" carregando={salvando} onPress={salvar}>{especialidade ? 'Salvar' : 'Cadastrar'}</Botao>
      {especialidade ? <Botao variante="secundario" onPress={aoCancelar}>Cancelar edição</Botao> : null}
    </View>
  )
}
