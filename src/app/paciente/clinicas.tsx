import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { clinicas } from '@/api/servicos'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { BotaoLink, Cabecalho, Campo, Carregando, Entrada, ErroCarregar, Texto, Vazio } from '@/componentes/ui'
import { cor } from '@/tema'
import { urlMapa, urlTelefone } from '@/utils/acoes'
import { telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

// "Ver o endereço e como chegar" foi pedido por 9 de 18 participantes.
export default function Clinicas() {
  const [texto, setTexto] = useState('')
  const [busca, setBusca] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setBusca(texto.trim()), 400)
    return () => clearTimeout(t)
  }, [texto])
  const { dados, carregando, erro, recarregar } = useCarregar(() => clinicas.listar({ busca: busca || undefined }), [busca])

  return (
    <Pagina>
      <Cabecalho titulo="Clínicas e endereços" voltar={{ para: '/paciente/inicio', texto: 'Início' }}
        subtitulo="Onde ficam, quando funcionam e como falar com cada clínica." />

      <Campo rotulo="Procurar por nome ou bairro">
        <Entrada value={texto} onChangeText={setTexto} placeholder="Exemplo: Derby, Ilha do Leite" returnKeyType="search" />
      </Campo>

      <View style={{ marginTop: 24, gap: 16 }}>
        {carregando && !dados ? <Carregando texto="Buscando clínicas…" /> : erro ? (
          <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} />
        ) : !dados?.length ? (
          <Vazio icone="clinica" titulo="Nenhuma clínica encontrada">{busca ? `Nada com "${busca}". Tente outro nome ou bairro.` : 'Ainda não há clínicas cadastradas.'}</Vazio>
        ) : dados.map((c) => (
          <View key={c.idClinica} style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco }}>
            <View style={{ padding: 18, gap: 8 }}>
              <Texto v="titulo" t={21} c={cor.azulEscuro}>{c.nome}</Texto>
              {c.endereco.bairro ? <Texto v="negrito" c={cor.agua}>{c.endereco.bairro}</Texto> : null}
              <LinhaIcone icone="mapa" texto={c.endereco.completo} />
              {c.horarioFuncionamento ? <LinhaIcone icone="relogio" texto={c.horarioFuncionamento} /> : null}
              {c.telefone ? <LinhaIcone icone="telefone" texto={telefoneLegivel(c.telefone)} /> : null}
              {c.especialidades.length > 0 ? (
                <View style={{ gap: 6, marginTop: 4 }}>
                  <Texto t={15} c={cor.tintaSuave}>Especialidades</Texto>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {c.especialidades.map((e) => (
                      <View key={e} style={{ borderRadius: 999, backgroundColor: cor.azulClaro, paddingHorizontal: 12, paddingVertical: 4 }}>
                        <Texto v="negrito" t={15} c={cor.azul}>{e}</Texto>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
            <View style={{ gap: 8, borderTopWidth: 1, borderColor: cor.linha, padding: 14 }}>
              <BotaoLink para={urlMapa(`${c.nome}, ${c.endereco.completo}`)} variante="secundario" tamanho="medio" icone="mapa">Como chegar</BotaoLink>
              {c.telefone ? <BotaoLink para={urlTelefone(c.telefone)} variante="secundario" tamanho="medio" icone="telefone">Ligar</BotaoLink> : null}
              <BotaoLink para={`/paciente/agendar?clinica=${c.idClinica}`} tamanho="medio" icone="calendarioMais">Marcar nesta clínica</BotaoLink>
            </View>
          </View>
        ))}
      </View>
    </Pagina>
  )
}

function LinhaIcone({ icone, texto }: { icone: string; texto: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <View style={{ marginTop: 4 }}><Icone nome={icone} tamanho={20} cor={cor.tintaSuave} /></View>
      <Texto estilo={{ flex: 1 }}>{texto}</Texto>
    </View>
  )
}
