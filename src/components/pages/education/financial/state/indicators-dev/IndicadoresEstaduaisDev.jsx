import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import "../../../../../../App.css";
import { Loading } from "../../../../../ui";
import AcoesPagina from '../../../../../common/AcoesPagina';
import DataSourceNote from '../../../../../common/DataSourceNote';
import { INDICADOR_ESTADO_PADRAO, ehIndicadorEstadoValido } from '../../../../../../utils/indicadoresEstaduais';
import { indicadorEstadual } from '../../../../../../utils/opcoesIndicadores';
import { ANO_INICIAL_RREO, ANO_FINAL_RREO_MUNICIPAL } from '../../../../../../utils/anosFinanceiros';

// Página /desenvolvimento/indicadores-estaduais: proposta nova dos indicadores do Estado
// (a oficial, com o layout anterior, é a ../indicators/StateIndicatorsContainer).
// O endereço é a fonte do estado: ?indicador=…&anoInicial=…&anoFinal=…&ipca=1
// — o link pode ser copiado e mandado, e o "voltar" do navegador funciona.
// Indicador, subindicador e período são escolhidos na lateral, como na página oficial.

const PainelEstadual = lazy(() => import('./PainelEstadual'));
const ANO_MAX = ANO_FINAL_RREO_MUNICIPAL;

const lerAno = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= ANO_INICIAL_RREO && n <= ANO_MAX ? n : null;
};

const lerEstado = (search) => {
  const params = new URLSearchParams(search);
  const indicador = params.get('indicador');
  let anoInicial = lerAno(params.get('anoInicial')) ?? ANO_INICIAL_RREO;
  let anoFinal = lerAno(params.get('anoFinal')) ?? ANO_MAX;
  if (anoInicial > anoFinal) [anoInicial, anoFinal] = [anoFinal, anoInicial];
  return {
    indicador: ehIndicadorEstadoValido(indicador) ? indicador : INDICADOR_ESTADO_PADRAO,
    anoInicial,
    anoFinal,
    ipca: params.get('ipca') === '1',
    enderecoVazio: !indicador,
  };
};

const paraEndereco = ({ indicador, anoInicial, anoFinal, ipca }) => {
  const params = new URLSearchParams({ indicador, anoInicial: String(anoInicial), anoFinal: String(anoFinal) });
  if (ipca) params.set('ipca', '1');
  return `/desenvolvimento/indicadores-estaduais?${params}`;
};

function IndicadoresEstaduaisDev() {
  const location = useLocation();
  const navigate = useNavigate();
  const estado = useMemo(() => lerEstado(location.search), [location.search]);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;

  const irPara = useCallback((mudancas, { substituir = false } = {}) => {
    navigate(paraEndereco({ ...estadoRef.current, ...mudancas }), { replace: substituir });
  }, [navigate]);

  // Endereço vazio: grava o estado resolvido para o link já sair completo
  useEffect(() => {
    if (estado.enderecoVazio) irPara({}, { substituir: true });
  }, [estado.enderecoVazio, irPara]);

  // "Mostrar" / "Limpar" da lateral: indicador e período
  useEffect(() => {
    const aplicar = (event) => {
      const f = event.detail || {};
      const k = f.stateSubIndicatorType;
      irPara({ ...(ehIndicadorEstadoValido(k) ? { indicador: k } : {}), anoInicial: lerAno(f.anoInicial) ?? ANO_INICIAL_RREO, anoFinal: lerAno(f.anoFinal) ?? ANO_MAX });
    };
    window.addEventListener('applyFinancialFilters', aplicar);
    return () => window.removeEventListener('applyFinancialFilters', aplicar);
  }, [irPara]);

  const { indicador, anoInicial, anoFinal, ipca } = estado;

  const { nome, nomeGrupo } = indicadorEstadual(indicador);

  return (
    <div className="app-container">
      <div className="data-section flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="min-w-0 text-sm font-semibold text-muted">{nomeGrupo}</h1>
          <div className="flex items-center gap-2"><AcoesPagina ficha="indicadoresEstaduaisDev" tituloFicha="Indicadores do Estado" citacao={`${nome}: Piauí (${anoInicial}–${anoFinal})`} /></div>
        </div>

        <Suspense fallback={<Loading />}>
          <PainelEstadual
            key={indicador}
            indicador={indicador}
            ano0={anoInicial}
            ano1={anoFinal}
            recorte={`Governo do Estado do Piauí · ${anoInicial}–${anoFinal}`}
            ipca={ipca}
            onIpca={(ativo) => irPara({ ipca: ativo }, { substituir: true })}
          />
        </Suspense>
        <DataSourceNote nivel="estadual" />
      </div>
    </div>
  );
}

export default IndicadoresEstaduaisDev;
