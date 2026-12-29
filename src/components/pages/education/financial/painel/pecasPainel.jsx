import React, { useMemo, useState } from 'react';
import { cores } from '../../../../../theme/tokens';
import { carregarExcelJS, carregarHtml2canvas } from '../../../../../utils/bibliotecasExportacao';
import TextoGlossario from '../../../../common/TextoGlossario';
import CheckAnimado from '../../../../common/CheckAnimado';
import { SEM_DADO, ehSemDado } from '../../../../../utils/semDado';

// Peças compartilhadas pelos painéis de indicadores (municipais e estaduais):
// formato dos números por unidade, cartões, legenda, tabela ordenável,
// cabeçalho com glossário e exportação (Excel e imagem).

export const FONTE_RREO_MUNICIPAL = 'Fonte: RREO, Anexo 8 (6º bimestre), SIOPE/FNDE. Elaboração: OPEPI/UFPI.';

export const quantil = (o, q) => {
  if (!o.length) return null;
  const pos = (o.length - 1) * q;
  const i = Math.floor(pos);
  return o[i] + (o[Math.min(i + 1, o.length - 1)] - o[i]) * (pos - i);
};
export const estatisticas = (valores) => {
  const o = valores.filter((v) => typeof v === 'number').sort((a, b) => a - b);
  return o.length ? { mediana: quantil(o, 0.5), p25: quantil(o, 0.25), p75: quantil(o, 0.75), n: o.length, max: o[o.length - 1], min: o[0], soma: o.reduce((s, v) => s + v, 0) } : null;
};
export const intervaloAnos = (a0, a1) => Array.from({ length: Math.max(0, a1 - a0 + 1) }, (_, i) => a0 + i);

// ---------------- formato por unidade ----------------

export const num = (v, casas) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const reaisCompacto = (v) => {
  const a = Math.abs(v);
  if (a >= 1e9) return `R$ ${num(v / 1e9, 2)} bi`;
  if (a >= 1e6) return `R$ ${num(v / 1e6, 1)} mi`;
  if (a >= 1e3) return `R$ ${num(v / 1e3, 0)} mil`;
  return `R$ ${num(v, 0)}`;
};
export const formatos = (unidade) => {
  if (unidade === 'reais') {
    return {
      valor: (v) => (typeof v === 'number' ? reaisCompacto(v) : SEM_DADO),
      exato: (v) => (typeof v === 'number' ? `R$ ${num(v, 2)}` : SEM_DADO),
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
      valor: (v) => (typeof v === 'number' ? `R$ ${num(v, 2)}` : SEM_DADO),
      exato: (v) => (typeof v === 'number' ? `R$ ${num(v, 2)}` : SEM_DADO),
      eixo: (v) => `R$ ${num(v, 0)}`,
      diferenca: (d) => `${d >= 0 ? '+' : '−'}R$ ${num(Math.abs(d), 2)}`,
      variacao: (de, ate) => `${ate >= de ? 'subiu' : 'caiu'} R$ ${num(Math.abs(ate - de), 2)}`,
      rotuloPosicao: '1º = maior valor',
    };
  }
  return {
    valor: (v) => (typeof v === 'number' ? `${num(v, 1)}%` : SEM_DADO),
    exato: (v) => (typeof v === 'number' ? `${num(v, 2)}%` : SEM_DADO),
    eixo: (v) => `${num(v, 0)}%`,
    diferenca: (d) => `${d >= 0 ? '+' : '−'}${num(Math.abs(d), 1)} p.p.`,
    variacao: (de, ate) => {
      const d = Math.abs(ate - de);
      return `${ate >= de ? 'subiu' : 'caiu'} ${num(d, 1)} ponto${d >= 0.95 && d < 1.05 ? '' : 's'} percentua${d >= 0.95 && d < 1.05 ? 'l' : 'is'}`;
    },
    rotuloPosicao: '1º = maior percentual',
  };
};

export const variacaoSerie = (pontos, chave) => {
  const com = pontos.filter((p) => typeof p[chave] === 'number');
  return com.length < 2 ? null : { de: com[0].ano, ate: com[com.length - 1].ano, vDe: com[0][chave], vAte: com[com.length - 1][chave] };
};
export const fraseVariacao = (v, quem, fmt) => {
  if (!v) return '';
  if (Math.abs(v.vAte - v.vDe) < 1e-9) return ` Entre ${v.de} e ${v.ate}, ${quem} ficou estável.`;
  const t = fmt.variacao(v.vDe, v.vAte);
  return t ? ` Entre ${v.de} e ${v.ate}, ${quem} ${t}.` : '';
};
export const passoRedondo = (amplitude) => {
  const bruto = amplitude / 5;
  const p10 = 10 ** Math.floor(Math.log10(bruto || 1));
  return [1, 2, 2.5, 5, 10].map((m) => m * p10).find((p) => p >= bruto) || p10 * 10;
};

// ---------------- peças visuais ----------------

// Números-chave numa linha discreta (rótulo pequeno, valor em negrito), sem caixas
export const Cartoes = ({ itens }) => (
  <dl className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
    {itens.map((c) => (
      <div key={c.rotulo} className="min-w-0" title={c.detalhe || undefined}>
        <dt className="text-xs text-muted leading-snug">{c.rotulo}</dt>
        <dd className="m-0 inline-flex items-center gap-1 font-semibold tabular-nums" style={{ color: c.cor || cores.tinta }}>
          {c.cumpriu && <CheckAnimado className="h-4 w-4 shrink-0" />}
          {c.valor}
        </dd>
      </div>
    ))}
  </dl>
);

export const Legenda = ({ itens }) => (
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

export const caixaTooltip = { background: cores.superficie, border: `1px solid ${cores.linha}`, borderRadius: 8, padding: '8px 10px', fontSize: 12, color: cores.texto, boxShadow: '0 2px 8px rgba(42,32,25,0.12)', maxWidth: 280 };

export const PontoMunicipio = ({ cx, cy, value, payload }) => {
  if (cx == null || cy == null || typeof value !== 'number') return null;
  const abaixo = typeof payload?.minimo === 'number' && value < payload.minimo;
  return <circle cx={cx} cy={cy} r={abaixo ? 5 : 4} fill={abaixo ? cores.naoAtende : cores.marca} stroke={cores.superficie} strokeWidth={2} />;
};

// valor escrito só no último ponto da linha (rótulo seletivo)
export const rotuloFim = (ultimoIndice, cor, acima, fmt) => ({ x, y, index, value }) => {
  if (index !== ultimoIndice || typeof value !== 'number') return null;
  return <text x={x + 8} y={y + (acima ? -8 : 12)} fill={cor} fontSize={12} fontWeight={700} textAnchor="start">{fmt.valor(value)}</text>;
};

export const BotaoTexto = ({ children, ...props }) => (
  <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark px-2.5 py-1.5 rounded-md border border-line-strong bg-white hover:bg-areia focus-visible:outline-2" {...props}>
    {children}
  </button>
);

// Célula de tabela: texto ou { t: texto exibido, v: valor para ordenar }
export const textoCelula = (c) => (c && typeof c === 'object' ? c.t : c);
export const valorCelula = (c) => {
  if (c && typeof c === 'object') return c.v;
  const s = String(c ?? '');
  const m = s.match(/^[−-]?\s*R?\$?\s*[\d.]+(,\d+)?/);
  if (!m) return s;
  const n = Number(m[0].replace(/[^\d,−-]/g, '').replace('−', '-').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : s;
};
export const comparar = (a, b) => {
  const ia = ehSemDado(a);
  const ib = ehSemDado(b);
  if (ia || ib) return ia - ib;
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt-BR');
};

export const TabelaOrdenavel = ({ cabecalho, linhas, destacar, alturaMax, ordemInicial = { col: 0, desc: false } }) => {
  const [ordem, setOrdem] = useState(ordemInicial);
  const ordenadas = useMemo(() => {
    const l = [...linhas];
    l.sort((a, b) => {
      const va = valorCelula(a.celulas[ordem.col]);
      const vb = valorCelula(b.celulas[ordem.col]);
      const vazio = ehSemDado(va) || ehSemDado(vb);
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

export const TabelaRecolhida = ({ cabecalho, linhas, rotulo = 'Ver os dados em tabela' }) => (
  <details className="text-sm">
    <summary className="cursor-pointer font-semibold text-brand select-none">{rotulo}</summary>
    <div className="mt-2">
      <TabelaOrdenavel cabecalho={cabecalho} linhas={linhas.map((l) => ({ chave: textoCelula(l[0]), celulas: l }))} />
    </div>
  </details>
);
// recorte: "Parnaíba · 2007–2025" (fica dentro do painel para sair também na imagem baixada)
export const Cabecalho = ({ cfg, frase, recorte, nivel = 2 }) => {
  const Titulo = `h${nivel}`;
  return (
    <div className="flex flex-col gap-1">
      <Titulo className={`${nivel === 2 ? 'text-lg' : 'text-[15px]'} font-semibold text-ink leading-tight`}>{cfg.titulo}</Titulo>
      {recorte && <p className="text-[13px] text-muted">{recorte}</p>}
      <p className="text-[13px] text-muted"><TextoGlossario>{cfg.oQueE}</TextoGlossario></p>
      {frase && <p className="mt-1 text-sm text-texto leading-relaxed"><TextoGlossario>{frase}</TextoGlossario></p>}
    </div>
  );
};

// Exportação: Excel (série + todos os municípios × anos) e imagem do painel
export const Exportar = ({ nomeArquivo, planilhas, alvo, fonte = FONTE_RREO_MUNICIPAL }) => {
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
      ws_fonte(wb, fonte);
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
const ws_fonte = (wb, fonte) => {
  const ws = wb.addWorksheet('Fonte');
  ws.addRow([fonte]);
  ws.addRow([`Gerado em ${new Date().toLocaleDateString('pt-BR')} a partir de ${window.location.href}`]);
  ws.getColumn(1).width = 100;
};
