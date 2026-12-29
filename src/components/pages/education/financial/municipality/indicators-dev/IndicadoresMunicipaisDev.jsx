import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import "../../../../../../App.css";
import { Loading } from "../../../../../ui";
import AcoesPagina from '../../../../../common/AcoesPagina';
import DataSourceNote from '../../../../../common/DataSourceNote';
import { municipios } from "../../../../../../utils/municipios.mapping";
import { INDICADORES, INDICADOR_PADRAO, ehIndicadorValido } from '../../../../../../utils/indicadoresMunicipais';
import { indicadorMunicipal } from '../../../../../../utils/opcoesIndicadores';
import EmptyState from '../../../../../common/EmptyState';
import { lerFiltrosMunicipaisDaUrl, filtrosMunicipaisParaUrl } from '../../../../../../utils/financialUrlFilters';
import { lerMunicipioAtual } from '../../../../../../utils/municipioAtual';
import { ANO_INICIAL_RREO, ANO_FINAL_RREO_MUNICIPAL } from '../../../../../../utils/anosFinanceiros';

// Página /desenvolvimento/indicadores: proposta nova dos indicadores dos municípios
// (a oficial, com o layout anterior, é a ../indicators/ChartContainer).
// O endereço é a fonte do estado: ?indicador=…&municipio=…&anoInicial=…&anoFinal=…&comparar=…
// — o link pode ser copiado e mandado, e o "voltar" do navegador funciona.
// Sem nada no endereço, a página abre com o indicador padrão e o último município
// escolhido (ou o Piauí), sem precisar clicar em "Mostrar".
// O painel (gráficos, tabela, mapa, Excel) é o PainelIndicador; indicador,
// subindicador, local e período são escolhidos na lateral, como na página oficial.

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
  return `/desenvolvimento/indicadores?${params}`;
};

function IndicadoresMunicipaisDev() {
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

  // "Mostrar" / "Limpar" da lateral: indicador, local e período
  useEffect(() => {
    const aplicar = (event) => {
      const f = event.detail || {};
      const atual = estadoRef.current;
      const codigo = f.codigoMunicipio || null;
      irPara({
        indicador: ehIndicadorValido(f.municipalSubIndicatorType) ? f.municipalSubIndicatorType : atual.indicador,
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

  const { nome, nomeGrupo } = indicadorMunicipal(indicador);
  const recorte = `${nomeLocal} · ${filtros.anoInicial}–${filtros.anoFinal}`;

  return (
    <div className="app-container">
      <div className="data-section flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="min-w-0 text-sm font-semibold text-muted">{nomeGrupo}</h1>
          <div className="flex items-center gap-2"><AcoesPagina ficha="indicadoresMunicipais" tituloFicha="Indicadores dos municípios" citacao={`${nome}: ${nomeLocal} (${filtros.anoInicial}–${filtros.anoFinal})`} /></div>
        </div>

        {INDICADORES[indicador] ? (
          <Suspense fallback={<Loading />}>
            <PainelIndicador
              key={indicador}
              indicador={indicador}
              filtros={filtros}
              recorte={recorte}
              comparados={comparar}
              onComparar={(lista) => irPara({ comparar: lista.slice(0, MAX_COMPARAR) })}
            />
          </Suspense>
        ) : (
          <EmptyState titulo="Indicador em preparação" texto={`O indicador "${nome}" ainda está sendo desenvolvido e estará disponível em breve.`} />
        )}
        <DataSourceNote nivel="municipal" />
      </div>
    </div>
  );
}

export default IndicadoresMunicipaisDev;
