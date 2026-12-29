import { indicadorMunicipal } from './opcoesIndicadores';

// Configuração dos indicadores municipais do layout em desenvolvimento
// (/desenvolvimento/indicadores). Os nomes são os oficiais, de utils/opcoesIndicadores.
//
// Campos de cada indicador:
//   oQueE              — explicação em uma frase, em linguagem simples
//   tipo               — 'serie' (um valor por município e ano) ou 'composicao'
//   endpoint, tipos    — chave do apiService e tipos aceitos na resposta (vazio = 1º número)
//   unidade            — 'pct' (%), 'reais' (R$, nominais) ou 'razao' (R$ para cada R$ 100)
//   minimo(ano)        — mínimo legal daquele ano (ou null); desenha a linha e conta quem cumpre
//   ignorarZero        — 0 significa "não se aplica" (ex.: município que não recebe VAAT)
//   desde              — primeiro ano em que o indicador existe

const TIPOS_MDE = [
  'MINIMO_DE_25_PORCENTO_DAS_RECEITAS_RESULTANTES_DE_IMPOSTOS',
  'MINIMO_DE_25_PORCENTO_DAS_RECEITAS_RESULTANTES_DE_IMPOSTOS_MDE',
  'PERCENTUAL_DE_APLICACAO_MDE_SOBRE_RECEITA_LIQUIDA_IMPOSTOS',
  'PERCENTUAL_APLICADO_MDE',
];
const TIPOS_FUNDEB_PROFISSIONAIS = [
  'MINIMO_60_PORCENTO_DO_FUNDEF_NA_REMUNERACAO_ENSINO_FUNDAMENTAL',
  'MINIMO_60_PORCENTO_FUNDEB_REMUNERACAO_MAGISTERIO_EDUCACAO',
  'MINIMO_60_PORCENTO_FUNDEB_REMUNERACAO_MAGISTERIO',
  'PERCENTUAL_APLICADO_PROFISSIONAIS_EDUCACAO',
];

export const INDICADORES = {
  composicaoReceitas: {
    oQueE: 'Peso de cada imposto e de cada transferência no total que o município recebe.',
    tipo: 'composicao',
    unidade: 'pct',
  },
  participacaoImpostosProprios: {
    oQueE: 'Quanto da receita de impostos e transferências vem do IPTU, ITBI, ISS e IRRF, que o próprio município arrecada. Quanto maior, menos depende de repasses.',
    tipo: 'serie', endpoint: 'participacao-receita-impostos-proprios', tipos: ['PARTICIPACAO_RECEITA_IMPOSTOS_PROPRIOS'], unidade: 'pct',
  },
  participacaoTransferencias: {
    oQueE: 'Quanto da receita de impostos e transferências vem de repasses da União e do Estado (FPM, cota-parte do ICMS e outros).',
    tipo: 'serie', endpoint: 'participacao-transferencias', tipos: ['PARTICIPACAO_TRANSFERENCIAS'], unidade: 'pct',
  },
  razaoImpostosTransferencias: {
    oQueE: 'Quantos reais o município arrecada com os próprios impostos para cada R$ 100 que recebe em transferências.',
    tipo: 'serie', endpoint: 'razao-impostos-transferencias', tipos: ['RAZAO_IMPOSTOS_TRANSFERENCIAS'], unidade: 'razao',
  },
  razaoTransferenciasImpostos: {
    oQueE: 'Quantos reais o município recebe em transferências para cada R$ 100 que arrecada com os próprios impostos.',
    tipo: 'serie', endpoint: 'razao-transferencias-impostos', tipos: ['RAZAO_TRANSFERENCIAS_IMPOSTOS'], unidade: 'razao',
  },
  participacaoFundeb: {
    oQueE: 'Receitas do Fundeb divididas pela receita resultante de impostos. Passa de 100% quando o município recebe do Fundeb mais do que essa receita.',
    tipo: 'serie', endpoint: 'participacao-fundeb', tipos: ['PARTICIPACAO_FUNDEB'], unidade: 'pct',
  },

  rpeb: {
    oQueE: 'Total mínimo de recursos que o município deve ter para a educação básica: parte vinculada dos impostos, Fundeb, complementação da União e salário-educação. Valores nominais.',
    tipo: 'serie', endpoint: 'composicao_rpeb_financiamento', tipos: ['RPEB_FINANCING_CAPACITY'], unidade: 'reais',
  },
  despesaTotalEducacao: {
    oQueE: 'Quanto o município gastou em educação contando para o mínimo constitucional. Valores nominais.',
    tipo: 'serie', endpoint: 'mde_total_expense', tipos: ['DESPESA_TOTAL_MDE'], unidade: 'reais',
  },

  participacaoFundebMde: {
    oQueE: 'Receitas do Fundeb divididas pelo valor aplicado em MDE que conta para o mínimo de 25%, que considera só os impostos. Por isso costuma passar de 100%.',
    tipo: 'serie', endpoint: 'fundeb_participation_mde', tipos: ['PARTICIPACAO_FUNDEB_MDE'], unidade: 'pct',
  },
  resultadoLiquidoFundeb: {
    oQueE: 'Diferença entre o que o município recebe do Fundeb e o que contribui para ele, em % do que recebe. Positivo: ganha com a redistribuição; negativo: perde.',
    tipo: 'serie', endpoint: 'resultado_liquido_fundeb', tipos: ['RESULTADO_LIQUIDO_FUNDEB'], unidade: 'pct', permiteNegativo: true,
  },
  participacaoComplementacaoUniao: {
    oQueE: 'Quanto do Fundeb do município vem da complementação paga pela União (VAAF, VAAT e VAAR).',
    tipo: 'serie', endpoint: 'participacao_complementacao_uniao', tipos: ['PARTICIPACAO_COMPLEMENTACAO_UNIAO'], unidade: 'pct',
  },

  aplicacaoMde: {
    oQueE: 'Parte da receita de impostos e transferências que o município aplicou na educação. A Constituição exige pelo menos 25%.',
    tipo: 'serie', endpoint: 'constitutionalLimitMde', tipos: TIPOS_MDE, unidade: 'pct',
    minimo: () => 25, notaPandemia: true,
  },
  aplicacaoFundebProfissionais: {
    oQueE: 'Parte do Fundeb usada para pagar os profissionais da educação básica. O mínimo era 60% (magistério) até 2020 e passou a 70% (profissionais da educação) com o novo Fundeb, em 2021.',
    tipo: 'serie', endpoint: 'expensesBasicEducationFundeb', tipos: TIPOS_FUNDEB_PROFISSIONAIS, unidade: 'pct',
    minimo: (ano) => (Number(ano) >= 2021 ? 70 : 60),
  },
  aplicacaoVaatInfantil: {
    oQueE: 'Parte da complementação VAAT da União aplicada na educação infantil. O mínimo é 50%. Só vale para os municípios que recebem VAAT (a partir de 2021).',
    tipo: 'serie', endpoint: 'aplicacao_vaat_educacao_infantil', tipos: ['APLICACAO_VAAT_EDUCACAO_INFANTIL'], unidade: 'pct',
    minimo: () => 50, ignorarZero: true, desde: 2021,
  },
  aplicacaoVaatCapital: {
    oQueE: 'Parte da complementação VAAT da União aplicada em despesas de capital (obras e equipamentos). O mínimo é 15%. Só vale para os municípios que recebem VAAT.',
    tipo: 'serie', endpoint: 'aplicacao_vaat_despesa_capital', tipos: ['APLICACAO_VAAT_DESPESA_CAPITAL'], unidade: 'pct',
    minimo: () => 15, ignorarZero: true, desde: 2021,
  },

  despesaPessoalAtivo: {
    oQueE: 'Despesa com profissionais em atividade dividida pelo valor aplicado em MDE que conta para o mínimo de 25%. A despesa inclui outras fontes, como o Fundeb; por isso costuma passar de 100%. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_pessoal_ativo', tipos: ['DESPESAS_PESSOAL_ATIVO_MDE'], unidade: 'pct', desde: 2021,
  },
  despesaPessoalInativo: {
    oQueE: 'Despesa com aposentadorias e pensões dividida pelo valor aplicado em MDE que conta para o mínimo de 25%. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_pessoal_inativo', tipos: ['DESPESAS_PESSOAL_INATIVO_MDE'], unidade: 'pct', desde: 2021,
  },
  despesaCapital: {
    oQueE: 'Despesa com obras, reformas e equipamentos dividida pelo valor aplicado em MDE que conta para o mínimo de 25%. A despesa inclui outras fontes e pode passar de 100%. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_capital', tipos: ['DESPESAS_CAPITAL_MDE'], unidade: 'pct', desde: 2021,
  },
  transferenciasPrivadas: {
    oQueE: 'Repasses a instituições sem fins lucrativos conveniadas (como creches comunitárias) divididos pelo valor aplicado em MDE que conta para o mínimo de 25%. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_transferencias_instituicoes_privadas', tipos: ['TRANSFERENCIAS_INSTITUICOES_PRIVADAS_MDE'], unidade: 'pct', desde: 2021,
  },
};

// o título de cada um é o nome oficial (utils/opcoesIndicadores)
Object.keys(INDICADORES).forEach((k) => { INDICADORES[k].titulo = indicadorMunicipal(k)?.nome || k; });

export const INDICADOR_PADRAO = 'composicaoReceitas';
export const ehIndicadorValido = (chave) => Boolean(chave && indicadorMunicipal(chave));
