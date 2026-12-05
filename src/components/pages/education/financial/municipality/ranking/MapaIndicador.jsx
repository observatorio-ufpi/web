import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { municipios } from '../../../../../../utils/municipios.mapping.jsx';
import { cores } from '../../../../../../theme/tokens';
import BuscaMunicipio from '../../../../../common/BuscaMunicipio';

// Mapa do Piauí colorido pelo indicador do ranking.
//   - dado sem lado ("quanto"): 5 faixas por quantil, terracota do claro ao escuro;
//   - dado com lado (ganha/perde, acima/abaixo do mínimo): escala de duas cores,
//     terracota abaixo do centro, petróleo acima e areia perto dele. Vale quando a
//     prop `divergente` ({ centro, abaixo, acima, tolerancia }) vem preenchida ou,
//     sem ela, quando há valores negativos e positivos (centro 0).
// Os polígonos vêm de public/images/mapa-piaui.svg (o mesmo da home), com ids
// IBGE de 7 dígitos; aqui viram 6 para casar com o banco.
// Passar o mouse (ou tocar) mostra o valor; o link leva ao perfil do município.

const CORES = cores.mapaSequencial;
const DIV_ABAIXO = cores.mapaDivergente.slice(0, 3); // do mais longe ao mais perto do centro
const DIV_NEUTRO = cores.mapaDivergente[3];
const DIV_ACIMA = cores.mapaDivergente.slice(4); // do mais perto ao mais longe do centro
const COR_FORA = '#F3F1F0'; // fora do território/faixa escolhidos
const COR_SEM_DADO = '#D6D0CD';

let promessaPoligonos = null;
const carregarPoligonos = () => {
  if (!promessaPoligonos) {
    promessaPoligonos = fetch('/images/mapa-piaui.svg')
      .then((r) => r.text())
      .then((texto) => {
        const doc = new DOMParser().parseFromString(texto, 'image/svg+xml');
        return [...doc.querySelectorAll('polygon')].map((p) => ({ codigo: String(p.getAttribute('id')).slice(0, 6), pontos: p.getAttribute('points') }));
      })
      .catch((e) => {
        promessaPoligonos = null;
        throw e;
      });
  }
  return promessaPoligonos;
};

// até 3 cortes que dividem a lista em partes iguais (sem repetir)
const cortesIguais = (valores, partes) => {
  const o = [...valores].sort((a, b) => a - b);
  if (!o.length) return [];
  return [...new Set(Array.from({ length: partes - 1 }, (_, i) => o[Math.floor(((i + 1) / partes) * o.length)]))];
};

// ranking: [{ codigo, nome, valor, posicao }] já filtrado e ordenado; noRecorte(codigo) → bool
// divergente (opcional): { centro, abaixo: 'rótulo', acima: 'rótulo', tolerancia }
// valoresEscala (opcional): valores de todos os anos, para as faixas não mudarem quando o ano muda
// (linha do tempo). Passar o mouse num município acende os do mesmo território.
// compacto: só o mapa e uma legenda curta embaixo (página-história)
const MapaIndicador = ({ ranking, noRecorte, formatar, divergente, valoresEscala, rodape = null, compacto = false, fixadoInicial = null }) => {
  const [poligonos, setPoligonos] = useState(null);
  const [erro, setErro] = useState(false);
  // fixado: último município clicado (fica no painel); sobre: o que está sob o mouse agora
  const [fixado, setFixado] = useState(fixadoInicial);
  const [sobre, setSobre] = useState(null);
  const foco = sobre || fixado;
  const navigate = useNavigate();

  // Teclado: o mapa é uma parada só no Tab; as setas percorrem os municípios na
  // ordem do ranking (↓/→ próximo, ↑/← anterior, Home/End extremos) e Enter abre o perfil
  const aoTeclar = (e) => {
    if (!ranking.length) return;
    const atual = ranking.findIndex((it) => it.codigo === fixado);
    const ir = (i) => {
      e.preventDefault();
      setSobre(null);
      setFixado(ranking[Math.max(0, Math.min(ranking.length - 1, i))].codigo);
    };
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') ir(atual + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ir(atual < 0 ? 0 : atual - 1);
    else if (e.key === 'Home') ir(0);
    else if (e.key === 'End') ir(ranking.length - 1);
    else if (e.key === 'Enter' && fixado) {
      e.preventDefault();
      navigate(`/municipio/${fixado}`);
    }
  };

  useEffect(() => {
    let cancelado = false;
    carregarPoligonos()
      .then((p) => !cancelado && setPoligonos(p))
      .catch(() => !cancelado && setErro(true));
    return () => {
      cancelado = true;
    };
  }, []);

  const { porCodigo, faixas, div } = useMemo(() => {
    const mapa = Object.fromEntries(ranking.map((it) => [it.codigo, it]));
    const valores = valoresEscala?.length ? valoresEscala : ranking.map((it) => it.valor);
    const temLados = valores.some((v) => v < 0) && valores.some((v) => v > 0);
    const d = divergente || (temLados ? { centro: 0, abaixo: 'abaixo de zero', acima: 'acima de zero' } : null);
    if (d && valores.length) {
      const tol = d.tolerancia ?? 0;
      const lo = d.centro - tol;
      const hi = d.centro + tol;
      const ehAcima = (v) => (tol > 0 ? v > hi : v >= hi);
      // cada lado em até 3 tons com quantidades parecidas; perto do centro, areia.
      // Com menos faixas num lado, ficam os tons mais fortes (1 município abaixo do mínimo não some).
      const ca = cortesIguais(valores.filter((v) => v < lo), 3);
      const cb = cortesIguais(valores.filter(ehAcima), 3);
      const lista = [];
      const bA = [-Infinity, ...ca.filter((c) => c < lo), lo];
      bA.slice(0, -1).forEach((de, k) => {
        const ate = bA[k + 1];
        lista.push({ cor: DIV_ABAIXO[k], de, ate, testa: (v) => v >= de && v < ate });
      });
      if (tol > 0) lista.push({ cor: DIV_NEUTRO, de: lo, ate: hi, neutro: true, testa: (v) => v >= lo && v <= hi });
      const bB = [hi, ...cb.filter((c) => c > hi), Infinity];
      bB.slice(0, -1).forEach((de, k) => {
        const ate = bB[k + 1];
        lista.push({ cor: DIV_ACIMA[DIV_ACIMA.length - (bB.length - 1) + k], de, ate, testa: (v) => (k === 0 ? ehAcima(v) : v >= de) && v < ate });
      });
      return { porCodigo: mapa, faixas: lista, div: d };
    }
    const bordas = [-Infinity, ...cortesIguais(valores, 5), Infinity];
    return {
      porCodigo: mapa,
      faixas: valores.length
        ? bordas.slice(0, -1).map((de, k) => {
          const ate = bordas[k + 1];
          return { cor: CORES[k + (CORES.length - (bordas.length - 1))], de, ate, testa: (v) => v >= de && v < ate };
        })
        : [],
      div: null,
    };
  }, [ranking, divergente, valoresEscala]);

  const faixaDe = (v) => faixas.find((f) => f.testa(v));
  const corDe = (codigo) => {
    if (!noRecorte(codigo)) return COR_FORA;
    const it = porCodigo[codigo];
    if (!it) return COR_SEM_DADO;
    return faixaDe(it.valor)?.cor || COR_SEM_DADO;
  };
  const contar = (f) => ranking.filter((it) => faixaDe(it.valor) === f).length;

  if (erro) return <p className="text-sm text-muted">Não foi possível carregar o mapa.</p>;
  if (!poligonos) return <div className="h-[520px] animate-pulse rounded-[14px] bg-white" aria-hidden="true" />;

  const territorioFoco = foco ? municipios[foco]?.territorioDesenvolvimento : null;
  const itemFoco = foco && (porCodigo[foco] || { codigo: foco, nome: municipios[foco]?.nomeMunicipio || foco });

  if (compacto) {
    return (
      <div className="flex flex-col gap-2">
        <svg viewBox="0 0 803 1161" className="mx-auto h-auto max-h-[62vh] w-full" role="img" aria-label="Mapa dos municípios do Piauí" onMouseLeave={() => setSobre(null)}>
          {poligonos.map((p) => (
            <polygon key={p.codigo} points={p.pontos} fill={corDe(p.codigo)} stroke="#FFFFFF" strokeWidth={0.6}
              className="transition-[fill] duration-700" onMouseEnter={() => setSobre(p.codigo)}>
              <title>{`${municipios[p.codigo]?.nomeMunicipio || p.codigo}: ${porCodigo[p.codigo] ? formatar(porCodigo[p.codigo].valor) : 'sem dado'}`}</title>
            </polygon>
          ))}
        </svg>
        <p className="min-h-[1.25rem] text-center text-xs text-muted" aria-live="polite">
          {sobre ? `${municipios[sobre]?.nomeMunicipio}: ${porCodigo[sobre] ? formatar(porCodigo[sobre].valor) : 'sem dado'}` : 'Passe o mouse num município para ver o valor.'}
        </p>
        <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-texto">
          {faixas.filter((f) => contar(f) > 0).map((f) => (
            <li key={f.cor} className="inline-flex items-center gap-1">
              <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: f.cor }} />
              {f.de === -Infinity ? `abaixo de ${formatar(f.ate)}` : f.ate === Infinity ? `${formatar(f.de)} ou mais` : `${formatar(f.de)} a ${formatar(f.ate)}`}
              <span className="text-muted">({contar(f)})</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
      <svg
        viewBox="0 0 803 1161"
        className="mx-auto h-auto max-h-[640px] w-full rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-brand"
        role="img"
        aria-label="Mapa dos municípios do Piauí colorido pelo indicador. Use as setas para percorrer os municípios na ordem do ranking e Enter para abrir o perfil."
        tabIndex={0}
        onKeyDown={aoTeclar}
        onFocus={() => !fixado && ranking.length && setFixado(ranking[0].codigo)}
        onMouseLeave={() => setSobre(null)}
      >
        {poligonos.map((p) => (
          <polygon
            key={p.codigo}
            points={p.pontos}
            fill={corDe(p.codigo)}
            stroke="#FFFFFF"
            strokeWidth={0.6}
            opacity={territorioFoco && municipios[p.codigo]?.territorioDesenvolvimento !== territorioFoco ? 0.38 : 1}
            className="cursor-pointer transition-[fill,opacity] duration-300"
            onMouseEnter={() => setSobre(p.codigo)}
            onClick={() => setFixado(p.codigo)}
          >
            <title>{municipios[p.codigo]?.nomeMunicipio || p.codigo}</title>
          </polygon>
        ))}
        {/* contornos por cima dos vizinhos: clicado (escuro) e sob o mouse (mais leve) */}
        {[
          [fixado, '#2A1F1A', 2.5],
          [sobre !== fixado ? sobre : null, '#5C3420', 1.5],
        ].map(([codigo, cor, largura]) => {
          const pol = codigo && poligonos.find((p) => p.codigo === codigo);
          return pol ? <polygon key={`contorno-${codigo}`} points={pol.pontos} fill="none" stroke={cor} strokeWidth={largura} pointerEvents="none" /> : null;
        })}
      </svg>

      <aside className="space-y-4">
        <BuscaMunicipio onEscolher={(c) => { setSobre(null); setFixado(c); }} />
        <div className="min-h-[112px] rounded-[14px] border border-line bg-white p-4" aria-live="polite">
          {itemFoco ? (
            <>
              <p className="text-base font-semibold text-ink">{itemFoco.nome}</p>
              {territorioFoco && <p className="text-xs text-muted">Território {territorioFoco} · os municípios dele ficam acesos no mapa</p>}
              {itemFoco.valor !== undefined ? (
                <p className="mt-1 text-sm text-texto">
                  <strong className="text-lg text-ink">{formatar(itemFoco.valor)}</strong>
                  <span className="ml-2 text-muted">
                    {itemFoco.posicao}º de {ranking.length}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted">{noRecorte(itemFoco.codigo) ? 'Sem dado neste ano.' : 'Fora do recorte escolhido.'}</p>
              )}
              {foco === fixado ? (
                <Link to={`/municipio/${itemFoco.codigo}`} className="mt-2 inline-block text-sm font-semibold text-brand hover:text-brand-dark">
                  Ver perfil →
                </Link>
              ) : (
                <p className="mt-2 text-xs text-muted">Clique no município para fixar e abrir o perfil.</p>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">Passe o mouse para ver o valor. Clique (ou toque) num município para fixá-lo aqui e abrir o perfil. Pelo teclado: Tab até o mapa e setas.</p>
          )}
        </div>

        <div className="rounded-[14px] border border-line bg-white p-4">
          <p className="mb-2 text-[13px] font-semibold text-ink">Legenda</p>
          <ul className="space-y-1.5 text-[13px] text-texto">
            {div && (
              <li className="flex justify-between text-xs font-semibold">
                <span className="text-brand">↓ {div.abaixo}</span>
                <span className="text-delta-texto">{div.acima} ↑</span>
              </li>
            )}
            {(div ? faixas : [...faixas].reverse()).filter((f) => contar(f) > 0).map((f) => (
              <li key={f.cor} className="flex items-center gap-2">
                <span className="h-3.5 w-6 shrink-0 rounded-sm border border-black/5" style={{ backgroundColor: f.cor }} />
                <span className="min-w-0 flex-1">
                  {f.de === -Infinity ? `abaixo de ${formatar(f.ate)}` : f.ate === Infinity ? `${formatar(f.de)} ou mais` : `${formatar(f.de)} a ${formatar(f.ate)}`}
                  {f.neutro ? ' (perto do centro)' : ''}
                </span>
                <span className="tabular-nums text-muted">{contar(f)}</span>
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span className="h-3.5 w-6 shrink-0 rounded-sm" style={{ backgroundColor: COR_SEM_DADO }} />
              sem dado no ano
            </li>
            <li className="flex items-center gap-2">
              <span className="h-3.5 w-6 shrink-0 rounded-sm border border-line" style={{ backgroundColor: COR_FORA }} />
              fora do recorte
            </li>
          </ul>
          <p className="mt-2 text-xs text-muted">
            {div
              ? `Terracota: ${div.abaixo}; azul-petróleo: ${div.acima}. Quanto mais escura, mais longe de ${formatar(div.centro)}. O número ao lado conta os municípios.`
              : valoresEscala?.length
                ? 'As faixas valem para todos os anos, para comparar um ano com outro; o número ao lado conta os municípios deste ano.'
                : 'Cada cor reúne cerca de 1/5 dos municípios do recorte; o número ao lado conta os municípios.'}
          </p>
        </div>
        {rodape}
      </aside>
    </div>
  );
};

export default MapaIndicador;
