// Nomes oficiais dos indicadores e subindicadores (numeração do OPEPI), num lugar só:
// a lateral (components/helpers/TableFilters) e as páginas de indicadores usam daqui.

// Indicadores estaduais, no mesmo agrupamento dos municipais
export const opcoesIndicadorEstadual = [
  { value: 'financasPublicas', label: '1 - Indicadores de Finanças Públicas' },
  { value: 'capacidadeFinanciamento', label: '2 - Capacidade de Financiamento' },
  { value: 'recursosFundeb', label: '3 - Indicadores dos Recursos do Fundeb' },
  { value: 'controleAplicacao', label: '4 - Controle da Aplicação dos Recursos' },
];

export const opcoesSubindicadorEstadual = {
  financasPublicas: [
    { value: 'receitasImpostosProprios', label: '1.1 - Composição das receitas de impostos próprios' },
    { value: 'transferenciasConstitucionais', label: '1.2 - Composição das transferências constitucionais' },
  ],
  capacidadeFinanciamento: [
    { value: 'rpeb', label: '2.1 - Composição da Receita Potencial de Educação (RPEB)' },
    { value: 'receitasAdicionais', label: '2.2 - Receitas adicionais para o financiamento do ensino' },
  ],
  recursosFundeb: [
    { value: 'fundeb', label: '3.1 - Composição do Fundeb' },
  ],
  controleAplicacao: [
    { value: 'mdeValores', label: '4.1 - Valores exigidos e aplicados em MDE' },
    { value: 'mdePercentual', label: '4.2 - Percentual aplicado em MDE' },
    { value: 'profissionais', label: '4.3 - Despesas com profissionais da educação básica' },
  ],
};

// Opções de tipos de indicadores municipais (5 categorias principais)
export const opcoesIndicadorMunicipal = [
  { value: 'financasPublicas', label: '1 - Indicadores de Finanças Públicas', descricao: 'De onde vem o dinheiro do município: impostos próprios, transferências e Fundeb.' },
  { value: 'capacidadeFinanciamento', label: '2 - Capacidade de Financiamento', descricao: 'Quanto o município tem disponível para a educação básica, no total e por aluno.' },
  { value: 'recursosFundeb', label: '3 - Indicadores dos Recursos do Fundeb', descricao: 'Peso do Fundeb nas despesas de educação e se o município ganha ou perde na redistribuição.' },
  { value: 'controleAplicacao', label: '4 - Controle da Aplicação dos Recursos', descricao: 'Se o município cumpre os mínimos legais de aplicação (MDE, Fundeb, VAAT).' },
  { value: 'investimentoEducacao', label: '5 - Investimento em Educação', descricao: 'Quanto e como o município gasta com educação: total, por aluno, pessoal e investimentos.' },
];

// Subindicadores para cada indicador principal
export const opcoesSubindicadorMunicipal = {
  financasPublicas: [
    { value: 'composicaoReceitas', label: '1.1 - Composição das Receitas Impostos e Transferências [%]', descricao: 'Peso de cada imposto e transferência no total de receitas.' },
    { value: 'participacaoImpostosProprios', label: '1.2 - Participação da receita de impostos próprios [%]', descricao: 'Quanto da receita vem dos impostos arrecadados pelo próprio município.' },
    { value: 'participacaoTransferencias', label: '1.3 - Participação das transferências [%]', descricao: 'Quanto da receita vem de repasses do estado e da União.' },
    { value: 'razaoImpostosTransferencias', label: '1.4 - Razão entre impostos próprios e transferências', descricao: 'Quantos reais de impostos próprios para cada real de transferências.' },
    { value: 'razaoTransferenciasImpostos', label: '1.5 - Razão entre transferências e impostos próprios', descricao: 'Quantos reais de transferências para cada real de impostos próprios.' },
    { value: 'participacaoFundeb', label: '1.6 - Participação do FUNDEB [%]', descricao: 'Peso do Fundeb nas receitas do município.' },
    { value: 'receitasPorMatricula', label: '1.7 - Receitas por Matrícula na Educação Básica [R$]', descricao: 'Receitas divididas pelo número de matrículas da educação básica.' },
  ],
  capacidadeFinanciamento: [
    { value: 'rpeb', label: '2.1 - Receita Potencial Mínima Vinculada à Educação Básica (RPEb) [R$]', descricao: 'Total estimado de recursos mínimos disponíveis para a educação básica.' },
    { value: 'composicaoRpeb', label: '2.2 - Composição da RPEB [%]', descricao: 'Peso de cada fonte (impostos, Fundeb, salário-educação...) na RPEb.' },
    { value: 'rpebAlunoAno', label: '2.3 - RPEb-aluno (ano) [R$]', descricao: 'RPEb dividida pelo número de alunos, por ano.' },
    { value: 'rpebAlunoMes', label: '2.4 - RPEb-aluno (mês) [R$]', descricao: 'RPEb por aluno, por mês.' },
    { value: 'participacaoFundebRpeb', label: '2.5 - Participação do Fundeb na RPEb [%]', descricao: 'Quanto da RPEb vem do Fundeb.' },
  ],
  recursosFundeb: [
    { value: 'participacaoFundebMde', label: '3.1 - Participação do Fundeb na despesa em MDE [%]', descricao: 'Quanto da despesa em MDE é paga com recursos do Fundeb.' },
    { value: 'resultadoLiquidoFundeb', label: '3.2 - Resultado Líquido do Fundeb [%]', descricao: 'Se o município recebe do Fundeb mais (ou menos) do que contribui.' },
    { value: 'participacaoComplementacaoUniao', label: '3.3 - Participação da complementação da União no FUNDEB [%]', descricao: 'Peso da complementação da União no Fundeb do município.' },
  ],
  controleAplicacao: [
    { value: 'aplicacaoMde', label: '4.1 - Aplicação em MDE (>=25%) [%]', descricao: 'Parte da receita de impostos aplicada em MDE; o mínimo é 25%.' },
    { value: 'aplicacaoFundebProfissionais', label: '4.2 - Aplicação do Fundeb nos profissionais (>=70%) [%]', descricao: 'Parte do Fundeb gasta com profissionais da educação; o mínimo é 70%.' },
    { value: 'aplicacaoVaatInfantil', label: '4.3 - Aplicação do VAAT na Educação Infantil (>=50%) [%]', descricao: 'Parte do VAAT aplicada na educação infantil; o mínimo é 50%.' },
    { value: 'aplicacaoVaatCapital', label: '4.4 - Aplicação do VAAT em Despesa de Capital (>=15%) [%]', descricao: 'Parte do VAAT aplicada em despesas de capital (obras, equipamentos); o mínimo é 15%.' },
    { value: 'despesaEducacaoPib', label: '4.5 - Despesa total com educação em relação ao PIB [%]', descricao: 'Despesa total com educação comparada ao tamanho da economia do município (PIB).' },
  ],
  investimentoEducacao: [
    { value: 'despesaTotalEducacao', label: '5.1 - Despesa total com Educação [R$]', descricao: 'Quanto o município gastou com educação no total.' },
    { value: 'gastoAlunoAno', label: '5.2.1 - Gasto-Aluno (ano) [R$]', descricao: 'Gasto com educação dividido pelo número de alunos, por ano.' },
    { value: 'gastoAlunoMes', label: '5.2.2 - Gasto-Aluno (mês) [R$]', descricao: 'Gasto com educação por aluno, por mês.' },
    { value: 'despesaPessoalAtivo', label: '5.3 - Despesa com pessoal ativo [%]', descricao: 'Peso da folha do pessoal ativo nas despesas com educação.' },
    { value: 'despesaPessoalInativo', label: '5.4 - Despesa com pessoal inativo [%]', descricao: 'Peso de aposentados e pensionistas nas despesas com educação.' },
    { value: 'despesaCapital', label: '5.5 - Despesa de Capital [%]', descricao: 'Peso dos investimentos (obras, equipamentos) nas despesas com educação.' },
    { value: 'transferenciasPrivadas', label: '5.6 - Transferências às instituições privadas [%]', descricao: 'Parte das despesas repassada a instituições privadas conveniadas (comunitárias, filantrópicas).' },
  ],
};

// grupo ("4 - Controle da Aplicação dos Recursos") e nome ("4.1 - Aplicação em MDE...") de um subindicador
const localizar = (grupos, subs, chave) => {
  const grupo = Object.keys(subs).find((g) => subs[g].some((o) => o.value === chave));
  if (!grupo) return null;
  return { grupo, nomeGrupo: grupos.find((g) => g.value === grupo)?.label, nome: subs[grupo].find((o) => o.value === chave).label };
};
export const indicadorMunicipal = (chave) => localizar(opcoesIndicadorMunicipal, opcoesSubindicadorMunicipal, chave);
export const indicadorEstadual = (chave) => localizar(opcoesIndicadorEstadual, opcoesSubindicadorEstadual, chave);
