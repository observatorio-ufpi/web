import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer, ComposedChart, BarChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, LabelList,
} from 'recharts';
import { loadStateCSVData } from '../../../../../../services/stateDataService';
import { fetchIPCAData, calculateMonetaryCorrection, getMaxIPCADate } from '../../../../../../utils/bacenApi';
import { TEXTO_AJUDA_CORRECAO, notaCorrecaoMonetaria, sufixoArquivoCorrecao } from '../../../../../common/MonetaryCorrectionHelp';
import { INDICADORES_ESTADO } from '../../../../../../utils/indicadoresEstaduais';
import { cores } from '../../../../../../theme/tokens';
import TextoGlossario from '../../../../../common/TextoGlossario';
import { Loading } from '../../../../../ui';
import {
  intervaloAnos, num, reaisCompacto, formatos, variacaoSerie, fraseVariacao, passoRedondo,
  Cartoes, Legenda, caixaTooltip, PontoMunicipio, rotuloFim, BotaoTexto, TabelaRecolhida, Cabecalho, Exportar,
} from '../../painel/pecasPainel';
import { SEM_DADO } from '../../../../../../utils/semDado';

// Painel dos indicadores do Estado (página /indicadores-estaduais), no mesmo
// formato do painel municipal: frase de resumo, cartões, gráfico, tabela, Excel e PNG.
//   - série: um valor por ano, com o mínimo legal quando houver;
//   - linhas: algumas séries em R$ (ex.: exigido x aplicado em MDE);
//   - composição: partes que somam o total, peso de cada uma no último ano e pilha ano a ano.
// Valores em R$ podem ser corrigidos pelo IPCA (Banco Central), como nas tabelas.
// Configuração de cada indicador: utils/indicadoresEstaduais.js.

const FONTE_ESTADO = 'Fonte: RREO do Estado do Piauí, Anexo 8 (6º bimestre), SIOPE/FNDE. Elaboração: OPEPI/UFPI.';
// paleta validada (validate_palette.js), atribuída pela posição da parte na configuração
const CORES_PARTES = ['#8E4A2E', '#E8A020', '#0A82A8', '#4A8F2C', '#E0708A', '#7F4FB0', '#B5AAA1'];
const CORES_LINHAS = ['#E8A020', '#0A82A8', '#4A8F2C'];

// ---------------- dados ----------------

const cache = new Map();
const tabelaPorAno = (n) => {
  if (!cache.has(n)) {
    cache.set(n, loadStateCSVData(n)
      .then((linhas) => Object.fromEntries((Array.isArray(linhas) ? linhas : []).map((l) => [Number(l.Ano), l]).filter(([a]) => a)))
      .catch((e) => { cache.delete(n); throw e; }));
  }
  return cache.get(n);
};

// Fatores do IPCA: valor de 31/12 de cada ano levado à última data com IPCA publicado
const useIpca = (ativo, anos) => {
  const [estado, setEstado] = useState({ carregando: false, fatores: null, alvo: null, erro: null });
  const chave = anos.join(',');
  useEffect(() => {
    if (!ativo || !anos.length) { setEstado({ carregando: false, fatores: null, alvo: null, erro: null }); return undefined; }
    let vivo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    (async () => {
      const alvo = await getMaxIPCADate();
      const alvoTxt = alvo.toLocaleDateString('pt-BR');
      const ipca = await fetchIPCAData(`31/12/${Math.min(...anos)}`, alvoTxt);
      const fatores = Object.fromEntries(anos.map((a) => [a, calculateMonetaryCorrection(1, `31/12/${a}`, alvoTxt, ipca)]));
      return { fatores, alvo };
    })()
      .then(({ fatores, alvo }) => vivo && setEstado({ carregando: false, fatores, alvo, erro: null }))
      .catch((erro) => vivo && setEstado({ carregando: false, fatores: null, alvo: null, erro }));
    return () => { vivo = false; };
  }, [ativo, chave]); // eslint-disable-line react-hooks/exhaustive-deps
  return estado;
};

// ---------------- formato ----------------

const reais = (v) => (typeof v === 'number' ? (v < 0 ? `−${reaisCompacto(-v)}` : reaisCompacto(v)) : SEM_DADO);
const reaisExato = (v) => (typeof v === 'number' ? `${v < 0 ? '−' : ''}R$ ${num(Math.abs(v), 2)}` : SEM_DADO);
const formatoEstado = (unidade, corrigido) => {
  const f = formatos(unidade);
  if (unidade !== 'reais') return f;
  return {
    ...f,
    valor: reais,
    exato: reaisExato,
    variacao: (de, ate) => (de > 0 ? `${ate >= de ? 'cresceu' : 'caiu'} ${num(Math.abs((ate / de - 1) * 100), 0)}% ${corrigido ? '(já descontada a inflação)' : '(valores nominais, sem correção pela inflação)'}` : null),
  };
};

// ---------------- peças ----------------

const ChaveIpca = ({ ativo, onMudar, estado }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" data-nao-exportar="sim">
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-ink font-semibold" title={TEXTO_AJUDA_CORRECAO}>
      <input type="checkbox" className="w-4 h-4 accent-[#8E4A2E]" checked={ativo} onChange={(e) => onMudar(e.target.checked)} />
      Corrigir pela inflação (IPCA)
    </label>
    {ativo && estado.carregando && <span className="text-xs text-muted">buscando o IPCA no Banco Central…</span>}
    {ativo && estado.erro && <span className="text-xs" style={{ color: cores.naoAtende }}>Não foi possível buscar o IPCA agora; os valores estão sem correção.</span>}
  </div>
);

const Notas = ({ itens }) => (itens.length ? (
  <div className="flex flex-col gap-1 text-xs text-muted">
    {itens.map((n) => <p key={n.texto || n} style={n.cor ? { color: n.cor } : undefined}><TextoGlossario>{n.texto || n}</TextoGlossario></p>)}
  </div>
) : null);

const eixoY = (valores) => {
  const maxV = Math.max(...valores, 0);
  const minV = Math.min(...valores, 0);
  const passo = passoRedondo((maxV - minV) * 1.08 || 1);
  const topo = Math.ceil((maxV * 1.06) / passo) * passo || passo;
  const base = minV < 0 ? Math.floor((minV * 1.06) / passo) * passo : 0;
  return { dominio: [base, topo], ticks: Array.from({ length: Math.round((topo - base) / passo) + 1 }, (_, i) => base + i * passo) };
};

// ---------------- painel ----------------

const PainelEstadual = ({ recorte, indicador, ano0, ano1, ipca = false, onIpca }) => {
  const cfg = INDICADORES_ESTADO[indicador];
  const [estado, setEstado] = useState({ carregando: true, erro: null, linhas: null });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!cfg) return undefined;
    let vivo = true;
    setEstado({ carregando: true, erro: null, linhas: null });
    Promise.all(cfg.tabelas.map(tabelaPorAno))
      .then((tabelas) => {
        // um item por ano do período em que todas as tabelas do indicador têm linha
        const linhas = intervaloAnos(ano0, ano1)
          .map((ano) => ({ ano, t: tabelas.map((tb) => tb[ano]) }))
          .filter(({ t }) => t.every(Boolean));
        if (vivo) setEstado({ carregando: false, erro: null, linhas });
      })
      .catch((erro) => vivo && setEstado({ carregando: false, erro, linhas: null }));
    return () => { vivo = false; };
  }, [indicador, ano0, ano1, tentativa]); // eslint-disable-line react-hooks/exhaustive-deps

  const emReais = cfg && (cfg.tipo !== 'serie' || cfg.unidade === 'reais');
  const anos = useMemo(() => (estado.linhas || []).map((l) => l.ano), [estado.linhas]);
  const correcao = useIpca(Boolean(emReais && ipca), anos);

  if (!cfg) return null;
  if (estado.carregando || correcao.carregando) return <Loading />;
  if (estado.erro || !estado.linhas) {
    return (
      <div className="bg-white border border-line rounded-xl p-5 text-sm text-muted flex flex-col gap-2 items-start">
        <p>Não foi possível carregar este indicador agora.</p>
        <BotaoTexto onClick={() => { cache.clear(); setTentativa((n) => n + 1); }}>Tentar de novo</BotaoTexto>
      </div>
    );
  }
  if (!estado.linhas.length) return <p className="text-sm text-muted">Sem dados deste indicador para o período escolhido.</p>;

  const corrigido = Boolean(emReais && ipca && correcao.fatores);
  const fator = (ano) => (corrigido ? correcao.fatores[ano] ?? 1 : 1);
  const props = {
    recorte, cfg, indicador, linhas: estado.linhas, fator, corrigido, alvo: correcao.alvo,
    chave: emReais && onIpca ? <ChaveIpca ativo={ipca} onMudar={onIpca} estado={correcao} /> : null,
  };
  if (cfg.tipo === 'composicao') return <PainelComposicaoEstado {...props} />;
  if (cfg.tipo === 'linhas') return <PainelLinhasEstado {...props} />;
  return <PainelSerieEstado {...props} />;
};

const notaIpca = (corrigido, alvo, emReais) => {
  if (corrigido) return { texto: notaCorrecaoMonetaria(alvo).replace('no RREO', 'no RREO do Estado'), cor: cores.atencao };
  return emReais ? 'Valores nominais, sem correção pela inflação.' : null;
};
const nomeArquivo = (indicador, corrigido, alvo) => `opepi-estado-${indicador}${corrigido ? `-${sufixoArquivoCorrecao(alvo)}` : ''}`;

// ---------- série (um valor por ano) ----------

const PainelSerieEstado = ({ recorte, cfg, indicador, linhas, fator, corrigido, alvo, chave }) => {
  const ref = useRef(null);
  const fmt = formatoEstado(cfg.unidade, corrigido);
  const emReais = cfg.unidade === 'reais';
  const pontos = linhas.map(({ ano, t }) => {
    const v = cfg.valor(t);
    return { ano: String(ano), valor: typeof v === 'number' ? v * fator(ano) : null, minimo: cfg.minimo ? cfg.minimo(ano) : null };
  }).filter((p) => typeof p.valor === 'number');
  if (!pontos.length) return <p className="text-sm text-muted">Sem dados deste indicador para o período escolhido.</p>;

  const ult = pontos[pontos.length - 1];
  const maior = pontos.reduce((m, p) => (p.valor > m.valor ? p : m), pontos[0]);
  const menor = pontos.reduce((m, p) => (p.valor < m.valor ? p : m), pontos[0]);
  const temMinimo = pontos.some((p) => typeof p.minimo === 'number');
  const comMinimo = pontos.filter((p) => typeof p.minimo === 'number');
  const abaixo = comMinimo.filter((p) => p.valor < p.minimo).map((p) => p.ano);
  const textoMinimo = (() => {
    const vals = [...new Set(comMinimo.map((p) => p.minimo))];
    if (vals.length <= 1) return vals.length ? `${vals[0]}%` : '';
    const muda = comMinimo.find((p, i) => i && p.minimo !== comMinimo[i - 1].minimo);
    return `${vals[0]}% até ${Number(muda.ano) - 1}, ${vals[vals.length - 1]}% desde ${muda.ano}`;
  })();

  let frase = `Em ${ult.ano}, o valor foi ${fmt.valor(ult.valor)}.`;
  frase += fraseVariacao(variacaoSerie(pontos, 'valor'), 'o valor', fmt);
  if (temMinimo) {
    frase += abaixo.length
      ? ` O Estado ficou abaixo do mínimo legal em ${abaixo.length} de ${comMinimo.length} anos (${abaixo.join(', ')}).`
      : ` O Estado cumpriu o mínimo legal em todos os ${comMinimo.length} anos.`;
  }
  const cartoes = [
    { rotulo: `Piauí em ${ult.ano}`, valor: fmt.valor(ult.valor), cor: cores.marca },
    ...(pontos.length > 1 ? [{ rotulo: `Maior valor do período`, valor: fmt.valor(maior.valor), detalhe: `em ${maior.ano}` }, { rotulo: 'Menor valor do período', valor: fmt.valor(menor.valor), detalhe: `em ${menor.ano}` }] : []),
    ...(temMinimo ? [{
      rotulo: `Cumpriu o mínimo (${textoMinimo})`,
      valor: `${comMinimo.length - abaixo.length} de ${comMinimo.length} anos`,
      cor: !abaixo.length ? cores.atende : abaixo.length === comMinimo.length ? cores.naoAtende : cores.atencao,
      cumpriu: !abaixo.length,
      detalhe: abaixo.length ? `✗ abaixo em ${abaixo.join(', ')}` : '✓ em todos os anos',
    }] : []),
  ];
  const notas = [
    cfg.notaPandemia && pontos.some((p) => p.ano === '2020' || p.ano === '2021')
      ? 'Em 2020 e 2021, a Emenda Constitucional 119/2022 afastou a responsabilização dos entes que, por causa da pandemia, não aplicaram o mínimo em MDE; a diferença deveria ser compensada até 2023.' : null,
    notaIpca(corrigido, alvo, emReais),
  ].filter(Boolean);

  const { dominio, ticks } = eixoY(pontos.flatMap((p) => [p.valor, p.minimo]).filter((v) => typeof v === 'number'));
  const legenda = [
    { tipo: 'linha', cor: cores.marca, rotulo: 'Piauí (Estado)' },
    ...(temMinimo ? [{ tipo: 'tracejada', cor: cores.naoAtende, rotulo: `Mínimo legal (${textoMinimo})` }] : []),
  ];
  const TooltipSerie = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    return (
      <div style={caixaTooltip}>
        <div style={{ fontWeight: 700, color: cores.tinta, marginBottom: 4 }}>{label}</div>
        <div><span style={{ color: cores.marca }}>●</span> Piauí: <b>{fmt.exato(p.valor)}</b></div>
        {typeof p.minimo === 'number' && (
          <div style={{ color: p.valor >= p.minimo ? cores.atende : cores.naoAtende }}>{p.valor >= p.minimo ? `✓ cumpriu o mínimo de ${p.minimo}%` : `✗ abaixo do mínimo de ${p.minimo}%`}</div>
        )}
      </div>
    );
  };

  const cabTabela = ['Ano', 'Valor', ...(temMinimo ? ['Mínimo legal', 'Cumpriu?'] : [])];
  const linhasTabela = pontos.map((p) => [
    p.ano, { t: fmt.exato(p.valor), v: p.valor },
    ...(temMinimo ? [typeof p.minimo === 'number' ? `${p.minimo}%` : SEM_DADO, typeof p.minimo === 'number' ? (p.valor >= p.minimo ? '✓ cumpriu' : '✗ abaixo') : SEM_DADO] : []),
  ]);
  const planilhas = [{
    nome: 'Série',
    cabecalho: ['Ano', `${cfg.titulo}${emReais ? (corrigido ? ' (R$, corrigido pelo IPCA)' : ' (R$)') : ' (%)'}`, ...(temMinimo ? ['Mínimo legal (%)'] : [])],
    linhas: pontos.map((p) => [Number(p.ano), p.valor, ...(temMinimo ? [p.minimo] : [])]),
  }];

  return (
    <section ref={ref} className="bg-white border border-line rounded-xl p-4 sm:p-5 flex flex-col gap-4" aria-label={cfg.titulo}>
      <Cabecalho cfg={cfg} frase={frase} recorte={recorte} />
      <Cartoes itens={cartoes} />
      {chave}
      <Legenda itens={legenda} />
      <div role="img" aria-label={frase} style={{ width: '100%', height: 320 }}>
        <ResponsiveContainer>
          <ComposedChart data={pontos} margin={{ top: 12, right: 64, bottom: 4, left: 4 }}>
            <CartesianGrid stroke={cores.linha} vertical={false} />
            <XAxis dataKey="ano" tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={{ stroke: cores.linhaForte }} interval="preserveStartEnd" />
            <YAxis domain={dominio} ticks={ticks} tickFormatter={fmt.eixo} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} width={emReais ? 58 : 48} />
            <Tooltip content={<TooltipSerie />} cursor={{ stroke: cores.linhaForte }} />
            {temMinimo && <Line dataKey="minimo" type="stepAfter" stroke={cores.naoAtende} strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />}
            <Line dataKey="valor" stroke={cores.marca} strokeWidth={2.5} dot={<PontoMunicipio />} activeDot={{ r: 6 }} isAnimationActive={false} label={rotuloFim(pontos.length - 1, cores.marca, true, fmt)} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <Notas itens={notas} />
      <div data-nao-exportar="sim" className="flex flex-col gap-3">
        <TabelaRecolhida cabecalho={cabTabela} linhas={linhasTabela} />
        <Exportar nomeArquivo={nomeArquivo(indicador, corrigido, alvo)} planilhas={planilhas} alvo={ref} fonte={FONTE_ESTADO} />
      </div>
    </section>
  );
};

// ---------- linhas (algumas séries em R$) ----------

const PainelLinhasEstado = ({ recorte, cfg, indicador, linhas, fator, corrigido, alvo, chave }) => {
  const ref = useRef(null);
  const fmt = formatoEstado('reais', corrigido);
  const extras = cfg.extras || [];
  let iCor = 0;
  const estilos = cfg.linhas.map((l) => (l.minimo
    ? { cor: cores.naoAtende, tracejada: true }
    : l.destaque ? { cor: cores.marca } : { cor: CORES_LINHAS[iCor++] }));

  const pontos = linhas.map(({ ano, t }) => {
    const p = { ano: String(ano) };
    [...cfg.linhas, ...extras].forEach((l) => {
      const v = l.valor(t);
      p[l.chave] = typeof v === 'number' ? v * fator(ano) : null;
    });
    return p;
  }).filter((p) => cfg.linhas.some((l) => typeof p[l.chave] === 'number'));
  if (!pontos.length) return <p className="text-sm text-muted">Sem dados deste indicador para o período escolhido.</p>;

  const ult = pontos[pontos.length - 1];
  const principal = cfg.linhas.find((l) => l.destaque) || cfg.linhas[0];
  const variacao = variacaoSerie(pontos, principal.chave);
  const frase = cfg.frase
    ? `${cfg.frase(ult, fmt.valor, ult.ano)}${variacao ? ` Entre ${variacao.de} e ${variacao.ate}, ${cfg.quemVaria || 'o valor principal'} ${fmt.variacao(variacao.vDe, variacao.vAte)}.` : ''}`
    : `Em ${ult.ano}: ${cfg.linhas.map((l) => `${l.rotulo.toLowerCase()}, ${fmt.valor(ult[l.chave])}`).join('; ')}.`;
  const cartoes = [...cfg.linhas, ...extras].slice(0, 4).map((l, i) => ({
    rotulo: `${l.rotulo} em ${ult.ano}`,
    valor: fmt.valor(ult[l.chave]),
    cor: l.sinal ? (ult[l.chave] >= 0 ? cores.atende : cores.naoAtende) : i < cfg.linhas.length ? (estilos[i].tracejada ? cores.tinta : estilos[i].cor === cores.marca ? cores.marca : undefined) : undefined,
  }));
  const notas = [notaIpca(corrigido, alvo, true)].filter(Boolean);

  const { dominio, ticks } = eixoY(pontos.flatMap((p) => cfg.linhas.map((l) => p[l.chave])).filter((v) => typeof v === 'number'));
  const legenda = cfg.linhas.map((l, i) => ({ tipo: estilos[i].tracejada ? 'tracejada' : 'linha', cor: estilos[i].cor, rotulo: l.rotulo }));
  const TooltipLinhas = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    return (
      <div style={caixaTooltip}>
        <div style={{ fontWeight: 700, color: cores.tinta, marginBottom: 4 }}>{label}</div>
        {cfg.linhas.map((l, i) => <div key={l.chave}><span style={{ color: estilos[i].cor }}>●</span> {l.rotulo}: <b>{fmt.exato(p[l.chave])}</b></div>)}
        {extras.map((l) => <div key={l.chave} style={{ color: cores.textoSuave }}>{l.rotulo}: <b>{fmt.exato(p[l.chave])}</b></div>)}
      </div>
    );
  };

  const todas = [...cfg.linhas, ...extras];
  const cabTabela = ['Ano', ...todas.map((l) => l.rotulo)];
  const linhasTabela = pontos.map((p) => [p.ano, ...todas.map((l) => ({ t: fmt.exato(p[l.chave]), v: p[l.chave] }))]);
  const planilhas = [{
    nome: 'Série',
    cabecalho: ['Ano', ...todas.map((l) => `${l.rotulo} (R$${corrigido ? ', corrigido pelo IPCA' : ''})`)],
    linhas: pontos.map((p) => [Number(p.ano), ...todas.map((l) => p[l.chave])]),
  }];

  return (
    <section ref={ref} className="bg-white border border-line rounded-xl p-4 sm:p-5 flex flex-col gap-4" aria-label={cfg.titulo}>
      <Cabecalho cfg={cfg} frase={frase} recorte={recorte} />
      <Cartoes itens={cartoes} />
      {chave}
      <Legenda itens={legenda} />
      <div role="img" aria-label={frase} style={{ width: '100%', height: 320 }}>
        <ResponsiveContainer>
          <ComposedChart data={pontos} margin={{ top: 12, right: 64, bottom: 4, left: 4 }}>
            <CartesianGrid stroke={cores.linha} vertical={false} />
            <XAxis dataKey="ano" tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={{ stroke: cores.linhaForte }} interval="preserveStartEnd" />
            <YAxis domain={dominio} ticks={ticks} tickFormatter={fmt.eixo} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} width={58} />
            <Tooltip content={<TooltipLinhas />} cursor={{ stroke: cores.linhaForte }} />
            {cfg.linhas.map((l, i) => (
              <Line key={l.chave} dataKey={l.chave} name={l.rotulo} stroke={estilos[i].cor} strokeWidth={estilos[i].tracejada ? 1.5 : 2.5}
                strokeDasharray={estilos[i].tracejada ? '4 4' : undefined}
                dot={estilos[i].tracejada ? false : { r: 3, fill: estilos[i].cor, strokeWidth: 0 }} connectNulls isAnimationActive={false} />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <Notas itens={notas} />
      <div data-nao-exportar="sim" className="flex flex-col gap-3">
        <TabelaRecolhida cabecalho={cabTabela} linhas={linhasTabela} />
        <Exportar nomeArquivo={nomeArquivo(indicador, corrigido, alvo)} planilhas={planilhas} alvo={ref} fonte={FONTE_ESTADO} />
      </div>
    </section>
  );
};

// ---------- composição (partes que somam o total) ----------

const PainelComposicaoEstado = ({ recorte, cfg, indicador, linhas, fator, corrigido, alvo, chave }) => {
  const ref = useRef(null);
  const fmt = formatoEstado('reais', corrigido);
  // a cor segue a parte (posição na configuração), não a ordem de tamanho
  const partes = cfg.partes.map((p, i) => ({ ...p, chave: `p${i}`, cor: CORES_PARTES[i] }));

  const pilha = linhas.map(({ ano, t }) => {
    const l = { ano: String(ano), total: 0 };
    partes.forEach((p) => {
      const v = p.valor(t);
      l[p.chave] = typeof v === 'number' ? v * fator(ano) : null;
      l.total += l[p.chave] ?? 0;
    });
    return l;
  }).filter((l) => l.total > 0);
  // partes sem nenhum valor no período saem do gráfico e da tabela
  const visiveis = partes.filter((p) => pilha.some((l) => l[p.chave]));
  if (!pilha.length) return <p className="text-sm text-muted">Sem dados deste indicador para o período escolhido.</p>;

  const ult = pilha[pilha.length - 1];
  const barras = visiveis.map((p) => ({ rotulo: p.rotulo, cor: p.cor, pct: ((ult[p.chave] ?? 0) / ult.total) * 100, valor: ult[p.chave] ?? 0 }))
    .sort((a, b) => b.pct - a.pct);
  const [maior, segundo] = barras;
  let frase = `Em ${ult.ano}, o total foi ${fmt.valor(ult.total)}. A maior parte veio de ${maior.rotulo} (${num(maior.pct, 1)}%)`;
  frase += segundo && segundo.pct >= 0.05 ? `, seguida de ${segundo.rotulo} (${num(segundo.pct, 1)}%).` : '.';
  frase += fraseVariacao(variacaoSerie(pilha, 'total'), 'o total', fmt);

  const primeiro = pilha[0];
  const cartoes = [
    { rotulo: `Total em ${ult.ano}`, valor: fmt.valor(ult.total), cor: cores.marca },
    { rotulo: `Maior parte em ${ult.ano}`, valor: maior.rotulo, detalhe: `${num(maior.pct, 1)}% do total` },
    ...(segundo ? [{ rotulo: `Segunda maior em ${ult.ano}`, valor: segundo.rotulo, detalhe: `${num(segundo.pct, 1)}% do total` }] : []),
    ...(pilha.length > 1 && primeiro.total > 0 ? [{
      rotulo: `Variação do total, ${primeiro.ano}–${ult.ano}`,
      valor: `${ult.total >= primeiro.total ? '+' : '−'}${num(Math.abs((ult.total / primeiro.total - 1) * 100), 0)}%`,
      detalhe: corrigido ? 'já descontada a inflação' : 'valores nominais',
    }] : []),
  ];
  const notas = [notaIpca(corrigido, alvo, true)].filter(Boolean);
  const passoBarras = maior.pct <= 20 ? 5 : maior.pct <= 50 ? 10 : 25;
  const topoBarras = Math.min(100, Math.ceil(maior.pct / passoBarras) * passoBarras);
  const ticksBarras = Array.from({ length: topoBarras / passoBarras + 1 }, (_, i) => i * passoBarras);
  const { dominio, ticks } = eixoY(pilha.map((l) => l.total));

  const TooltipPilha = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const l = payload[0].payload;
    return (
      <div style={caixaTooltip}>
        <div style={{ fontWeight: 700, color: cores.tinta, marginBottom: 4 }}>{label} · total {fmt.valor(l.total)}</div>
        {[...visiveis].reverse().filter((p) => l[p.chave]).map((p) => (
          <div key={p.chave} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: p.cor, display: 'inline-block' }} />
            <span style={{ flex: 1 }}>{p.rotulo}</span>
            <b>{fmt.valor(l[p.chave])}</b>
            <span style={{ color: cores.textoSuave }}>({num((l[p.chave] / l.total) * 100, 1)}%)</span>
          </div>
        ))}
      </div>
    );
  };
  const TooltipBarra = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const b = payload[0].payload;
    return <div style={caixaTooltip}><b>{b.rotulo}</b>: {num(b.pct, 2)}% · {fmt.exato(b.valor)}</div>;
  };

  const cabTabela = ['Ano', ...visiveis.map((p) => p.rotulo), 'Total'];
  const linhasTabela = pilha.map((l) => [l.ano, ...visiveis.map((p) => ({ t: fmt.exato(l[p.chave]), v: l[p.chave] })), { t: fmt.exato(l.total), v: l.total }]);
  const sufixo = corrigido ? ', corrigido pelo IPCA' : '';
  const planilhas = [
    { nome: 'Valores (R$)', cabecalho: ['Ano', ...visiveis.map((p) => `${p.rotulo} (R$${sufixo})`), `Total (R$${sufixo})`], linhas: pilha.map((l) => [Number(l.ano), ...visiveis.map((p) => l[p.chave]), l.total]) },
    { nome: 'Participação (%)', cabecalho: ['Ano', ...visiveis.map((p) => `${p.rotulo} (%)`)], linhas: pilha.map((l) => [Number(l.ano), ...visiveis.map((p) => ((l[p.chave] ?? 0) / l.total) * 100)]) },
  ];

  return (
    <section ref={ref} className="bg-white border border-line rounded-xl p-4 sm:p-5 flex flex-col gap-4" aria-label={cfg.titulo}>
      <Cabecalho cfg={cfg} frase={frase} recorte={recorte} />
      <Cartoes itens={cartoes} />
      <div className="flex flex-col gap-2">
        <h3 className="text-[15px] font-semibold text-ink">Em {ult.ano}, parte por parte</h3>
        <div role="img" aria-label={frase} style={{ width: '100%', height: Math.max(140, barras.length * 34 + 30) }}>
          <ResponsiveContainer>
            <BarChart data={barras} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }} barCategoryGap="22%">
              <CartesianGrid stroke={cores.linha} horizontal={false} />
              <XAxis type="number" domain={[0, topoBarras]} ticks={ticksBarras} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="rotulo" width={170} tick={{ fontSize: 12, fill: cores.texto }} tickLine={false} axisLine={false} />
              <Tooltip content={<TooltipBarra />} cursor={{ fill: 'rgba(142,74,46,0.06)' }} />
              <Bar dataKey="pct" fill={cores.marca} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="pct" position="right" formatter={(v) => `${num(v, v < 1 ? 2 : 1)}%`} style={{ fontSize: 12, fontWeight: 700, fill: cores.tinta }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-4 border-t border-line">
        <h3 className="text-[15px] font-semibold text-ink">Ano a ano{corrigido ? ' (corrigido pela inflação)' : ''}</h3>
        {chave}
        <Legenda itens={[...visiveis].reverse().map((p) => ({ tipo: 'quadrado', cor: p.cor, rotulo: p.rotulo }))} />
        <div style={{ width: '100%', height: 340 }}>
          <ResponsiveContainer>
            <BarChart data={pilha} margin={{ top: 8, right: 16, bottom: 4, left: 4 }} barCategoryGap="18%">
              <CartesianGrid stroke={cores.linha} vertical={false} />
              <XAxis dataKey="ano" tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={{ stroke: cores.linhaForte }} interval="preserveStartEnd" />
              <YAxis domain={dominio} ticks={ticks} tickFormatter={fmt.eixo} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} width={58} />
              <Tooltip content={<TooltipPilha />} cursor={{ fill: 'rgba(142,74,46,0.06)' }} />
              {visiveis.map((p) => <Bar key={p.chave} dataKey={p.chave} name={p.rotulo} stackId="c" fill={p.cor} stroke={cores.superficie} strokeWidth={1} isAnimationActive={false} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <Notas itens={notas} />
      <div data-nao-exportar="sim" className="flex flex-col gap-3">
        <TabelaRecolhida cabecalho={cabTabela} linhas={linhasTabela} />
        <Exportar nomeArquivo={nomeArquivo(indicador, corrigido, alvo)} planilhas={planilhas} alvo={ref} fonte={FONTE_ESTADO} />
      </div>
    </section>
  );
};

export default PainelEstadual;
