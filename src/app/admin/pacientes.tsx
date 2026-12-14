import { useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { pacientes } from '@/api/servicos'
import type { Paciente } from '@/api/tipos'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, Cabecalho, Campo, Carregando, Entrada, LinkTexto, Texto, Vazio } from '@/componentes/ui'
import { cor } from '@/tema'
import { idade } from '@/utils/datas'
import { cpfOculto, isoParaDataBr, mascaraCpf, somenteDigitos, telefoneLegivel } from '@/utils/formatos'

export default function PacientesAdmin() {
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState<Paciente[] | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [verCpf, setVerCpf] = useState<number | null>(null)

  async function buscar() {
    const digitos = somenteDigitos(texto)
    const ehCpf = digitos.length === 11 && /^[\d.\-\s]+$/.test(texto)
    if (!ehCpf && texto.trim().length > 0 && texto.trim().length < 2) {
      setErro('Digite pelo menos 2 letras do nome.')
      return
    }
    setCarregando(true)
    setErro(null)
    try {
      setLista(await pacientes.buscar(ehCpf ? { cpf: digitos } : { nome: texto.trim() || undefined }))
    } catch (err) {
      setErro(mensagemDeErro(err))
    } finally {
      setCarregando(false)
    }
  }

  return (
    <Pagina>
      <Cabecalho titulo="Pacientes" subtitulo="Consulta de cadastro. O CPF fica escondido até você pedir para ver." />
      <View style={{ gap: 12 }}>
        <Campo rotulo="Nome ou CPF">
          <Entrada value={texto} onChangeText={setTexto} placeholder="Deixe vazio para ver os primeiros 50" returnKeyType="search" onSubmitEditing={buscar} />
        </Campo>
        <Botao icone="busca" carregando={carregando} onPress={buscar}>Buscar</Botao>
      </View>

      <View style={{ marginTop: 24, gap: 12 }}>
        {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
        {carregando && !lista ? <Carregando /> : null}
        {lista && lista.length === 0 ? <Vazio icone="pessoas" titulo="Nenhum paciente encontrado" /> : null}
        {lista?.map((p) => (
          <View key={p.idPaciente} style={{ gap: 2, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }}>
            <Texto v="negrito" t={19}>{p.nome}</Texto>
            <Texto c={cor.tintaSuave}>{isoParaDataBr(p.dataNascimento)}{idade(p.dataNascimento) !== null ? `, ${idade(p.dataNascimento)} anos` : ''}</Texto>
            <Texto c={cor.tintaSuave}>{p.email}</Texto>
            <Texto c={cor.tintaSuave}>{telefoneLegivel(p.telefone) || 'Sem telefone'}</Texto>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Texto c={cor.tintaSuave}>CPF {verCpf === p.idPaciente ? mascaraCpf(p.cpf) : cpfOculto(p.cpf)}</Texto>
              <LinkTexto onPress={() => setVerCpf(verCpf === p.idPaciente ? null : p.idPaciente)}>{verCpf === p.idPaciente ? 'Esconder' : 'Ver'}</LinkTexto>
            </View>
          </View>
        ))}
      </View>
    </Pagina>
  )
}
