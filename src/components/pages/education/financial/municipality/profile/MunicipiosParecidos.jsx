import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchData } from '../../../../../../services/apiService.jsx';
import { municipios } from '../../../../../../utils/municipios.mapping.jsx';
import { TABLE_MAPPINGS } from '../tables/tableConfig.js';
import { SEM_DADO } from '../../../../../../utils/semDado';
import { ANO_FINAL } from './perfilComum';

// "Municípios parecidos": no perfil, sugere com quem comparar o município.
// Parecido = mesma faixa de população e população mais próxima (em escala
// logarítmica: 5 mil está tão longe de 10 mil quanto 50 mil de 100 mil);
// o mesmo território de desenvolvimento conta a favor. Mostra MDE e Fundeb do
// último ano de cada um e leva à comparação já montada.

const COL_MDE = '% aplicado em MDE';
const COL_FUNDEB = '% aplicado com profissionais da Educação Básica';
const minimoFundeb = (ano) => (Number(ano) <= 2020 ? 60 : 70);

export const municipiosParecidos = (codigo, quantos = 5) => {
  const base = municipios[codigo];
  if (!base?.populacao) return [];
  const lnBase = Math.log(Number(base.populacao));
  return Object.entries(municipios)
    .filter(([c, m]) => c !== codigo && m.populacao)
    .map(([c, m]) => {
      const mesmoTerritorio = m.territorioDesenvolvimento === base.territorioDesenvolvimento;
      const mesmaFaixa = m.faixaPopulacional === base.faixaPopulacional;
      const distancia = Math.abs(Math.log(Number(m.populacao)) - lnBase) + (mesmaFaixa ? 0 : 0.6) - (mesmoTerritorio ? 0.3 : 0);
      return { codigo: c, nome: m.nomeMunicipio, populacao: Number(m.populacao), territorio: m.territorioDesenvolvimento, mesmoTerritorio, mesmaFaixa, distancia };
    })
    .sort((a, b) => a.distancia - b.distancia)
    .slice(0, quantos);
};

// percentual de uma coluna para todos os municípios num ano: { codigo: valor }
const usePercentuais = (tabela, coluna) => {
  const [estado, setEstado] = useState({ ano: null, valores: null });
  useEffect(() => {
    let vivo = true;
    const config = TABLE_MAPPINGS[tabela];
    const buscarAno = async (ano) => {
      const resp = await fetchData(tabela, 'ano', { anoInicial: ano, anoFinal: ano, page: 1, limit: 10000 });
      const dadosAno = resp?.data?.[ano];
      if (!dadosAno) return {};
      const { typeToRowToValue } = config.transformByAno(dadosAno, config.standardize);
      return typeToRowToValue[coluna] || {};
    };
    (async () => {
      // o último ano pode ainda estar incompleto: usa o anterior se tiver menos de 150 municípios
      let ano = ANO_FINAL;
      let valores = await buscarAno(ano);
      if (Object.keys(valores).length < 150) { ano -= 1; valores = await buscarAno(ano); }
      if (vivo) setEstado({ ano, valores });
    })().catch(() => vivo && setEstado({ ano: null, valores: {} }));
    return () => { vivo = false; };
  }, [tabela, coluna]);
  return estado;
};

const pct = (v) => (typeof v === 'number' ? `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : SEM_DADO);

const Valor = ({ v, minimo }) => {
  if (typeof v !== 'number') return <span className="text-muted" title="não informado">{SEM_DADO}</span>;
  const ok = v >= minimo;
  return (
    <span className={`font-semibold tabular-nums ${ok ? 'text-ink' : 'text-nao-atende'}`} title={ok ? `cumpriu o mínimo de ${minimo}%` : `abaixo do mínimo de ${minimo}%`}>
      {pct(v)} <span aria-hidden="true" className={ok ? 'text-atende' : 'text-nao-atende'}>{ok ? '✓' : '✗'}</span>
    </span>
  );
};

const MunicipiosParecidos = ({ codigo }) => {
  const base = municipios[codigo];
  const parecidos = useMemo(() => municipiosParecidos(codigo), [codigo]);
  const mde = usePercentuais('constitutionalLimitMde', COL_MDE);
  const fundeb = usePercentuais('expensesBasicEducationFundeb', COL_FUNDEB);
  if (!base || !parecidos.length) return null;

  const valor = (estado, c) => {
    const v = estado.valores?.[c];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const linhas = [{ codigo, nome: base.nomeMunicipio, populacao: Number(base.populacao), territorio: base.territorioDesenvolvimento, proprio: true }, ...parecidos];
  const tresParaComparar = parecidos.slice(0, 3).map((p) => p.codigo);
  const carregando = !mde.valores || !fundeb.valores;
  const anoMde = mde.ano || ANO_FINAL;
  const anoFundeb = fundeb.ano || ANO_FINAL;

  return (
    <section className="sem-quebra mb-10 rounded-2xl border border-line bg-white p-5 sm:p-6 print:hidden" aria-labelledby="titulo-parecidos">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand">Para comparar</p>
          <h2 id="titulo-parecidos" className="text-xl font-semibold text-ink">Municípios parecidos com {base.nomeMunicipio}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Mesma faixa de população ({String(base.faixaPopulacional || '').toLowerCase()}) e tamanho mais próximo; os do mesmo território vêm primeiro.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/desenvolvimento/indicadores?indicador=aplicacaoMde&municipio=${codigo}&comparar=${tresParaComparar.join(',')}`}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            Comparar nos indicadores
          </Link>
          <Link
            to={`/comparar?tabela=constitutionalLimitMde&ano=${anoMde}&municipios=${[codigo, ...tresParaComparar].join(',')}`}
            className="rounded-lg border border-line-strong bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-delta hover:text-delta-texto"
          >
            Comparar nas tabelas
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-2 pr-3 font-semibold">Município</th>
              <th className="py-2 pr-3 text-right font-semibold">População</th>
              <th className="py-2 pr-3 text-right font-semibold">MDE em {anoMde} <span className="font-normal">(mín. 25%)</span></th>
              <th className="py-2 text-right font-semibold">Fundeb nos profissionais em {anoFundeb} <span className="font-normal">(mín. {minimoFundeb(anoFundeb)}%)</span></th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.codigo} className={`border-t border-line ${l.proprio ? 'bg-areia/60' : ''}`}>
                <td className="py-2.5 pr-3">
                  {l.proprio ? (
                    <span className="font-semibold text-ink">{l.nome} <span className="text-xs font-normal text-muted">(este município)</span></span>
                  ) : (
                    <Link to={`/municipio/${l.codigo}`} className="font-semibold text-ink hover:text-brand">{l.nome}</Link>
                  )}
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    {l.territorio}
                    {l.mesmoTerritorio && <span className="rounded-full bg-delta/10 px-2 py-px font-semibold text-delta-texto">mesmo território</span>}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-right tabular-nums text-texto">{l.populacao.toLocaleString('pt-BR')}</td>
                <td className="py-2.5 pr-3 text-right">{carregando ? <span className="inline-block h-3 w-12 animate-pulse rounded bg-areia" aria-label="carregando" /> : <Valor v={valor(mde, l.codigo)} minimo={25} />}</td>
                <td className="py-2.5 text-right">{carregando ? <span className="inline-block h-3 w-12 animate-pulse rounded bg-areia" aria-label="carregando" /> : <Valor v={valor(fundeb, l.codigo)} minimo={minimoFundeb(anoFundeb)} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default MunicipiosParecidos;
