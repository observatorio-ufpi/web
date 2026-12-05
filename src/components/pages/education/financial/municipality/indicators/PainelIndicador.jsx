import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer, ComposedChart, BarChart, Bar, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, LabelList,
} from 'recharts';
import { fetchData } from '../../../../../../services/apiService.jsx';
import { municipios, Regioes, FaixaPopulacional } from '../../../../../../utils/municipios.mapping';
import { cores } from '../../../../../../theme/tokens';
import { INDICADORES } from '../../../../../../utils/indicadoresMunicipais';
import { carregarExcelJS, carregarHtml2canvas } from '../../../../../../utils/bibliotecasExportacao';
import TextoGlossario from '../../../../../common/TextoGlossario';
import { Loading } from '../../../../../ui';

const MapaIndicador = lazy(() => import('../ranking/MapaIndicador'));

// Painel dos indicadores municipais (página /indicadores).
//   - cartões com os números-chave; frase de resumo com a variação no período;
//   - o município contra o Piauí (mediana e faixa da metade do meio dos 224) ou o
//     Piauí / o grupo filtrado; até 3 municípios para comparar;
//   - mínimo legal (pode mudar com o ano), valor escrito no fim das linhas;
//   - lista de todos os municípios em ordem, mapa do ano, tabela, Excel e imagem;
//   - composição: último ano fonte por fonte, impostos próprios no tempo e pilha ano a ano.
// Configuração de cada indicador: utils/indicadoresMunicipais.js.

const COR_GRUPO = '#0A82A8';
// paleta validada (validate_palette.js, todos os pares): município + até 3 comparados
const CORES_COMPARACAO = ['#E8A020', '#0A82A8', '#4A8F2C'];
const MAX_COMPARAR = 3;

// Composição: 7 grupos, de baixo para cima na pilha (paleta validada nesta ordem)
const GRUPOS_COMPOSICAO = [
  { chave: 'fpm', rotulo: 'FPM', cor: '#8E4A2E', partes: ['fpm'] },
  { chave: 'icms', rotulo: 'ICMS', cor: '#E8A020', partes: ['icms'] },
  { chave: 'ipva', rotulo: 'IPVA', cor: '#0A82A8', partes: ['ipva'] },
  { chave: 'iss', rotulo: 'ISS', cor: '#4A8F2C', partes: ['iss'] },
  { chave: 'iptuItbi', rotulo: 'IPTU e ITBI', cor: '#E0708A', partes: ['iptu', 'itbi'] },
  { chave: 'irrf', rotulo: 'IRRF', cor: '#7F4FB0', partes: ['irrf'] },
  { chave: 'demais', rotulo: 'Demais transferências', cor: '#B5AAA1', partes: ['itr', 'ipi', 'iofOuro', 'icmsDesoneracao', 'outrasTransferencias'] },
];
const PARTES_COMPOSICAO = {
  iptu: { endpoint: 'iptu-composition', rotulo: 'IPTU' },
  iss: { endpoint: 'iss-composition', rotulo: 'ISS' },
  itbi: { endpoint: 'itbi-composition', rotulo: 'ITBI' },
  irrf: { endpoint: 'irrf-composition', rotulo: 'IRRF' },
  ipva: { endpoint: 'ipva-composition', rotulo: 'Cota-parte IPVA' },
  icms: { endpoint: 'icms-composition', rotulo: 'Cota-parte ICMS' },
  fpm: { endpoint: 'fpm-composition', rotulo: 'FPM' },
  iofOuro: { endpoint: 'cota-parte-iof-ouro', rotulo: 'IOF-Ouro' },
  outrasTransferencias: { endpoint: 'outras-transferencias', rotulo: 'Outras transferências' },
  icmsDesoneracao: { endpoint: 'icms-desoneracao', rotulo: 'ICMS desoneração' },
  ipi: { endpoint: 'cota-parte-ipi', rotulo: 'Cota-parte IPI-Exp.' },
  itr: { endpoint: 'cota-parte-itr', rotulo: 'Cota-parte ITR' },
};
const IMPOSTOS_PROPRIOS = ['iptu', 'iss', 'itbi', 'irrf'];
const CFG_PROPRIOS = {
  tipo: 'serie',
  titulo: 'Peso dos impostos próprios ao longo do tempo',
  oQueE: 'IPTU, ITBI, ISS e IRRF somados, em % da receita de impostos e transferências. Quanto maior, menos o município depende de repasses.',
  unidade: 'pct',
};

// ---------------- dados ----------------

const cache = new Map();
const buscar = (endpoint, filtros) => {
  const chave = JSON.stringify([endpoint, filtros]);
  if (!cache.has(chave)) {
    cache.set(chave, fetchData(endpoint, 'municipio', { ...filtros, page: 1, limit: 10000 }).catch((e) => { cache.delete(chave); throw e; }));
  }
  return cache.get(chave);
};

// Composição: uma chamada só (/revenue-composition/todas); se a API ainda não
// tiver essa rota (versão anterior em produção), cai nas 12 chamadas separadas.
const buscarComposicao = async (filtros) => {
  const chaves = Object.keys(PARTES_COMPOSICAO);
  try {
    const todas = await buscar('composicao-todas', filtros);
    if (chaves.every((k) => todas?.[k])) return chaves.map((k) => todas[k]);
  } catch {
    // sem a rota agregada: segue para as chamadas separadas
  }
  return Promise.all(chaves.map((k) => buscar(PARTES_COMPOSICAO[k].endpoint, filtros)));
};

// número do item: "valor", "porcentagem" ou, nos períodos antigos, o último campo numérico
const numeroDoItem = (item) => {
  if (typeof item?.valor === 'number') return item.valor;
  if (typeof item?.porcentagem === 'number') return item.porcentagem;
  const nums = Object.entries(item || {}).filter(([k, v]) => k !== 'id' && !/Id$/.test(k) && typeof v === 'number').map(([, v]) => v);
  return nums.length ? nums[nums.length - 1] : undefined;
};

// resposta da API -> { codigo: { ano: valor } }, só no período (alguns endpoints ignoram o filtro de ano)
const porMunicipio = (resp, tipos, ano0, ano1, ignorarZero = false) => {
  const saida = {};
  Object.entries(resp?.data || {}).forEach(([cod, periodos]) => {
    if (!periodos || typeof periodos !== 'object') return;
    Object.values(periodos).forEach((regs) => {
      (Array.isArray(regs) ? regs : []).forEach((reg) => {
        const ano = Number(reg.ano);
        if (!(ano >= ano0 && ano <= ano1)) return;
        const itens = Object.values(reg).filter(Array.isArray).flat();
        const item = tipos?.length ? itens.find((i) => tipos.includes(i.tipo)) : itens.find((i) => typeof numeroDoItem(i) === 'number');
        const v = numeroDoItem(item);
        if (typeof v === 'number' && Number.isFinite(v) && !(ignorarZero && v === 0)) {
          (saida[String(cod).slice(0, 6)] ||= {})[ano] = v;
        }
      });
    });
  });
  return saida;
};

const quantil = (o, q) => {
  if (!o.length) return null;
  const pos = (o.length - 1) * q;
  const i = Math.floor(pos);
  return o[i] + (o[Math.min(i + 1, o.length - 1)] - o[i]) * (pos - i);
};
const estatisticas = (valores) => {
  const o = valores.filter((v) => typeof v === 'number').sort((a, b) => a - b);
  return o.length ? { mediana: quantil(o, 0.5), p25: quantil(o, 0.25), p75: quantil(o, 0.75), n: o.length, max: o[o.length - 1], min: o[0], soma: o.reduce((s, v) => s + v, 0) } : null;
};
const intervaloAnos = (a0, a1) => Array.from({ length: Math.max(0, a1 - a0 + 1) }, (_, i) => a0 + i);

// ---------------- formato por unidade ----------------

const num = (v, casas) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
const reaisCompacto = (v) => {
  const a = Math.abs(v);
  if (a >= 1e9) return `R$ ${num(v / 1e9, 2)} bi`;
  if (a >= 1e6) return `R$ ${num(v / 1e6, 1)} mi`;
  if (a >= 1e3) return `R$ ${num(v / 1e3, 0)} mil`;
  return `R$ ${num(v, 0)}`;
};
const formatos = (unidade) => {
  if (unidade === 'reais') {
    return {
      valor: (v) => (typeof v === 'number' ? reaisCompacto(v) : '–'),
      exato: (v) => (typeof v === 'number' ? `R$ ${num(v, 2)}` : '–'),
      // eixo curto para caber sem quebrar: "750 mi", "1,0 bi"
      eixo: (v) => {
        const a = Math.abs(v);
        if (!v) return '0';
        if (a >= 1e9) return `${num(v / 1e9, 1)} bi`;
        if (a >= 1e6) return `${num(v / 1e6, 0)} mi`;
        if (a >= 1e3) return `${num(v / 1e3, 0)} mil`;
        return num(v, 0);
      },
      diferenca: (d) => `${d >= 0 ? '+' : '−'}${reaisCompacto(Math.abs(d))}`,
      variacao: (de, ate) => (de > 0 ? `${ate >= de ? 'cresceu' : 'caiu'} ${num(Math.abs((ate / de - 1) * 100), 0)}% (valores nominais, sem correção pela inflação)` : null),
      rotuloPosicao: '1º = maior valor',
    };
  }
  if (unidade === 'razao') {
    return {
      valor: (v) => (typeof v === 'number' ? `R$ ${num(v, 2)}` : '–'),
      exato: (v) => (typeof v === 'number' ? `R$ ${num(v, 2)}` : '–'),
      eixo: (v) => `R$ ${num(v, 0)}`,
      diferenca: (d) => `${d >= 0 ? '+' : '−'}R$ ${num(Math.abs(d), 2)}`,
      variacao: (de, ate) => `${ate >= de ? 'subiu' : 'caiu'} R$ ${num(Math.abs(ate - de), 2)}`,
      rotuloPosicao: '1º = maior valor',
    };
  }
  return {
    valor: (v) => (typeof v === 'number' ? `${num(v, 1)}%` : '–'),
    exato: (v) => (typeof v === 'number' ? `${num(v, 2)}%` : '–'),
    eixo: (v) => `${num(v, 0)}%`,
    diferenca: (d) => `${d >= 0 ? '+' : '−'}${num(Math.abs(d), 1)} p.p.`,
    variacao: (de, ate) => {
      const d = Math.abs(ate - de);
      return `${ate >= de ? 'subiu' : 'caiu'} ${num(d, 1)} ponto${d >= 0.95 && d < 1.05 ? '' : 's'} percentua${d >= 0.95 && d < 1.05 ? 'l' : 'is'}`;
    },
    rotuloPosicao: '1º = maior percentual',
  };
};

const nomeDe = (cod) => municipios[cod]?.nomeMunicipio || cod;
const temFiltroDeGrupo = (f) => Boolean(f.territorioDeDesenvolvimentoMunicipio || f.faixaPopulacionalMunicipio || f.aglomeradoMunicipio || f.gerenciaRegionalMunicipio);
const descricaoGrupo = (f) => {
  const partes = [];
  if (f.gerenciaRegionalMunicipio) partes.push(`da ${f.gerenciaRegionalMunicipio}ª GRE`);
  if (f.aglomeradoMunicipio) partes.push(`do aglomerado ${f.aglomeradoMunicipio}`);
  if (f.territorioDeDesenvolvimentoMunicipio) partes.push(`do território ${Regioes[f.territorioDeDesenvolvimentoMunicipio] || 'escolhido'}`);
  if (f.faixaPopulacionalMunicipio) partes.push(`com ${String(FaixaPopulacional[f.faixaPopulacionalMunicipio] || 'a população escolhida').toLowerCase()}`);
  return partes.length ? `municípios ${partes.join(', ')}` : 'municípios escolhidos';
};
const posicao = (valoresPorMun, cod, ano) => {
  const v = valoresPorMun[cod]?.[ano];
  if (typeof v !== 'number') return null;
  const lista = Object.values(valoresPorMun).map((m) => m[ano]).filter((x) => typeof x === 'number');
  return { lugar: 1 + lista.filter((x) => x > v).length, total: lista.length };
};
const variacaoSerie = (pontos, chave) => {
  const com = pontos.filter((p) => typeof p[chave] === 'number');
  return com.length < 2 ? null : { de: com[0].ano, ate: com[com.length - 1].ano, vDe: com[0][chave], vAte: com[com.length - 1][chave] };
};
const fraseVariacao = (v, quem, fmt) => {
  if (!v) return '';
  if (Math.abs(v.vAte - v.vDe) < 1e-9) return ` Entre ${v.de} e ${v.ate}, ${quem} ficou estável.`;
  const t = fmt.variacao(v.vDe, v.vAte);
  return t ? ` Entre ${v.de} e ${v.ate}, ${quem} ${t}.` : '';
};
const passoRedondo = (amplitude) => {
  const bruto = amplitude / 5;
  const p10 = 10 ** Math.floor(Math.log10(bruto || 1));
  return [1, 2, 2.5, 5, 10].map((m) => m * p10).find((p) => p >= bruto) || p10 * 10;
};

// ---------------- peças visuais ----------------

const Cartoes = ({ itens }) => (
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
    {itens.map((c) => (
      <div key={c.rotulo} className="border border-line rounded-lg px-3 py-2.5 flex flex-col gap-0.5 min-w-0">
        <span className="text-xs text-muted leading-snug">{c.rotulo}</span>
        <span className="text-xl font-bold tabular-nums leading-tight break-words" style={{ color: c.cor || cores.tinta }}>{c.valor}</span>
        {c.detalhe && <span className="text-xs text-muted leading-snug">{c.detalhe}</span>}
      </div>
    ))}
  </div>
);

const Legenda = ({ itens }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" role="list">
    {itens.map((i) => (
      <span key={i.rotulo} className="inline-flex items-center gap-1.5" role="listitem">
        {i.tipo === 'faixa' && <span className="inline-block w-4 h-3 rounded-sm" style={{ background: i.cor }} />}
        {i.tipo === 'tracejada' && <span className="inline-block w-5 border-t-2 border-dashed" style={{ borderColor: i.cor }} />}
        {i.tipo === 'linha' && <span className="inline-block w-5 h-0.5 rounded" style={{ background: i.cor }} />}
        {i.tipo === 'quadrado' && <span className="inline-block w-3 h-3 rounded-sm" style={{ background: i.cor }} />}
        {i.rotulo}
      </span>
    ))}
  </div>
);

const caixaTooltip = { background: cores.superficie, border: `1px solid ${cores.linha}`, borderRadius: 8, padding: '8px 10px', fontSize: 12, color: cores.texto, boxShadow: '0 2px 8px rgba(42,32,25,0.12)', maxWidth: 280 };

const PontoMunicipio = ({ cx, cy, value, payload }) => {
  if (cx == null || cy == null || typeof value !== 'number') return null;
  const abaixo = typeof payload?.minimo === 'number' && value < payload.minimo;
  return <circle cx={cx} cy={cy} r={abaixo ? 5 : 4} fill={abaixo ? cores.naoAtende : cores.marca} stroke={cores.superficie} strokeWidth={2} />;
};

// valor escrito só no último ponto da linha (rótulo seletivo)
const rotuloFim = (ultimoIndice, cor, acima, fmt) => ({ x, y, index, value }) => {
  if (index !== ultimoIndice || typeof value !== 'number') return null;
  return <text x={x + 8} y={y + (acima ? -8 : 12)} fill={cor} fontSize={12} fontWeight={700} textAnchor="start">{fmt.valor(value)}</text>;
};

const BotaoTexto = ({ children, ...props }) => (
  <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark px-2.5 py-1.5 rounded-md border border-line-strong bg-white hover:bg-areia focus-visible:outline-2" {...props}>
    {children}
  </button>
);

// Célula de tabela: texto ou { t: texto exibido, v: valor para ordenar }
const textoCelula = (c) => (c && typeof c === 'object' ? c.t : c);
const valorCelula = (c) => {
  if (c && typeof c === 'object') return c.v;
  const s = String(c ?? '');
  const m = s.match(/^[−-]?\s*R?\$?\s*[\d.]+(,\d+)?/);
  if (!m) return s;
  const n = Number(m[0].replace(/[^\d,−-]/g, '').replace('−', '-').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : s;
};
const comparar = (a, b) => {
  const ia = a == null || a === '' || a === '–';
  const ib = b == null || b === '' || b === '–';
  if (ia || ib) return ia - ib;
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt-BR');
};

const TabelaOrdenavel = ({ cabecalho, linhas, destacar, alturaMax, ordemInicial = { col: 0, desc: false } }) => {
  const [ordem, setOrdem] = useState(ordemInicial);
  const ordenadas = useMemo(() => {
    const l = [...linhas];
    l.sort((a, b) => {
      const va = valorCelula(a.celulas[ordem.col]);
      const vb = valorCelula(b.celulas[ordem.col]);
      const vazio = va == null || vb == null || va === '–' || vb === '–';
      const r = comparar(va, vb);
      return ordem.desc && !vazio ? -r : r;
    });
    return l;
  }, [linhas, ordem]);
  const clicar = (i) => setOrdem((o) => (o.col === i ? { col: i, desc: !o.desc } : { col: i, desc: i !== 0 }));
  return (
    <div className="overflow-x-auto border border-line rounded-lg" style={alturaMax ? { maxHeight: alturaMax, overflowY: 'auto' } : undefined}>
      <table className="w-full border-collapse">
        <thead className="sticky top-0 z-[1]">
          <tr>
            {cabecalho.map((c, i) => (
              <th key={c} aria-sort={ordem.col === i ? (ordem.desc ? 'descending' : 'ascending') : 'none'} className={`px-3 py-2 text-xs font-semibold text-muted bg-areia ${i ? 'text-right' : 'text-left'} whitespace-nowrap`}>
                <button type="button" onClick={() => clicar(i)} className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline-2" title="Ordenar por esta coluna">
                  {c}
                  <span aria-hidden="true" className={ordem.col === i ? 'text-brand' : 'opacity-40'}>{ordem.col === i ? (ordem.desc ? '▼' : '▲') : '↕'}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((l) => (
            <tr key={l.chave} className={`border-t border-line ${destacar?.includes?.(l.chave) ? 'bg-areia font-semibold' : ''}`}>
              {l.celulas.map((c, i) => (
                <td key={i} className={`px-3 py-1.5 ${i ? 'text-right tabular-nums whitespace-nowrap' : 'text-ink font-semibold'}`}>{textoCelula(c)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const TabelaRecolhida = ({ cabecalho, linhas, rotulo = 'Ver os dados em tabela' }) => (
  <details className="text-sm">
    <summary className="cursor-pointer font-semibold text-brand select-none">{rotulo}</summary>
    <div className="mt-2">
      <TabelaOrdenavel cabecalho={cabecalho} linhas={linhas.map((l) => ({ chave: textoCelula(l[0]), celulas: l }))} />
    </div>
  </details>
);

// Todos os municípios (ou só os do grupo) de um ano, em ordem; mapa do mesmo ano.
const ListaEMapa = ({ valores, anos, cod, comparados, minimo, fmt, mediana, filtros }) => {
  const [ano, setAno] = useState(anos[anos.length - 1]);
  const [mostrarMapa, setMostrarMapa] = useState(false);
  useEffect(() => { if (!anos.includes(ano)) setAno(anos[anos.length - 1]); }, [anos, ano]);
  const { linhas, ranking } = useMemo(() => {
    const lista = Object.entries(valores).filter(([, m]) => typeof m[ano] === 'number').map(([c, m]) => ({ c, v: m[ano] })).sort((a, b) => b.v - a.v);
    const med = mediana(ano);
    const min = minimo ? minimo(ano) : null;
    const comLugar = lista.map(({ c, v }) => ({ c, v, lugar: 1 + lista.filter((x) => x.v > v).length }));
    return {
      ranking: comLugar.map(({ c, v, lugar }) => ({ codigo: c, nome: nomeDe(c), valor: v, posicao: lugar })),
      linhas: comLugar.map(({ c, v, lugar }) => ({
        chave: c,
        celulas: [
          { t: nomeDe(c), v: nomeDe(c) },
          { t: `${lugar}º`, v: lugar },
          { t: fmt.exato(v), v },
          { t: typeof med === 'number' ? fmt.diferenca(v - med) : '–', v: typeof med === 'number' ? v - med : null },
          ...(typeof min === 'number' ? [{ t: v >= min ? '✓ cumpriu' : '✗ abaixo', v: v >= min ? 1 : 0 }] : []),
        ],
      })),
    };
  }, [valores, ano, minimo, mediana, fmt]);
  const min = minimo ? minimo(ano) : null;
  const cab = ['Município', 'Posição', 'Valor', 'Diferença p/ mediana do Piauí', ...(typeof min === 'number' ? [`Mínimo de ${min}%`] : [])];
  const noRecorte = (c) => {
    const m = municipios[c];
    if (!m) return false;
    if (filtros.territorioDeDesenvolvimentoMunicipio && m.territorioDesenvolvimento !== Regioes[filtros.territorioDeDesenvolvimentoMunicipio] && m.territorioDesenvolvimento !== filtros.territorioDeDesenvolvimentoMunicipio) return false;
    if (filtros.gerenciaRegionalMunicipio && m.gerencia !== String(filtros.gerenciaRegionalMunicipio)) return false;
    if (filtros.aglomeradoMunicipio && m.aglomerado !== String(filtros.aglomeradoMunicipio)) return false;
    return true;
  };
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold text-brand select-none">Ver todos os municípios em ordem e no mapa</summary>
      <div className="flex flex-col gap-3 mt-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <label className="inline-flex items-center gap-2 text-xs text-muted">
            Ano
            <select value={ano} onChange={(e) => setAno(e.target.value)} className="border border-line-strong rounded-md px-2 py-1 text-sm text-ink bg-white">
              {[...anos].reverse().map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <span className="text-xs text-muted">{linhas.length} municípios · clique no nome de uma coluna para ordenar</span>
          <BotaoTexto onClick={() => setMostrarMapa((m) => !m)} aria-pressed={mostrarMapa}>{mostrarMapa ? 'Esconder o mapa' : 'Ver no mapa'}</BotaoTexto>
        </div>
        {mostrarMapa && (
          <Suspense fallback={<Loading />}>
            <MapaIndicador ranking={ranking} noRecorte={noRecorte} formatar={(v) => fmt.exato(v)} />
          </Suspense>
        )}
        <TabelaOrdenavel cabecalho={cab} linhas={linhas} destacar={[cod, ...comparados].filter(Boolean)} alturaMax={420} ordemInicial={{ col: 1, desc: false }} />
      </div>
    </details>
  );
};

const Cabecalho = ({ cfg, frase, nivel = 3 }) => {
  const Titulo = `h${nivel}`;
  return (
    <div className="flex flex-col gap-1.5">
      <Titulo className={`${nivel === 3 ? 'text-lg' : 'text-base'} font-bold text-ink leading-tight`}>{cfg.titulo}</Titulo>
      <p className="text-sm text-muted"><TextoGlossario>{cfg.oQueE}</TextoGlossario></p>
      {frase && <p className="text-[15px] text-ink leading-relaxed mt-1"><TextoGlossario>{frase}</TextoGlossario></p>}
    </div>
  );
};

// Escolher até 3 municípios para comparar com o principal
const Comparar = ({ cod, comparados, onComparar }) => {
  const opcoes = useMemo(() => Object.entries(municipios).map(([c, m]) => ({ c, n: m.nomeMunicipio })).sort((a, b) => a.n.localeCompare(b.n, 'pt-BR')), []);
  if (!onComparar) return null;
  if (!cod) return <p className="text-xs text-muted">Para comparar municípios, escolha um município na lateral.</p>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {comparados.map((c, i) => (
        <span key={c} className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white pl-2.5 pr-1 py-0.5">
          <span className="inline-block w-3 h-0.5 rounded" style={{ background: CORES_COMPARACAO[i] }} />
          {nomeDe(c)}
          <button type="button" className="rounded-full px-1.5 text-muted hover:text-ink" aria-label={`Tirar ${nomeDe(c)} da comparação`} onClick={() => onComparar(comparados.filter((x) => x !== c))}>✕</button>
        </span>
      ))}
      {comparados.length < MAX_COMPARAR && (
        <label className="inline-flex items-center gap-1.5 text-muted">
          <span className="sr-only">Comparar com outro município</span>
          <select value="" onChange={(e) => e.target.value && onComparar([...comparados, e.target.value])}
            className="border border-line-strong rounded-md px-2 py-1 text-sm text-brand font-semibold bg-white">
            <option value="">+ Comparar com…</option>
            {opcoes.filter((o) => o.c !== cod && !comparados.includes(o.c)).map((o) => <option key={o.c} value={o.c}>{o.n}</option>)}
          </select>
        </label>
      )}
    </div>
  );
};

// Exportação: Excel (série + todos os municípios × anos) e imagem do painel
const Exportar = ({ nomeArquivo, planilhas, alvo }) => {
  const [ocupado, setOcupado] = useState(null);
  const baixar = (blob, nome) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nome; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const excel = async () => {
    setOcupado('excel');
    try {
      const ExcelJS = await carregarExcelJS();
      const wb = new ExcelJS.Workbook();
      planilhas.forEach(({ nome, cabecalho, linhas }) => {
        const ws = wb.addWorksheet(nome.slice(0, 31));
        ws.addRow(cabecalho).font = { bold: true };
        linhas.forEach((l) => ws.addRow(l));
        ws.columns.forEach((c, i) => { c.width = i === 0 ? 28 : 16; });
        ws.views = [{ state: 'frozen', ySplit: 1 }];
      });
      ws_fonte(wb);
      baixar(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${nomeArquivo}.xlsx`);
    } finally { setOcupado(null); }
  };
  const imagem = async () => {
    if (!alvo.current) return;
    setOcupado('imagem');
    try {
      const html2canvas = await carregarHtml2canvas();
      const canvas = await html2canvas(alvo.current, { backgroundColor: '#FFFFFF', scale: 2, ignoreElements: (el) => el.dataset?.naoExportar === 'sim' });
      canvas.toBlob((b) => b && baixar(b, `${nomeArquivo}.png`));
    } finally { setOcupado(null); }
  };
  return (
    <div className="flex flex-wrap gap-2" data-nao-exportar="sim">
      <BotaoTexto onClick={excel} disabled={!!ocupado}>{ocupado === 'excel' ? 'Gerando…' : 'Baixar dados (Excel)'}</BotaoTexto>
      <BotaoTexto onClick={imagem} disabled={!!ocupado}>{ocupado === 'imagem' ? 'Gerando…' : 'Baixar imagem (PNG)'}</BotaoTexto>
    </div>
  );
};
const ws_fonte = (wb) => {
  const ws = wb.addWorksheet('Fonte');
  ws.addRow(['Fonte: RREO, Anexo 8 (6º bimestre), SIOPE/FNDE. Elaboração: OPEPI/UFPI.']);
  ws.addRow([`Gerado em ${new Date().toLocaleDateString('pt-BR')} a partir de ${window.location.href}`]);
  ws.getColumn(1).width = 100;
};

// ---------------- painel ----------------

const PainelIndicador = ({ indicador, filtros, comparados = [], onComparar }) => {
  const cfg = INDICADORES[indicador];
  const ano0 = Math.max(Number(filtros.anoInicial) || 2007, cfg?.desde || 0);
  const ano1 = Number(filtros.anoFinal) || ano0;
  const cod = filtros.codigoMunicipio ? String(filtros.codigoMunicipio).slice(0, 6) : null;
  const comGrupo = !cod && temFiltroDeGrupo(filtros);
  const [estado, setEstado] = useState({ carregando: true, erro: null, dados: null });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!cfg) return undefined;
    let vivo = true;
    setEstado({ carregando: true, erro: null, dados: null });
    const periodo = { anoInicial: ano0, anoFinal: ano1 };
    const filtrosGrupo = {
      ...periodo,
      territorioDeDesenvolvimentoMunicipio: filtros.territorioDeDesenvolvimentoMunicipio,
      faixaPopulacionalMunicipio: filtros.faixaPopulacionalMunicipio,
      aglomeradoMunicipio: filtros.aglomeradoMunicipio,
      gerenciaRegionalMunicipio: filtros.gerenciaRegionalMunicipio,
    };
    const carregar = async () => {
      if (cfg.tipo === 'serie') {
        const [todos, grupo] = await Promise.all([
          buscar(cfg.endpoint, periodo),
          comGrupo ? buscar(cfg.endpoint, filtrosGrupo) : Promise.resolve(null),
        ]);
        return {
          todos: porMunicipio(todos, cfg.tipos, ano0, ano1, cfg.ignorarZero),
          grupo: grupo ? porMunicipio(grupo, cfg.tipos, ano0, ano1, cfg.ignorarZero) : null,
        };
      }
      const chaves = Object.keys(PARTES_COMPOSICAO);
      const [todos, grupo] = await Promise.all([
        buscarComposicao(periodo),
        comGrupo ? buscarComposicao(filtrosGrupo) : Promise.resolve(null),
      ]);
      const montar = (resps) => Object.fromEntries(chaves.map((k, i) => [k, porMunicipio(resps[i], null, ano0, ano1)]));
      return { partes: montar(todos), partesGrupo: grupo ? montar(grupo) : null };
    };
    carregar()
      .then((dados) => vivo && setEstado({ carregando: false, erro: null, dados }))
      .catch((e) => vivo && setEstado({ carregando: false, erro: e, dados: null }));
    return () => { vivo = false; };
  }, [indicador, ano0, ano1, cod, comGrupo, tentativa, filtros.territorioDeDesenvolvimentoMunicipio, filtros.faixaPopulacionalMunicipio, filtros.aglomeradoMunicipio, filtros.gerenciaRegionalMunicipio]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cfg) return null;
  if (estado.carregando) return <Loading />;
  if (estado.erro || !estado.dados) {
    return (
      <div className="bg-white border border-line rounded-xl p-5 text-sm text-muted flex flex-col gap-2 items-start">
        <p>Não foi possível carregar este indicador agora. Pode ser uma instabilidade na conexão ou no servidor.</p>
        <BotaoTexto onClick={() => { cache.clear(); setTentativa((n) => n + 1); }}>Tentar de novo</BotaoTexto>
      </div>
    );
  }
  return cfg.tipo === 'serie'
    ? <PainelSerie cfg={cfg} indicador={indicador} dados={estado.dados} cod={cod} comparados={comparados} onComparar={onComparar} filtros={filtros} ano0={ano0} ano1={ano1} />
    : <PainelComposicao cfg={cfg} indicador={indicador} dados={estado.dados} cod={cod} filtros={filtros} ano0={ano0} ano1={ano1} />;
};

// ---------- série (um valor por município e ano) ----------

const PainelSerie = ({ cfg, indicador, dados, cod, comparados = [], onComparar, filtros, ano0, ano1, embutido = false }) => {
  const ref = useRef(null);
  const fmt = formatos(cfg.unidade);
  const nomeGrupo = descricaoGrupo(filtros);
  const comps = cod ? comparados.filter((c) => c !== cod).slice(0, MAX_COMPARAR) : [];

  const todosPontos = useMemo(() => intervaloAnos(ano0, ano1).map((ano) => {
    const st = estatisticas(Object.values(dados.todos).map((m) => m[ano]));
    const grupo = dados.grupo ? estatisticas(Object.values(dados.grupo).map((m) => m[ano])) : null;
    const min = cfg.minimo ? cfg.minimo(ano) : null;
    const p = {
      ano: String(ano),
      p25: st?.p25 ?? null, p75: st?.p75 ?? null, faixa: st ? st.p75 - st.p25 : null,
      mediana: st?.mediana ?? null, n: st?.n ?? 0, max: st?.max ?? null, min: st?.min ?? null, soma: st?.soma ?? null,
      minimo: min,
      abaixo: typeof min === 'number' ? Object.values(dados.todos).filter((m) => typeof m[ano] === 'number' && m[ano] < min).length : null,
      grupo: grupo?.mediana ?? null, nGrupo: grupo?.n ?? 0,
      municipio: cod && typeof dados.todos[cod]?.[ano] === 'number' ? dados.todos[cod][ano] : null,
    };
    comps.forEach((c, i) => { p[`comp${i}`] = typeof dados.todos[c]?.[ano] === 'number' ? dados.todos[c][ano] : null; });
    return p;
  }).filter((p) => p.n > 0), [dados, cod, ano0, ano1, cfg, comps.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  // anos em que todos os valores são zero: o indicador não é calculado naquele período
  const anosSemCalculo = todosPontos.filter((p) => p.max === 0 && p.min === 0).map((p) => p.ano);
  const pontos = todosPontos.filter((p) => !anosSemCalculo.includes(p.ano));
  if (!pontos.length) return <p className="text-sm text-muted">Sem dados deste indicador para o período escolhido.</p>;

  const nMax = Math.max(...pontos.map((p) => p.n));
  const anosPoucos = pontos.filter((p) => p.n < nMax * 0.5);
  const ult = pontos[pontos.length - 1];
  const nome = cod ? nomeDe(cod) : null;
  const temGrupo = !cod && pontos.some((p) => typeof p.grupo === 'number');
  const chaveDestaque = cod ? 'municipio' : temGrupo ? 'grupo' : 'mediana';
  const reais = cfg.unidade === 'reais';
  const temMinimo = pontos.some((p) => typeof p.minimo === 'number');
  const textoMinimo = (() => {
    const vals = [...new Set(pontos.map((p) => p.minimo).filter((v) => typeof v === 'number'))];
    if (!vals.length) return '';
    if (vals.length === 1) return `${vals[0]}%`;
    const muda = pontos.find((p, i) => i && p.minimo !== pontos[i - 1].minimo);
    return `${vals[0]}% até ${Number(muda.ano) - 1}, ${vals[vals.length - 1]}% desde ${muda.ano}`;
  })();

  // ---- frase e cartões ----
  let frase;
  let cartoes;
  if (cod && typeof ult.municipio === 'number') {
    const pos = posicao(dados.todos, cod, Number(ult.ano));
    frase = `Em ${ult.ano}, ${nome} teve ${fmt.valor(ult.municipio)}, ${ult.municipio >= ult.mediana ? 'acima' : 'abaixo'} da mediana do Piauí (${fmt.valor(ult.mediana)}).`;
    frase += fraseVariacao(variacaoSerie(pontos, 'municipio'), 'o valor', fmt);
    cartoes = [
      { rotulo: `${nome} em ${ult.ano}`, valor: fmt.valor(ult.municipio), cor: cores.marca },
      { rotulo: `Mediana do Piauí em ${ult.ano}`, valor: fmt.valor(ult.mediana), detalhe: `metade dos municípios entre ${fmt.valor(ult.p25)} e ${fmt.valor(ult.p75)}` },
      ...(pos ? [{ rotulo: 'Posição no Piauí', valor: `${pos.lugar}º de ${pos.total}`, detalhe: fmt.rotuloPosicao }] : []),
    ];
    if (reais && ult.soma) cartoes.push({ rotulo: `Parte do total do Piauí em ${ult.ano}`, valor: `${num((ult.municipio / ult.soma) * 100, 1)}%`, detalhe: `total dos municípios: ${fmt.valor(ult.soma)}` });
    if (temMinimo) {
      const anosMun = pontos.filter((p) => typeof p.municipio === 'number' && typeof p.minimo === 'number');
      const abaixo = anosMun.filter((p) => p.municipio < p.minimo).map((p) => p.ano);
      frase += abaixo.length
        ? ` Ficou abaixo do mínimo legal em ${abaixo.length} de ${anosMun.length} anos (${abaixo.join(', ')}).`
        : ` Cumpriu o mínimo legal em todos os ${anosMun.length} anos.`;
      cartoes.push({
        rotulo: `Cumpriu o mínimo (${textoMinimo})`,
        valor: `${anosMun.length - abaixo.length} de ${anosMun.length} anos`,
        cor: !abaixo.length ? cores.atende : abaixo.length === anosMun.length ? cores.naoAtende : cores.atencao,
        detalhe: abaixo.length ? `✗ abaixo em ${abaixo.join(', ')}` : '✓ em todos os anos',
      });
    }
  } else if (cod) {
    frase = `Não há valor de ${nome} em ${ult.ano}${cfg.ignorarZero ? ' (o município pode não ter recebido esse recurso)' : ''}. A mediana do Piauí foi ${fmt.valor(ult.mediana)}.`;
    cartoes = [{ rotulo: `Mediana do Piauí em ${ult.ano}`, valor: fmt.valor(ult.mediana), detalhe: `${ult.n} municípios com valor` }];
  } else if (temGrupo) {
    frase = `Em ${ult.ano}, a mediana dos ${ult.nGrupo} ${nomeGrupo} foi ${fmt.valor(ult.grupo)}, ${ult.grupo >= ult.mediana ? 'acima' : 'abaixo'} da mediana do Piauí (${fmt.valor(ult.mediana)}).`;
    frase += fraseVariacao(variacaoSerie(pontos, 'grupo'), 'a mediana do grupo', fmt);
    cartoes = [
      { rotulo: `Mediana do grupo em ${ult.ano}`, valor: fmt.valor(ult.grupo), cor: COR_GRUPO, detalhe: `${ult.nGrupo} municípios` },
      { rotulo: `Mediana do Piauí em ${ult.ano}`, valor: fmt.valor(ult.mediana), detalhe: `metade entre ${fmt.valor(ult.p25)} e ${fmt.valor(ult.p75)}` },
    ];
  } else {
    frase = `Em ${ult.ano}, a mediana dos ${ult.n} municípios${cfg.ignorarZero ? ' com valor' : ''} do Piauí foi ${fmt.valor(ult.mediana)}; metade deles ficou entre ${fmt.valor(ult.p25)} e ${fmt.valor(ult.p75)}.`;
    frase += fraseVariacao(variacaoSerie(pontos, 'mediana'), 'a mediana', fmt);
    cartoes = [
      { rotulo: `Mediana do Piauí em ${ult.ano}`, valor: fmt.valor(ult.mediana), detalhe: `${ult.n} municípios${cfg.ignorarZero ? ' com valor' : ''}` },
      { rotulo: 'Metade do meio dos municípios', valor: `${fmt.valor(ult.p25)} a ${fmt.valor(ult.p75)}` },
      ...(reais ? [{ rotulo: `Total dos municípios em ${ult.ano}`, valor: fmt.valor(ult.soma) }] : []),
    ];
    if (temMinimo && typeof ult.minimo === 'number') {
      frase += ult.abaixo
        ? ` ${ult.abaixo} município${ult.abaixo === 1 ? ' ficou' : 's ficaram'} abaixo do mínimo de ${ult.minimo}%.`
        : ` Nenhum município ficou abaixo do mínimo de ${ult.minimo}%.`;
      cartoes.push({ rotulo: `Abaixo do mínimo em ${ult.ano}`, valor: `${ult.abaixo} de ${ult.n}`, cor: ult.abaixo ? cores.naoAtende : cores.atende, detalhe: 'municípios' });
    }
  }

  const notas = [
    cfg.notaPandemia && pontos.some((p) => p.ano === '2020' || p.ano === '2021')
      ? 'Em 2020 e 2021, a Emenda Constitucional 119/2022 afastou a responsabilização dos entes que, por causa da pandemia, não aplicaram o mínimo em MDE; a diferença deveria ser compensada até 2023.' : null,
    anosSemCalculo.length ? `O indicador não é calculado para ${anosSemCalculo.join(', ')}; esses anos ficam fora do gráfico.` : null,
    anosPoucos.length ? `Atenção: em ${anosPoucos.map((p) => `${p.ano} só ${p.n} municípios têm valor`).join('; ')}. A mediana desses anos é pouco representativa.` : null,
    cfg.ignorarZero ? 'Municípios com valor zero (que não receberam esse recurso) ficam de fora da mediana e da faixa.' : null,
    reais ? 'Valores nominais, sem correção pela inflação.' : null,
  ].filter(Boolean);

  // ---- gráfico ----
  // com valores em reais, a faixa do Piauí (municípios pequenos) esmagaria a escala de um município grande: só as linhas
  const mostrarFaixa = !(reais && cod);
  const serieValores = pontos.flatMap((p) => [mostrarFaixa ? p.p75 : null, mostrarFaixa ? p.p25 : null, mostrarFaixa ? p.mediana : null, p.municipio, p.grupo, p.minimo, ...comps.map((_, i) => p[`comp${i}`])]).filter((v) => typeof v === 'number');
  const maxV = Math.max(...serieValores, 0);
  const minV = Math.min(...serieValores, 0);
  const passo = passoRedondo((maxV - minV) * 1.08 || 1);
  const topoY = Math.ceil((maxV * 1.06) / passo) * passo || passo;
  const baseY = minV < 0 ? Math.floor((minV * 1.06) / passo) * passo : 0;
  const ticksY = Array.from({ length: Math.round((topoY - baseY) / passo) + 1 }, (_, i) => baseY + i * passo);
  const iUlt = pontos.length - 1;
  const destaqueAcima = chaveDestaque !== 'mediana' && (ult[chaveDestaque] ?? 0) >= (ult.mediana ?? 0);

  const legenda = [
    ...(cod ? [{ tipo: 'linha', cor: cores.marca, rotulo: nome }] : []),
    ...comps.map((c, i) => ({ tipo: 'linha', cor: CORES_COMPARACAO[i], rotulo: nomeDe(c) })),
    ...(temGrupo ? [{ tipo: 'linha', cor: COR_GRUPO, rotulo: `Mediana dos ${nomeGrupo}` }] : []),
    ...(mostrarFaixa ? [{ tipo: 'tracejada', cor: cores.textoSuave, rotulo: 'Mediana do Piauí' }, { tipo: 'faixa', cor: cores.areiaEscura, rotulo: 'Metade do meio dos municípios do Piauí' }] : []),
    ...(temMinimo ? [{ tipo: 'tracejada', cor: cores.naoAtende, rotulo: `Mínimo legal (${textoMinimo})` }] : []),
  ];

  const TooltipSerie = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    const linha = (rot, v, cor) => (typeof v === 'number' ? <div key={rot}><span style={{ color: cor || cores.texto }}>●</span> {rot}: <b>{fmt.exato(v)}</b></div> : null);
    return (
      <div style={caixaTooltip}>
        <div style={{ fontWeight: 700, color: cores.tinta, marginBottom: 4 }}>{label}</div>
        {linha(nome, p.municipio, cores.marca)}
        {typeof p.municipio === 'number' && typeof p.minimo === 'number' && (
          <div style={{ color: p.municipio >= p.minimo ? cores.atende : cores.naoAtende }}>{p.municipio >= p.minimo ? `✓ cumpriu o mínimo de ${p.minimo}%` : `✗ abaixo do mínimo de ${p.minimo}%`}</div>
        )}
        {comps.map((c, i) => linha(nomeDe(c), p[`comp${i}`], CORES_COMPARACAO[i]))}
        {linha(`Mediana dos ${nomeGrupo}`, p.grupo, COR_GRUPO)}
        {linha('Mediana do Piauí', p.mediana, cores.textoSuave)}
        {typeof p.p25 === 'number' && <div style={{ color: cores.textoSuave }}>Metade dos municípios entre {fmt.valor(p.p25)} e {fmt.valor(p.p75)}</div>}
      </div>
    );
  };

  // ---- tabela e Excel ----
  const colunas = [
    ...(cod ? [[nome, 'municipio']] : []),
    ...comps.map((c, i) => [nomeDe(c), `comp${i}`]),
    ...(temGrupo ? [['Mediana do grupo', 'grupo']] : []),
    ['Mediana do Piauí', 'mediana'],
  ];
  const cabTabela = ['Ano', ...colunas.map(([r]) => r), 'Metade do meio', ...(temMinimo ? ['Mínimo legal', ...(cod ? ['Cumpriu?'] : ['Abaixo do mínimo'])] : [])];
  const linhasTabela = pontos.map((p) => [
    p.ano,
    ...colunas.map(([, k]) => ({ t: fmt.exato(p[k]), v: p[k] })),
    `${fmt.valor(p.p25)} a ${fmt.valor(p.p75)}`,
    ...(temMinimo ? [
      typeof p.minimo === 'number' ? `${p.minimo}%` : '–',
      cod ? (typeof p.municipio === 'number' && typeof p.minimo === 'number' ? (p.municipio >= p.minimo ? '✓ cumpriu' : '✗ abaixo') : '–') : `${p.abaixo} de ${p.n}`,
    ] : []),
  ]);
  const anosLista = pontos.map((p) => p.ano);
  const planilhas = [
    {
      nome: 'Série',
      cabecalho: ['Ano', ...colunas.map(([r]) => r), 'Percentil 25 do Piauí', 'Percentil 75 do Piauí', 'Municípios com valor', ...(temMinimo ? ['Mínimo legal (%)'] : [])],
      linhas: pontos.map((p) => [Number(p.ano), ...colunas.map(([, k]) => p[k]), p.p25, p.p75, p.n, ...(temMinimo ? [p.minimo] : [])]),
    },
    {
      nome: 'Todos os municípios',
      cabecalho: ['Código IBGE', 'Município', ...anosLista],
      linhas: Object.entries(dados.grupo || dados.todos).sort((a, b) => nomeDe(a[0]).localeCompare(nomeDe(b[0]), 'pt-BR'))
        .map(([c, m]) => [c, nomeDe(c), ...anosLista.map((a) => m[a] ?? null)]),
    },
  ];

  const Caixa = embutido ? 'div' : 'section';
  return (
    <Caixa ref={ref} className={embutido ? 'flex flex-col gap-4 pt-4 border-t border-line' : 'bg-white border border-line rounded-xl p-4 sm:p-5 flex flex-col gap-4'} aria-label={cfg.titulo}>
      <Cabecalho cfg={cfg} frase={frase} nivel={embutido ? 4 : 3} />
      {!embutido && <Cartoes itens={cartoes} />}
      {!embutido && <div data-nao-exportar="sim"><Comparar cod={cod} comparados={comps} onComparar={onComparar} /></div>}
      <Legenda itens={legenda} />
      <div role="img" aria-label={frase} style={{ width: '100%', height: 320 }}>
        <ResponsiveContainer>
          <ComposedChart data={pontos} margin={{ top: 12, right: 64, bottom: 4, left: 4 }}>
            <CartesianGrid stroke={cores.linha} vertical={false} />
            <XAxis dataKey="ano" tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={{ stroke: cores.linhaForte }} interval="preserveStartEnd" />
            <YAxis domain={[baseY, topoY]} ticks={ticksY} tickFormatter={fmt.eixo} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} width={reais ? 58 : 48} />
            <Tooltip content={<TooltipSerie />} cursor={{ stroke: cores.linhaForte }} />
            {mostrarFaixa && <Area dataKey="p25" stackId="faixa" stroke="none" fill="transparent" isAnimationActive={false} activeDot={false} />}
            {mostrarFaixa && <Area dataKey="faixa" stackId="faixa" stroke="none" fill={cores.areiaEscura} fillOpacity={0.85} isAnimationActive={false} activeDot={false} />}
            {baseY < 0 && <ReferenceLine y={0} stroke={cores.linhaForte} strokeWidth={1.5} />}
            {temMinimo && <Line dataKey="minimo" type="stepAfter" stroke={cores.naoAtende} strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />}
            {mostrarFaixa && <Line dataKey="mediana" stroke={cores.textoSuave} strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} label={rotuloFim(iUlt, cores.textoSuave, !destaqueAcima, fmt)} />}
            {temGrupo && <Line dataKey="grupo" stroke={COR_GRUPO} strokeWidth={2.5} dot={{ r: 3, fill: COR_GRUPO, strokeWidth: 0 }} connectNulls isAnimationActive={false} label={rotuloFim(iUlt, COR_GRUPO, destaqueAcima, fmt)} />}
            {comps.map((c, i) => (
              <Line key={c} dataKey={`comp${i}`} stroke={CORES_COMPARACAO[i]} strokeWidth={2} dot={{ r: 2.5, fill: CORES_COMPARACAO[i], strokeWidth: 0 }} connectNulls isAnimationActive={false} />
            ))}
            {cod && <Line dataKey="municipio" stroke={cores.marca} strokeWidth={2.5} dot={<PontoMunicipio />} activeDot={{ r: 6 }} connectNulls isAnimationActive={false} label={rotuloFim(iUlt, cores.marca, destaqueAcima, fmt)} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {notas.length > 0 && <div className="flex flex-col gap-1 text-xs text-muted">{notas.map((n) => <p key={n}><TextoGlossario>{n}</TextoGlossario></p>)}</div>}
      <div data-nao-exportar="sim" className="flex flex-col gap-3">
        <ListaEMapa valores={dados.grupo || dados.todos} anos={anosLista} cod={cod} comparados={comps} minimo={cfg.minimo} fmt={fmt} filtros={filtros}
          mediana={(ano) => pontos.find((p) => p.ano === String(ano))?.mediana} />
        <TabelaRecolhida cabecalho={cabTabela} linhas={linhasTabela} />
        {!embutido && <Exportar nomeArquivo={`opepi-${indicador}${cod ? `-${cod}` : ''}`} planilhas={planilhas} alvo={ref} />}
      </div>
    </Caixa>
  );
};

// ---------- composição (12 partes que somam 100%) ----------

const TooltipComposicao = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const itens = [...payload].filter((p) => typeof p.value === 'number').reverse();
  return (
    <div style={caixaTooltip}>
      <div style={{ fontWeight: 700, color: cores.tinta, marginBottom: 4 }}>{label}</div>
      {itens.map((p) => (
        <div key={p.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: p.color, display: 'inline-block' }} />
          <span style={{ flex: 1 }}>{p.name}</span>
          <b>{num(p.value, 1)}%</b>
        </div>
      ))}
      {payload[0].payload.resto ? <div style={{ color: cores.textoSuave, marginTop: 4 }}>Não detalhado pelo indicador: {num(payload[0].payload.resto, 1)}%</div> : null}
    </div>
  );
};

const TooltipUltimoAno = ({ active, payload, nomeDestaque }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={caixaTooltip}>
      <div style={{ fontWeight: 700, color: cores.tinta, marginBottom: 4 }}>{p.rotulo}</div>
      <div>{nomeDestaque}: <b>{num(p.destaque, 1)}%</b></div>
      <div>Mediana do Piauí: <b>{num(p.piaui, 1)}%</b></div>
    </div>
  );
};

// somas de cada grupo por município e ano: { chaveGrupo: { cod: { ano: valor } } }
const somarGrupos = (partes, chaves) => {
  const saida = Object.fromEntries(chaves.map(([k]) => [k, {}]));
  Object.keys(partes.fpm || {}).forEach((c) => {
    Object.keys(partes.fpm[c] || {}).forEach((ano) => {
      chaves.forEach(([k, lista]) => { (saida[k][c] ||= {})[ano] = lista.reduce((s, p) => s + (partes[p][c]?.[ano] ?? 0), 0); });
    });
  });
  return saida;
};

const PainelComposicao = ({ cfg, indicador, dados, cod, filtros, ano0, ano1 }) => {
  const ref = useRef(null);
  const nomeGrupoTxt = dados.partesGrupo ? descricaoGrupo(filtros) : null;
  const calc = useMemo(() => {
    const chavesGrupos = GRUPOS_COMPOSICAO.map((g) => [g.chave, g.partes]);
    const gruposPI = somarGrupos(dados.partes, [...chavesGrupos, ['proprios', IMPOSTOS_PROPRIOS]]);
    const gruposG = dados.partesGrupo ? somarGrupos(dados.partesGrupo, [...chavesGrupos, ['proprios', IMPOSTOS_PROPRIOS]]) : null;
    const base = dados.partesGrupo || dados.partes;
    const pilha = intervaloAnos(ano0, ano1).map((ano) => {
      const lista = cod ? [cod] : Object.keys(base.fpm).filter((c) => typeof base.fpm[c]?.[ano] === 'number');
      if (!lista.length || (cod && typeof base.fpm[cod]?.[ano] !== 'number')) return null;
      const media = (k) => lista.reduce((s, c) => s + (base[k][c]?.[ano] ?? 0), 0) / lista.length;
      const partes = Object.fromEntries(Object.keys(PARTES_COMPOSICAO).map((k) => [k, media(k)]));
      const linha = { ano: String(ano), partes, n: lista.length };
      GRUPOS_COMPOSICAO.forEach((g) => { linha[g.chave] = g.partes.reduce((s, k) => s + partes[k], 0); });
      // o que falta para 100%: parte do total que o indicador da API não detalha (ex.: Teresina 2023, 1,1%)
      const soma = Object.values(partes).reduce((s, v) => s + v, 0);
      linha.resto = Math.abs(100 - soma) >= 0.05 ? 100 - soma : 0;
      return linha;
    }).filter(Boolean);
    return { gruposPI, gruposG, pilha };
  }, [dados, cod, ano0, ano1]);

  const { gruposPI, gruposG, pilha } = calc;
  if (!pilha.length) return <p className="text-sm text-muted">Sem dados para o período escolhido.</p>;
  const anoUlt = Number(pilha[pilha.length - 1].ano);
  const medianaDe = (mapa, ano) => estatisticas(Object.values(mapa).map((m) => m[ano]))?.mediana ?? null;
  const nomeDestaque = cod ? nomeDe(cod) : gruposG ? 'Mediana do grupo' : 'Mediana do Piauí';
  const barras = GRUPOS_COMPOSICAO.map((g) => ({
    rotulo: g.rotulo,
    destaque: cod ? gruposPI[g.chave][cod]?.[anoUlt] ?? 0 : gruposG ? medianaDe(gruposG[g.chave], anoUlt) : medianaDe(gruposPI[g.chave], anoUlt),
    piaui: medianaDe(gruposPI[g.chave], anoUlt),
  })).filter((b) => b.rotulo !== 'Demais transferências' || b.destaque >= 0.5).sort((a, b) => b.destaque - a.destaque);
  const compararPI = Boolean(cod || gruposG);
  const corDestaque = cod ? cores.marca : gruposG ? COR_GRUPO : cores.marca;

  const dadosProprios = { todos: gruposPI.proprios, grupo: gruposG ? gruposG.proprios : null };
  const propriosUlt = cod ? gruposPI.proprios[cod]?.[anoUlt] : gruposG ? medianaDe(gruposG.proprios, anoUlt) : medianaDe(gruposPI.proprios, anoUlt);
  const propriosPI = medianaDe(gruposPI.proprios, anoUlt);
  const pos = cod ? posicao(gruposPI.proprios, cod, anoUlt) : null;
  const maior = barras[0];
  const quem = cod ? nomeDe(cod) : gruposG ? `os ${nomeGrupoTxt}` : 'os municípios do Piauí';
  let frase = `Em ${anoUlt}, a maior fonte de receita ${cod ? `de ${quem}` : `para ${quem} (mediana)`} foi o ${maior.rotulo} (${num(maior.destaque, 1)}%). `;
  frase += `Os impostos arrecadados pelo próprio município (IPTU, ITBI, ISS e IRRF) somaram ${num(propriosUlt ?? 0, 1)}%`;
  frase += compararPI ? `, contra ${num(propriosPI ?? 0, 1)}% na mediana do Piauí.` : '.';

  const cartoes = [
    { rotulo: `Maior fonte em ${anoUlt}`, valor: maior.rotulo, detalhe: `${num(maior.destaque, 1)}% da receita` },
    { rotulo: `Impostos próprios em ${anoUlt}`, valor: `${num(propriosUlt ?? 0, 1)}%`, cor: cores.marca, detalhe: compararPI ? `mediana do Piauí: ${num(propriosPI ?? 0, 1)}%` : 'mediana dos municípios' },
    { rotulo: 'Transferências (FPM, ICMS e outras)', valor: `${num(100 - (propriosUlt ?? 0), 1)}%`, detalhe: 'o restante da receita' },
    ...(pos ? [{ rotulo: 'Posição em impostos próprios', valor: `${pos.lugar}º de ${pos.total}`, detalhe: '1º = mais independente de repasses' }] : []),
  ];

  const temResto = pilha.some((l) => l.resto);
  const cabTabela = ['Ano', ...Object.values(PARTES_COMPOSICAO).map((p) => p.rotulo), ...(temResto ? ['Não detalhado'] : [])];
  const linhasTabela = pilha.map((l) => [l.ano, ...Object.keys(PARTES_COMPOSICAO).map((k) => `${num(l.partes[k], 2)}%`), ...(temResto ? [l.resto ? `${num(l.resto, 2)}%` : '–'] : [])]);
  const legendaPilha = [...GRUPOS_COMPOSICAO].reverse().map((g) => ({ tipo: 'quadrado', cor: g.cor, rotulo: g.chave === 'demais' ? 'Demais transferências (ITR, IPI, IOF-Ouro, desoneração e outras)' : g.rotulo }));
  const topoBarras = Math.max(10, Math.ceil(Math.max(...barras.map((b) => Math.max(b.destaque ?? 0, b.piaui ?? 0))) / 10) * 10);
  const planilhas = [
    { nome: 'Composição ano a ano', cabecalho: ['Ano', ...Object.values(PARTES_COMPOSICAO).map((p) => `${p.rotulo} (%)`), ...(temResto ? ['Não detalhado (%)'] : [])], linhas: pilha.map((l) => [Number(l.ano), ...Object.keys(PARTES_COMPOSICAO).map((k) => l.partes[k]), ...(temResto ? [l.resto || 0] : [])]) },
    { nome: `${anoUlt} fonte por fonte`, cabecalho: ['Fonte', `${nomeDestaque} (%)`, 'Mediana do Piauí (%)'], linhas: barras.map((b) => [b.rotulo, b.destaque, b.piaui]) },
  ];

  return (
    <section ref={ref} className="bg-white border border-line rounded-xl p-4 sm:p-5 flex flex-col gap-4" aria-label={cfg.titulo}>
      <Cabecalho cfg={cfg} frase={frase} />
      <Cartoes itens={cartoes} />
      <div className="flex flex-col gap-2">
        <h4 className="text-base font-bold text-ink">Em {anoUlt}, fonte por fonte</h4>
        <Legenda itens={[{ tipo: 'quadrado', cor: corDestaque, rotulo: nomeDestaque }, ...(compararPI ? [{ tipo: 'quadrado', cor: cores.areiaEscura, rotulo: 'Mediana do Piauí' }] : [])]} />
        <div role="img" aria-label={frase} style={{ width: '100%', height: Math.max(200, barras.length * (compararPI ? 46 : 34) + 30) }}>
          <ResponsiveContainer>
            <BarChart data={barras} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 0 }} barCategoryGap="22%" barGap={2}>
              <CartesianGrid stroke={cores.linha} horizontal={false} />
              <XAxis type="number" domain={[0, topoBarras]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="rotulo" width={150} tick={{ fontSize: 12, fill: cores.texto }} tickLine={false} axisLine={false} />
              <Tooltip content={<TooltipUltimoAno nomeDestaque={nomeDestaque} />} cursor={{ fill: 'rgba(142,74,46,0.06)' }} />
              <Bar dataKey="destaque" name={nomeDestaque} fill={corDestaque} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="destaque" position="right" formatter={(v) => `${num(v, 1)}%`} style={{ fontSize: 12, fontWeight: 700, fill: cores.tinta }} />
              </Bar>
              {compararPI && (
                <Bar dataKey="piaui" name="Mediana do Piauí" fill={cores.areiaEscura} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  <LabelList dataKey="piaui" position="right" formatter={(v) => `${num(v, 1)}%`} style={{ fontSize: 11, fill: cores.textoSuave }} />
                </Bar>
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
        {!cod && <p className="text-xs text-muted">Sem município escolhido, cada barra é a mediana entre os municípios; por isso as barras não precisam somar 100%.</p>}
      </div>

      <PainelSerie cfg={CFG_PROPRIOS} indicador="impostosProprios" dados={dadosProprios} cod={cod} filtros={filtros} ano0={ano0} ano1={ano1} embutido />

      <details className="flex flex-col gap-3 pt-4 border-t border-line" data-nao-exportar="sim">
        <summary className="cursor-pointer font-semibold text-brand select-none text-sm">Ver a composição completa ano a ano</summary>
        <div className="flex flex-col gap-3 mt-3">
          <p className="text-xs text-muted">
            Cada barra soma 100% da receita {cod ? `de ${nomeDe(cod)}` : `(média simples dos ${nomeGrupoTxt || 'municípios do Piauí'}: cada município conta igual)`}.
          </p>
          <Legenda itens={legendaPilha} />
          <div style={{ width: '100%', height: 340 }}>
            <ResponsiveContainer>
              <BarChart data={pilha} margin={{ top: 8, right: 16, bottom: 4, left: 0 }} barCategoryGap="18%">
                <CartesianGrid stroke={cores.linha} vertical={false} />
                <XAxis dataKey="ano" tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={{ stroke: cores.linhaForte }} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: cores.textoSuave }} tickLine={false} axisLine={false} width={44} />
                <Tooltip content={<TooltipComposicao />} cursor={{ fill: 'rgba(142,74,46,0.06)' }} />
                {GRUPOS_COMPOSICAO.map((g) => <Bar key={g.chave} dataKey={g.chave} name={g.rotulo} stackId="c" fill={g.cor} stroke={cores.superficie} strokeWidth={1} isAnimationActive={false} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <TabelaRecolhida cabecalho={cabTabela} linhas={linhasTabela} rotulo="Ver cada imposto e transferência em tabela" />
        </div>
      </details>
      <div data-nao-exportar="sim"><Exportar nomeArquivo={`opepi-${indicador}${cod ? `-${cod}` : ''}`} planilhas={planilhas} alvo={ref} /></div>
    </section>
  );
};

export default PainelIndicador;
