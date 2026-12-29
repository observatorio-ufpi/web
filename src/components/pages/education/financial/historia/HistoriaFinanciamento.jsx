import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchData } from '../../../../../services/apiService.jsx';
import { municipios } from '../../../../../utils/municipios.mapping';
import { INDICADORES } from '../../../../../utils/indicadoresMunicipais';
import { porMunicipio } from '../../../../../utils/dadosIndicadores';
import { ANO_FINAL_RREO_MUNICIPAL } from '../../../../../utils/anosFinanceiros';
import { useTituloDinamico } from '../../../../common/TituloDaPagina';
import TextoGlossario from '../../../../common/TextoGlossario';
import { CenaRupestre } from '../../../../common/Rupestre';
import DivisoriaSerra from '../../../../common/DivisoriaSerra';
import { Loading } from '../../../../ui';

const MapaIndicador = lazy(() => import('../municipality/ranking/MapaIndicador'));

// Página-história /historia: "Para onde vai o dinheiro da educação no Piauí".
// A pessoa rola o texto e o mapa fixo ao lado muda a cada passo (população,
// impostos próprios, Fundeb, mínimo em MDE, mínimo do Fundeb). Os números das
// frases são calculados na hora, a partir da mesma API dos indicadores, no ano
// mais recente com pelo menos 200 municípios.

const ANO_DE = 2021;
const num = (v, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const pct = (v) => `${num(v)}%`;
const mediana = (vs) => {
  const o = [...vs].sort((a, b) => a - b);
  if (!o.length) return null;
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};
const nomeDe = (c) => municipios[c]?.nomeMunicipio || c;

const carregarIndicador = async (chave) => {
  const cfg = INDICADORES[chave];
  const resp = await fetchData(cfg.endpoint, 'municipio', { anoInicial: ANO_DE, anoFinal: ANO_FINAL_RREO_MUNICIPAL, page: 1, limit: 10000 });
  const porMun = porMunicipio(resp, cfg.tipos, ANO_DE, ANO_FINAL_RREO_MUNICIPAL, cfg.ignorarZero);
  const anos = [...new Set(Object.values(porMun).flatMap((m) => Object.keys(m).map(Number)))].sort((a, b) => b - a);
  const ano = anos.find((a) => Object.values(porMun).filter((m) => typeof m[a] === 'number').length >= 200) ?? anos[0];
  const lista = Object.entries(porMun).filter(([, m]) => typeof m[ano] === 'number').map(([c, m]) => ({ codigo: c, nome: nomeDe(c), valor: m[ano] })).sort((a, b) => b.valor - a.valor);
  return { ano, ranking: lista.map((it, i) => ({ ...it, posicao: i + 1 })), valores: lista.map((it) => it.valor) };
};

const PASSOS = [
  {
    chave: 'populacao',
    rotulo: 'O Piauí',
    titulo: '224 municípios, uma mesma pergunta',
    frase: (d) => `O Piauí tem ${d.total.toLocaleString('pt-BR')} habitantes espalhados por 224 municípios. Metade deles tem menos de ${d.mediana.toLocaleString('pt-BR')} habitantes. De onde vem e para onde vai o dinheiro da educação em cada um? Role a página: o mapa muda a cada passo.`,
    formatar: (v) => Number(v).toLocaleString('pt-BR'),
  },
  {
    chave: 'participacaoImpostosProprios',
    rotulo: 'De onde vem o dinheiro',
    titulo: 'Quase tudo vem de repasses',
    frase: (d) => `Em ${d.ano}, na metade dos municípios os impostos cobrados pela própria prefeitura (IPTU, ISS, ITBI e IRRF) foram menos de ${pct(d.mediana)} da receita de impostos e transferências. Em ${d.abaixoDe5} municípios, não chegaram a 5%. O resto vem de repasses, principalmente o FPM. Teresina, a capital, é a exceção: ${d.teresina}.`,
    formatar: pct,
    painel: 'participacaoImpostosProprios',
  },
  {
    chave: 'resultadoLiquidoFundeb',
    rotulo: 'O Fundeb redistribui',
    titulo: 'O Fundeb leva o dinheiro para onde estão os alunos',
    frase: (d) => `Cada município põe parte dos impostos no Fundeb e recebe de volta conforme as matrículas da sua rede. Em ${d.ano}, ${d.ganham} municípios receberam mais do que contribuíram (em azul) e ${d.perdem} contribuíram mais do que receberam (em terracota). Na mediana, o ganho foi de ${pct(d.mediana)} do que cada um recebe.`,
    formatar: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${pct(Math.abs(v))}`,
    divergente: { centro: 0, abaixo: 'perde', acima: 'ganha', tolerancia: 3 },
    painel: 'resultadoLiquidoFundeb',
  },
  {
    chave: 'aplicacaoMde',
    rotulo: 'A lei: 25% em MDE',
    titulo: 'Pelo menos 25% dos impostos vão para a educação',
    frase: (d) => `A Constituição manda aplicar pelo menos 25% da receita de impostos e transferências na manutenção e desenvolvimento do ensino (MDE). Em ${d.ano}, ${d.abaixo === 0 ? 'todos os municípios com dado cumpriram' : `${d.abaixo} de ${d.n} municípios ficaram abaixo`}. A mediana foi ${pct(d.mediana)}: a maioria aplica pouco acima do mínimo.`,
    formatar: pct,
    divergente: { centro: 25, abaixo: 'abaixo de 25%', acima: 'cumpriu' },
    painel: 'aplicacaoMde',
  },
  {
    chave: 'aplicacaoFundebProfissionais',
    rotulo: 'A lei: 70% do Fundeb',
    titulo: 'E 70% do Fundeb paga os profissionais da educação',
    frase: (d) => `Desde 2021, pelo menos 70% do Fundeb tem de ir para a remuneração dos profissionais da educação básica. Em ${d.ano}, ${d.abaixo === 0 ? 'todos os municípios com dado cumpriram' : `${d.abaixo} de ${d.n} municípios ficaram abaixo`}, e a mediana foi ${pct(d.mediana)}. É o maior gasto da educação municipal.`,
    formatar: pct,
    divergente: { centro: 70, abaixo: 'abaixo de 70%', acima: 'cumpriu' },
    painel: 'aplicacaoFundebProfissionais',
  },
];

const useDadosHistoria = () => {
  const [estado, setEstado] = useState({ carregando: true, erro: false, dados: {} });
  useEffect(() => {
    let vivo = true;
    const pops = Object.entries(municipios).map(([c, m]) => ({ codigo: c, nome: m.nomeMunicipio, valor: Number(m.populacao) || 0 })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor);
    const populacao = {
      ranking: pops.map((it, i) => ({ ...it, posicao: i + 1 })),
      total: pops.reduce((s, x) => s + x.valor, 0),
      mediana: Math.round(mediana(pops.map((x) => x.valor))),
    };
    Promise.all(PASSOS.slice(1).map((p) => carregarIndicador(p.chave).then((r) => [p.chave, r])))
      .then((lista) => {
        if (!vivo) return;
        const dados = { populacao };
        lista.forEach(([chave, r]) => {
          const med = mediana(r.valores);
          const extra = {};
          if (chave === 'participacaoImpostosProprios') {
            extra.abaixoDe5 = r.valores.filter((v) => v < 5).length;
            const the = r.ranking.find((x) => x.codigo === '221100');
            extra.teresina = the ? `${pct(the.valor)}, ${the.posicao}º lugar` : 'sem dado neste ano';
          }
          if (chave === 'resultadoLiquidoFundeb') {
            extra.ganham = r.valores.filter((v) => v > 0).length;
            extra.perdem = r.valores.filter((v) => v < 0).length;
          }
          const cfg = PASSOS.find((p) => p.chave === chave);
          if (cfg.divergente && cfg.divergente.centro > 0) extra.abaixo = r.valores.filter((v) => v < cfg.divergente.centro).length;
          dados[chave] = { ...r, mediana: med, n: r.valores.length, ...extra };
        });
        setEstado({ carregando: false, erro: false, dados });
      })
      .catch(() => vivo && setEstado({ carregando: false, erro: true, dados: { populacao } }));
    return () => { vivo = false; };
  }, []);
  return estado;
};

const HistoriaFinanciamento = () => {
  useTituloDinamico('Para onde vai o dinheiro da educação no Piauí');
  const { carregando, erro, dados } = useDadosHistoria();
  const [ativo, setAtivo] = useState(0);
  const refs = useRef([]);

  useEffect(() => {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) setAtivo(Number(e.target.dataset.passo)); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    refs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [carregando]);

  const passo = PASSOS[ativo];
  const d = dados[passo.chave];
  const noRecorte = useMemo(() => () => true, []);

  return (
    <main className="homepage-background">
      <header className="px-4 pt-14 pb-4 text-center">
        <div className="mx-auto max-w-3xl">
          <CenaRupestre className="mb-6" />
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-brand">Uma história com os dados do OPEPI</p>
          <h1 className="text-3xl font-extrabold leading-tight text-ink md:text-5xl" style={{ textWrap: 'balance' }}>Para onde vai o dinheiro da educação no Piauí</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-texto">Cinco passos, um mapa. Os números são calculados agora, com os dados que os municípios declararam no RREO.</p>
        </div>
      </header>
      <DivisoriaSerra />

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-24 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10">
        {/* mapa fixo: no celular fica no alto da tela, no computador do lado direito */}
        <div className="sticky top-0 z-10 order-first -mx-4 bg-[#F6F3F2]/95 px-4 pb-2 pt-3 backdrop-blur md:top-24 md:order-last md:mx-0 md:self-start md:bg-transparent md:p-0 md:backdrop-blur-0">
          <div className="rounded-2xl border border-line bg-white p-3 shadow-sm md:p-4">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <p className="text-sm font-bold text-ink">{passo.rotulo}</p>
              {d?.ano && <p className="text-3xl font-extrabold tabular-nums text-ink/80">{d.ano}</p>}
            </div>
            <div className="max-md:[&_svg]:max-h-[34vh]">
              {d ? (
                <Suspense fallback={<Loading />}>
                  <MapaIndicador compacto ranking={d.ranking} noRecorte={noRecorte} formatar={passo.formatar} divergente={passo.divergente} />
                </Suspense>
              ) : erro ? (
                <p className="py-10 text-center text-sm text-muted">Não foi possível carregar este mapa agora.</p>
              ) : <Loading />}
            </div>
          </div>
        </div>

        <div className="flex flex-col">
          {PASSOS.map((p, i) => {
            const dp = dados[p.chave];
            return (
              <section
                key={p.chave}
                ref={(el) => { refs.current[i] = el; }}
                data-passo={i}
                className="flex min-h-[70vh] items-center py-8 md:min-h-[85vh]"
                aria-labelledby={`passo-${p.chave}`}
              >
                <div className={`rounded-2xl border bg-white p-6 shadow-sm transition-all duration-500 ${i === ativo ? 'border-brand/40 opacity-100' : 'border-line opacity-60'}`}>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand">Passo {i + 1} de {PASSOS.length} · {p.rotulo}</p>
                  <h2 id={`passo-${p.chave}`} className="mb-3 text-2xl font-bold leading-snug text-ink">{p.titulo}</h2>
                  <p className="text-[17px] leading-relaxed text-texto">
                    {dp ? <TextoGlossario>{p.frase(dp)}</TextoGlossario> : carregando ? 'Calculando os números…' : 'Os números deste passo não puderam ser carregados agora.'}
                  </p>
                  {p.painel && (
                    <Link to={`/desenvolvimento/indicadores?indicador=${p.painel}`} className="mt-4 inline-block text-sm font-semibold text-brand hover:text-brand-dark">
                      Ver este indicador no painel, município por município →
                    </Link>
                  )}
                </div>
              </section>
            );
          })}
          <section className="py-10">
            <div className="rounded-2xl bg-ink p-6 text-white">
              <h2 className="mb-2 text-2xl font-bold">E o seu município?</h2>
              <p className="mb-5 text-white/80">Veja os números de cada cidade, compare com as vizinhas e baixe os dados.</p>
              <div className="flex flex-wrap gap-2">
                <Link to="/" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-areia">Procurar meu município</Link>
                <Link to="/indicadores" className="rounded-lg border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Painel de indicadores</Link>
                <Link to="/ranking" className="rounded-lg border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Ranking e mapa</Link>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted">Fonte: RREO, Anexo 8 (6º bimestre), SIOPE/FNDE; população do mapeamento de municípios do OPEPI. Elaboração: OPEPI/UFPI.</p>
          </section>
        </div>
      </div>
    </main>
  );
};

export default HistoriaFinanciamento;
