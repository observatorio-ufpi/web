import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import "../../../../../../App.css";
import { Loading } from "../../../../../ui";
import TechnicalSheetButton from "../../../../../common/TechnicalSheetButton.jsx";
import BotaoCopiarLink from '../../../../../common/BotaoCopiarLink';
import { ConteudoFicha } from '../../../../../common/fichasTecnicas';
import { municipios } from "../../../../../../utils/municipios.mapping";
import { INDICADORES, PERGUNTAS, INDICADOR_PADRAO, ehIndicadorValido } from '../../../../../../utils/indicadoresMunicipais';
import { lerFiltrosMunicipaisDaUrl, filtrosMunicipaisParaUrl } from '../../../../../../utils/financialUrlFilters';
import { lerMunicipioAtual } from '../../../../../../utils/municipioAtual';
import { ANO_INICIAL_RREO, ANO_FINAL_RREO_MUNICIPAL } from '../../../../../../utils/anosFinanceiros';

// Página /indicadores (indicadores financeiros dos municípios).
// O endereço é a fonte do estado: ?indicador=…&municipio=…&anoInicial=…&anoFinal=…&comparar=…
// — o link pode ser copiado e mandado, e o "voltar" do navegador funciona.
// Sem nada no endereço, a página abre com o indicador padrão e o último município
// escolhido (ou o Piauí), sem precisar clicar em "Mostrar".
// O painel (gráficos, cartões, tabela, mapa, Excel) é o PainelIndicador; os filtros
// de local e período continuam na lateral (FinancialCategorySidebar).

const PainelIndicador = lazy(() => import('./PainelIndicador'));
const MAX_COMPARAR = 3;

const lerEstado = (search) => {
  const params = new URLSearchParams(search);
  const daUrl = lerFiltrosMunicipaisDaUrl(search);
  const indicadorUrl = params.get('indicador');
  const enderecoVazio = !daUrl && !indicadorUrl;
  const codigo = daUrl?.codigoMunicipio || (enderecoVazio ? lerMunicipioAtual() : null);
  return {
    indicador: ehIndicadorValido(indicadorUrl) ? indicadorUrl : INDICADOR_PADRAO,
    filtros: {
      codigoMunicipio: codigo || null,
      territorioDeDesenvolvimentoMunicipio: daUrl?.territorioDeDesenvolvimentoMunicipio || null,
      faixaPopulacionalMunicipio: daUrl?.faixaPopulacionalMunicipio || null,
      aglomeradoMunicipio: daUrl?.aglomeradoMunicipio || null,
      gerenciaRegionalMunicipio: daUrl?.gerenciaRegionalMunicipio || null,
      anoInicial: daUrl?.anoInicial || ANO_INICIAL_RREO,
      anoFinal: daUrl?.anoFinal || ANO_FINAL_RREO_MUNICIPAL,
    },
    comparar: (params.get('comparar') || '').split(',').filter((c) => municipios[c] && c !== codigo).slice(0, MAX_COMPARAR),
    enderecoVazio,
  };
};

const paraEndereco = ({ indicador, filtros, comparar }) => {
  const params = filtrosMunicipaisParaUrl(filtros);
  params.set('indicador', indicador);
  if (comparar?.length) params.set('comparar', comparar.join(','));
  return `/indicadores?${params}`;
};

// Catálogo: os indicadores agrupados pela pergunta que respondem
const Catalogo = ({ atual, onEscolher }) => (
  <nav aria-label="Escolha o indicador" className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
    {PERGUNTAS.map(({ pergunta, indicadores }) => (
      <div key={pergunta} className="bg-white border border-line rounded-xl px-3.5 py-3 flex flex-col gap-2">
        <h2 className="text-sm font-bold text-ink">{pergunta}</h2>
        <div className="flex flex-wrap gap-1.5">
          {indicadores.map((k) => {
            const ativo = k === atual;
            return (
              <button
                key={k}
                type="button"
                onClick={() => onEscolher(k)}
                aria-pressed={ativo}
                title={INDICADORES[k].titulo}
                className={`text-xs font-semibold rounded-full px-2.5 py-1 border transition-colors focus-visible:outline-2 focus-visible:outline-delta ${ativo ? 'bg-brand border-brand text-white' : 'bg-white border-line-strong text-texto hover:border-delta hover:text-delta-texto hover:bg-delta/5'}`}
              >
                {INDICADORES[k].curto}
              </button>
            );
          })}
        </div>
      </div>
    ))}
  </nav>
);

function ChartContainer() {
  const location = useLocation();
  const navigate = useNavigate();
  const estado = useMemo(() => lerEstado(location.search), [location.search]);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;

  const irPara = useCallback((mudancas, { substituir = false } = {}) => {
    const atual = estadoRef.current;
    navigate(paraEndereco({ ...atual, ...mudancas }), { replace: substituir });
  }, [navigate]);

  // Endereço vazio: grava o estado resolvido (indicador padrão, último município)
  // para o link já sair completo
  useEffect(() => {
    if (estado.enderecoVazio) irPara({}, { substituir: true });
  }, [estado.enderecoVazio, irPara]);

  // "Mostrar" / "Limpar" da lateral: local e período
  useEffect(() => {
    const aplicar = (event) => {
      const f = event.detail || {};
      const atual = estadoRef.current;
      const codigo = f.codigoMunicipio || null;
      irPara({
        filtros: {
          codigoMunicipio: codigo,
          territorioDeDesenvolvimentoMunicipio: f.territorioDeDesenvolvimentoMunicipio || null,
          faixaPopulacionalMunicipio: f.faixaPopulacionalMunicipio || null,
          aglomeradoMunicipio: f.aglomeradoMunicipio || null,
          gerenciaRegionalMunicipio: f.gerenciaRegionalMunicipio || null,
          anoInicial: f.anoInicial || ANO_INICIAL_RREO,
          anoFinal: f.anoFinal || ANO_FINAL_RREO_MUNICIPAL,
        },
        comparar: codigo && codigo === atual.filtros.codigoMunicipio ? atual.comparar : [],
      });
    };
    window.addEventListener('applyFinancialFilters', aplicar);
    return () => window.removeEventListener('applyFinancialFilters', aplicar);
  }, [irPara]);

  const { indicador, filtros, comparar } = estado;
  const nomeLocal = filtros.codigoMunicipio ? municipios[filtros.codigoMunicipio]?.nomeMunicipio : 'Piauí';

  return (
    <div className="app-container">
      <div className="data-section flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="text-2xl font-bold text-ink leading-tight">Indicadores dos municípios</h1>
            <p className="text-sm text-muted">
              {nomeLocal} · {filtros.anoInicial}–{filtros.anoFinal}. Escolha o indicador abaixo; local e período ficam na lateral.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <BotaoCopiarLink />
            <TechnicalSheetButton dialogTitle="Ficha técnica — Indicadores dos municípios">
              <ConteudoFicha chave="indicadoresMunicipais" />
            </TechnicalSheetButton>
          </div>
        </div>

        <Catalogo atual={indicador} onEscolher={(k) => irPara({ indicador: k })} />

        <Suspense fallback={<Loading />}>
          <PainelIndicador
            key={indicador}
            indicador={indicador}
            filtros={filtros}
            comparados={comparar}
            onComparar={(lista) => irPara({ comparar: lista.slice(0, MAX_COMPARAR) })}
          />
        </Suspense>
      </div>
    </div>
  );
}

export default ChartContainer;
