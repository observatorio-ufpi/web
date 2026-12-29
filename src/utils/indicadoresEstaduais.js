import { indicadorEstadual } from './opcoesIndicadores';

// Configuração dos indicadores estaduais do layout em desenvolvimento
// (/desenvolvimento/indicadores-estaduais). Os nomes são os oficiais, de
// utils/opcoesIndicadores. Os dados vêm dos CSVs estaduais (src/files/estado_tabela_N.csv).
//
// Campos de cada indicador:
//   oQueE               — explicação simples
//   tabelas             — números dos CSVs que o indicador usa
//   tipo                — 'serie'      um valor por ano (valor: linha -> número)
//                         'linhas'     algumas séries em R$ no mesmo gráfico (linhas: [...])
//                         'composicao' partes que somam o total (partes: [...])
//   unidade             — 'pct' ou 'reais' (série); linhas e composição são sempre em R$
//   minimo(ano)         — mínimo legal daquele ano (desenha a linha e conta os anos que cumpriu)

// "1.234.567,89" -> 1234567.89; "-", "" ou ausente -> null
export const numeroCsv = (s) => {
  if (s == null) return null;
  const t = String(s).replace(/"/g, '').trim();
  if (!t || t === '-') return null;
  const v = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};

// atalho: valor de uma coluna da 1ª tabela do indicador
const col = (nome) => (t) => numeroCsv(t[0]?.[nome]);
const soma = (...fns) => (t) => {
  const vs = fns.map((f) => f(t));
  return vs.some((v) => typeof v === 'number') ? vs.reduce((s, v) => s + (v ?? 0), 0) : null;
};

const COL_DESONERACAO = 'Compensação financeiras proveniente e impostos e transferências constitucionais (ICMS desoneração Lei 87/96, outros)';

export const INDICADORES_ESTADO = {
  receitasImpostosProprios: {
    oQueE: 'Quanto o Estado arrecadou com cada um dos seus impostos: ICMS, IPVA, ITCD e o IRRF retido dos servidores estaduais.',
    tabelas: [1], tipo: 'composicao',
    partes: [
      { rotulo: 'ICMS', valor: col('ICMS') },
      { rotulo: 'IPVA', valor: col('IPVA') },
      { rotulo: 'IRRF/Estaduais', valor: col('IRRF/Estaduais') },
      { rotulo: 'ITCD', valor: col('ITCD') },
      { rotulo: 'Dívida ativa, multas e juros', valor: col('Dívida Ativa, multas, juros mora, outros encargos do ITCD, IPVA, IRRF') },
    ],
  },
  transferenciasConstitucionais: {
    oQueE: 'Quanto o Estado recebeu da União em transferências constitucionais: o FPE é quase tudo; o resto vem do IPI-Exportação, do IOF-Ouro e da compensação pela desoneração do ICMS.',
    tabelas: [3], tipo: 'composicao',
    partes: [
      { rotulo: 'Cota-parte FPE', valor: col('Cota-parte FPE') },
      { rotulo: 'Cota-parte IPI-Exp', valor: col('Cota-parte IPI-Exp') },
      { rotulo: 'ICMS Desoneração', valor: col(COL_DESONERACAO) },
      { rotulo: 'Cota-parte IOF-Ouro', valor: col('Cota-parte IOF-Ouro') },
    ],
  },

  rpeb: {
    oQueE: 'Total mínimo de recursos que o Estado deve ter para a educação básica: os 25% dos impostos, já descontado o que vai para o Fundeb, mais o que recebe do Fundeb, a complementação da União, o salário-educação e os programas do FNDE.',
    tabelas: [12], tipo: 'composicao',
    partes: [
      {
        rotulo: 'Impostos, já sem o Fundeb',
        valor: (t) => {
          const i = numeroCsv(t[0]?.['+ Receita Líquida de impostos e transferência constitucionais e legais MDE (I)']);
          const ii = numeroCsv(t[0]?.['- receitas destinadas ao Fundeb (fundo estadual) (II)']);
          return typeof i === 'number' ? i - (ii ?? 0) : null;
        },
      },
      { rotulo: 'Receitas Recebidas do Fundeb', valor: col('+ receitas recebidas do Fundeb (fundo estadual) (III)') },
      { rotulo: 'Complementação da União ao Fundeb', valor: col('+ Complementação da União ao Fundeb (IV)') },
      { rotulo: 'Quota do Salário-Educação', valor: col('+ Quota do salário-educação (V)') },
      { rotulo: 'Transferências do FNDE', valor: col('+ Transferência de Programas do FNDE (PDDE, PNAE, PNATE, PNLD) (VI)') },
      { rotulo: 'Royalties do Petróleo e Gás', valor: col('+Royalties do Petróleo e gás (VII)') },
    ],
  },
  receitasAdicionais: {
    oQueE: 'Recursos para a educação além dos impostos e do Fundeb: salário-educação, programas do FNDE (merenda, transporte, dinheiro direto na escola), convênios, operações de crédito e precatórios do Fundef/Fundeb.',
    tabelas: [6], tipo: 'composicao',
    partes: [
      { rotulo: 'Salário-Educação', valor: col('Salário-Educação') },
      { rotulo: 'PNAE', valor: col('PNAE') },
      { rotulo: 'PDDE, PNATE e outras do FNDE', valor: soma(col('PDDE'), col('PNATE'), col('Outras transferências do FNDE'), col('Aplicação financeiras de recursos do FNDE')) },
      { rotulo: 'Convênios', valor: col('Convênios (incluindo aplicação)') },
      { rotulo: 'Operação de Créditos', valor: col('Operação de créditos') },
      { rotulo: 'Precatórios do Fundef/Fundeb', valor: col('Receita de precatórios - Fundef e Fundeb') },
      { rotulo: 'Demais receitas', valor: soma(col('Receita de aplicação financeira de outros recursos de impostos vinculados ao ensino'), col('Royalties'), col('Outras receitas')) },
    ],
  },

  fundeb: {
    oQueE: 'O Estado põe parte dos seus impostos no Fundeb e recebe de volta conforme as matrículas da rede estadual. Como os municípios têm a maior parte das matrículas, o Estado recebe menos do que contribui: o resultado líquido é negativo.',
    tabelas: [7], tipo: 'linhas',
    linhas: [
      { chave: 'contribuiu', rotulo: 'Receita Destinada ao Fundeb', valor: col('Receita destinada/contribuição ao Fundef/Fundeb') },
      { chave: 'recebeu', rotulo: 'Receita Recebida do Fundeb', valor: col('Receita recebida na redistribuição interna do Fundeb') },
      { chave: 'complementacao', rotulo: 'Complementação da União', valor: col('Complementação da União') },
    ],
    extras: [
      { chave: 'resultado', rotulo: 'Resultado líquido', valor: col('Resultado Líquido (ganhos ou perdas)'), sinal: true },
      { chave: 'total', rotulo: 'Total do Fundeb', valor: col('Total do Fundeb no Estado (com aplicação)') },
    ],
    quemVaria: 'a contribuição ao Fundeb',
    frase: (v, f, ano) => `Em ${ano}, o Estado contribuiu com ${f(v.contribuiu)} para o Fundeb e recebeu de volta ${f(v.recebeu)}; o resultado líquido foi ${f(v.resultado)}. A complementação da União somou ${f(v.complementacao)}.`,
  },

  mdePercentual: {
    oQueE: 'Parte da receita de impostos e transferências que o Estado aplicou na educação. A Constituição exige pelo menos 25%.',
    tabelas: [9], tipo: 'serie', unidade: 'pct',
    valor: col('% aplicado em MDE'), minimo: () => 25, notaPandemia: true,
  },
  mdeValores: {
    oQueE: 'O valor mínimo que o Estado deveria aplicar em MDE (25% da receita de impostos e transferências) e o que de fato aplicou.',
    tabelas: [9], tipo: 'linhas',
    linhas: [
      { chave: 'aplicado', rotulo: 'Valor Aplicado em MDE', valor: col('Valor aplicado em MDE'), destaque: true },
      { chave: 'exigido', rotulo: 'Valor Exigido em MDE', valor: col('Valor exigido em MDE'), minimo: true },
    ],
    extras: [
      { chave: 'folga', rotulo: 'Aplicado além do mínimo', valor: (t) => { const a = col('Valor aplicado em MDE')(t); const e = col('Valor exigido em MDE')(t); return typeof a === 'number' && typeof e === 'number' ? a - e : null; }, sinal: true },
    ],
    quemVaria: 'o valor aplicado em MDE',
    frase: (v, f, ano) => `Em ${ano}, o Estado aplicou ${f(v.aplicado)} em MDE, ${v.folga >= 0 ? `${f(v.folga)} acima` : `${f(-v.folga)} abaixo`} do mínimo exigido (${f(v.exigido)}).`,
  },

  profissionais: {
    oQueE: 'Quanto o Estado pagou em salários e encargos dos profissionais da educação básica: é a despesa usada para conferir o mínimo do Fundeb.',
    tabelas: [10], tipo: 'serie', unidade: 'reais',
    valor: col('Despesas com profissionais da Educação básica'),
  },
};

// o título de cada um é o nome oficial (utils/opcoesIndicadores)
Object.keys(INDICADORES_ESTADO).forEach((k) => { INDICADORES_ESTADO[k].titulo = indicadorEstadual(k)?.nome || k; });

export const INDICADOR_ESTADO_PADRAO = 'receitasImpostosProprios';
export const ehIndicadorEstadoValido = (chave) => Boolean(chave && INDICADORES_ESTADO[chave]);
