// Catálogo dos indicadores municipais, agrupados pela pergunta que respondem.
// Fonte única para a página /indicadores: o catálogo da tela, o painel
// (PainelIndicador) e o link compartilhável (?indicador=<chave>).
//
// Campos de cada indicador:
//   titulo, curto      — nome completo e nome curto (usado no catálogo)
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
  // ---- De onde vem o dinheiro?
  composicaoReceitas: {
    curto: 'De onde vem a receita',
    titulo: 'De onde vem a receita de impostos e transferências',
    oQueE: 'Peso de cada imposto e de cada transferência no total que o município recebe.',
    tipo: 'composicao',
    unidade: 'pct',
  },
  participacaoImpostosProprios: {
    curto: 'Impostos próprios',
    titulo: 'Participação dos impostos próprios na receita',
    oQueE: 'Quanto da receita de impostos e transferências vem do IPTU, ITBI, ISS e IRRF, que o próprio município arrecada. Quanto maior, menos depende de repasses.',
    tipo: 'serie', endpoint: 'participacao-receita-impostos-proprios', tipos: ['PARTICIPACAO_RECEITA_IMPOSTOS_PROPRIOS'], unidade: 'pct',
  },
  participacaoTransferencias: {
    curto: 'Transferências',
    titulo: 'Participação das transferências na receita',
    oQueE: 'Quanto da receita de impostos e transferências vem de repasses da União e do Estado (FPM, cota-parte do ICMS e outros).',
    tipo: 'serie', endpoint: 'participacao-transferencias', tipos: ['PARTICIPACAO_TRANSFERENCIAS'], unidade: 'pct',
  },
  razaoImpostosTransferencias: {
    curto: 'Impostos para cada R$ 100 de repasses',
    titulo: 'Impostos próprios para cada R$ 100 de transferências',
    oQueE: 'Quantos reais o município arrecada com os próprios impostos para cada R$ 100 que recebe em transferências.',
    tipo: 'serie', endpoint: 'razao-impostos-transferencias', tipos: ['RAZAO_IMPOSTOS_TRANSFERENCIAS'], unidade: 'razao',
  },
  razaoTransferenciasImpostos: {
    curto: 'Repasses para cada R$ 100 de impostos',
    titulo: 'Transferências para cada R$ 100 de impostos próprios',
    oQueE: 'Quantos reais o município recebe em transferências para cada R$ 100 que arrecada com os próprios impostos.',
    tipo: 'serie', endpoint: 'razao-transferencias-impostos', tipos: ['RAZAO_TRANSFERENCIAS_IMPOSTOS'], unidade: 'razao',
  },
  participacaoFundeb: {
    curto: 'Fundeb na receita',
    titulo: 'Participação do Fundeb na receita do município',
    oQueE: 'Quanto da receita do município vem do Fundeb.',
    tipo: 'serie', endpoint: 'participacao-fundeb', tipos: ['PARTICIPACAO_FUNDEB'], unidade: 'pct',
  },

  // ---- Quanto o município tem para a educação?
  rpeb: {
    curto: 'Receita potencial (RPEB)',
    titulo: 'Receita potencial mínima vinculada à educação básica (RPEB)',
    oQueE: 'Total mínimo de recursos que o município deve ter para a educação básica: parte vinculada dos impostos, Fundeb, complementação da União e salário-educação. Valores nominais.',
    tipo: 'serie', endpoint: 'composicao_rpeb_financiamento', tipos: ['RPEB_FINANCING_CAPACITY'], unidade: 'reais',
  },
  despesaTotalEducacao: {
    curto: 'Despesa total em MDE',
    titulo: 'Despesa total em manutenção e desenvolvimento do ensino (MDE)',
    oQueE: 'Quanto o município gastou em educação contando para o mínimo constitucional. Valores nominais.',
    tipo: 'serie', endpoint: 'mde_total_expense', tipos: ['DESPESA_TOTAL_MDE'], unidade: 'reais',
  },

  // ---- Como o Fundeb pesa nas contas?
  participacaoFundebMde: {
    curto: 'Fundeb na despesa em MDE',
    titulo: 'Participação do Fundeb na despesa em MDE',
    oQueE: 'Quanto do que o município gasta em educação (MDE) é pago com recursos do Fundeb.',
    tipo: 'serie', endpoint: 'fundeb_participation_mde', tipos: ['PARTICIPACAO_FUNDEB_MDE'], unidade: 'pct',
  },
  resultadoLiquidoFundeb: {
    curto: 'Resultado líquido do Fundeb',
    titulo: 'Resultado líquido do Fundeb',
    oQueE: 'Diferença entre o que o município recebe do Fundeb e o que contribui para ele, em % do que recebe. Positivo: ganha com a redistribuição; negativo: perde.',
    tipo: 'serie', endpoint: 'resultado_liquido_fundeb', tipos: ['RESULTADO_LIQUIDO_FUNDEB'], unidade: 'pct', permiteNegativo: true,
  },
  participacaoComplementacaoUniao: {
    curto: 'Complementação da União',
    titulo: 'Participação da complementação da União no Fundeb',
    oQueE: 'Quanto do Fundeb do município vem da complementação paga pela União (VAAF, VAAT e VAAR).',
    tipo: 'serie', endpoint: 'participacao_complementacao_uniao', tipos: ['PARTICIPACAO_COMPLEMENTACAO_UNIAO'], unidade: 'pct',
  },

  // ---- A prefeitura cumpre o que a lei exige?
  aplicacaoMde: {
    curto: 'MDE (mínimo 25%)',
    titulo: 'Aplicação em manutenção e desenvolvimento do ensino (MDE)',
    oQueE: 'Parte da receita de impostos e transferências que o município aplicou na educação. A Constituição exige pelo menos 25%.',
    tipo: 'serie', endpoint: 'constitutionalLimitMde', tipos: TIPOS_MDE, unidade: 'pct',
    minimo: () => 25, notaPandemia: true,
  },
  aplicacaoFundebProfissionais: {
    curto: 'Fundeb nos profissionais (mínimo 70%)',
    titulo: 'Aplicação do Fundeb na remuneração dos profissionais da educação',
    oQueE: 'Parte do Fundeb usada para pagar os profissionais da educação básica. O mínimo era 60% (magistério) até 2020 e passou a 70% (profissionais da educação) com o novo Fundeb, em 2021.',
    tipo: 'serie', endpoint: 'expensesBasicEducationFundeb', tipos: TIPOS_FUNDEB_PROFISSIONAIS, unidade: 'pct',
    minimo: (ano) => (Number(ano) >= 2021 ? 70 : 60),
  },
  aplicacaoVaatInfantil: {
    curto: 'VAAT na educação infantil (mínimo 50%)',
    titulo: 'Aplicação da complementação VAAT na educação infantil',
    oQueE: 'Parte da complementação VAAT da União aplicada na educação infantil. O mínimo é 50%. Só vale para os municípios que recebem VAAT (a partir de 2021).',
    tipo: 'serie', endpoint: 'aplicacao_vaat_educacao_infantil', tipos: ['APLICACAO_VAAT_EDUCACAO_INFANTIL'], unidade: 'pct',
    minimo: () => 50, ignorarZero: true, desde: 2021,
  },
  aplicacaoVaatCapital: {
    curto: 'VAAT em despesas de capital (mínimo 15%)',
    titulo: 'Aplicação da complementação VAAT em despesas de capital',
    oQueE: 'Parte da complementação VAAT da União aplicada em despesas de capital (obras e equipamentos). O mínimo é 15%. Só vale para os municípios que recebem VAAT.',
    tipo: 'serie', endpoint: 'aplicacao_vaat_despesa_capital', tipos: ['APLICACAO_VAAT_DESPESA_CAPITAL'], unidade: 'pct',
    minimo: () => 15, ignorarZero: true, desde: 2021,
  },

  // ---- Em que a educação gasta?
  despesaPessoalAtivo: {
    curto: 'Pessoal ativo',
    titulo: 'Despesa com pessoal ativo na despesa em MDE',
    oQueE: 'Quanto da despesa em MDE vai para salários e encargos dos profissionais em atividade. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_pessoal_ativo', tipos: ['DESPESAS_PESSOAL_ATIVO_MDE'], unidade: 'pct', desde: 2021,
  },
  despesaPessoalInativo: {
    curto: 'Pessoal inativo',
    titulo: 'Despesa com pessoal inativo na despesa em MDE',
    oQueE: 'Quanto da despesa em MDE vai para aposentadorias e pensões. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_pessoal_inativo', tipos: ['DESPESAS_PESSOAL_INATIVO_MDE'], unidade: 'pct', desde: 2021,
  },
  despesaCapital: {
    curto: 'Despesas de capital',
    titulo: 'Despesas de capital na despesa em MDE',
    oQueE: 'Quanto da despesa em MDE vai para obras, reformas e equipamentos. Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_capital', tipos: ['DESPESAS_CAPITAL_MDE'], unidade: 'pct', desde: 2021,
  },
  transferenciasPrivadas: {
    curto: 'Transferências a instituições',
    titulo: 'Transferências a instituições comunitárias, confessionais ou filantrópicas',
    oQueE: 'Quanto da despesa em MDE é repassado a instituições sem fins lucrativos conveniadas (como creches comunitárias). Disponível a partir de 2021.',
    tipo: 'serie', endpoint: 'mde_transferencias_instituicoes_privadas', tipos: ['TRANSFERENCIAS_INSTITUICOES_PRIVADAS_MDE'], unidade: 'pct', desde: 2021,
  },
};

export const PERGUNTAS = [
  { pergunta: 'De onde vem o dinheiro?', indicadores: ['composicaoReceitas', 'participacaoImpostosProprios', 'participacaoTransferencias', 'razaoImpostosTransferencias', 'razaoTransferenciasImpostos', 'participacaoFundeb'] },
  { pergunta: 'Quanto o município tem para a educação?', indicadores: ['rpeb', 'despesaTotalEducacao'] },
  { pergunta: 'Como o Fundeb pesa nas contas?', indicadores: ['participacaoFundebMde', 'resultadoLiquidoFundeb', 'participacaoComplementacaoUniao'] },
  { pergunta: 'A prefeitura cumpre o que a lei exige?', indicadores: ['aplicacaoMde', 'aplicacaoFundebProfissionais', 'aplicacaoVaatInfantil', 'aplicacaoVaatCapital'] },
  { pergunta: 'Em que a educação gasta?', indicadores: ['despesaPessoalAtivo', 'despesaPessoalInativo', 'despesaCapital', 'transferenciasPrivadas'] },
];

export const INDICADOR_PADRAO = 'aplicacaoMde';
export const ehIndicadorValido = (chave) => Boolean(chave && INDICADORES[chave]);
