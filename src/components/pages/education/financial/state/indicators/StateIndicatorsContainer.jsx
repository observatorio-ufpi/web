import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import "../../../../../../App.css";
import { Loading } from "../../../../../ui";
import TechnicalSheetButton from "../../../../../common/TechnicalSheetButton.jsx";
import BotaoCopiarLink from '../../../../../common/BotaoCopiarLink';
import { ConteudoFicha } from '../../../../../common/fichasTecnicas';
import { INDICADORES_ESTADO, PERGUNTAS_ESTADO, INDICADOR_ESTADO_PADRAO, ehIndicadorEstadoValido } from '../../../../../../utils/indicadoresEstaduais';
import { ANO_INICIAL_RREO, ANO_FINAL_RREO_MUNICIPAL } from '../../../../../../utils/anosFinanceiros';

// Página /indicadores-estaduais, no mesmo formato da /indicadores dos municípios.
// O endereço é a fonte do estado: ?indicador=…&anoInicial=…&anoFinal=…&ipca=1
// — o link pode ser copiado e mandado, e o "voltar" do navegador funciona.
// O indicador é escolhido no catálogo da página; o período fica na lateral.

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
  return `/indicadores-estaduais?${params}`;
};

// Catálogo: os indicadores agrupados pela pergunta que respondem
const Catalogo = ({ atual, onEscolher }) => (
  <nav aria-label="Escolha o indicador" className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
    {PERGUNTAS_ESTADO.map(({ pergunta, indicadores }) => (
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
                title={INDICADORES_ESTADO[k].titulo}
                className={`text-xs font-semibold rounded-full px-2.5 py-1 border transition-colors focus-visible:outline-2 focus-visible:outline-delta ${ativo ? 'bg-brand border-brand text-white' : 'bg-white border-line-strong text-texto hover:border-delta hover:text-delta-texto hover:bg-delta/5'}`}
              >
                {INDICADORES_ESTADO[k].curto}
              </button>
            );
          })}
        </div>
      </div>
    ))}
  </nav>
);

function StateIndicatorsContainer() {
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

  // "Mostrar" / "Limpar" da lateral: período
  useEffect(() => {
    const aplicar = (event) => {
      const f = event.detail || {};
      irPara({ anoInicial: lerAno(f.anoInicial) ?? ANO_INICIAL_RREO, anoFinal: lerAno(f.anoFinal) ?? ANO_MAX });
    };
    window.addEventListener('applyFinancialFilters', aplicar);
    return () => window.removeEventListener('applyFinancialFilters', aplicar);
  }, [irPara]);

  const { indicador, anoInicial, anoFinal, ipca } = estado;

  return (
    <div className="app-container">
      <div className="data-section flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="text-2xl font-bold text-ink leading-tight">Indicadores do Estado do Piauí</h1>
            <p className="text-sm text-muted">
              Governo do Estado · {anoInicial}–{anoFinal}. Escolha o indicador abaixo; o período fica na lateral.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <BotaoCopiarLink />
            <TechnicalSheetButton dialogTitle="Ficha técnica — Indicadores do Estado">
              <ConteudoFicha chave="indicadoresEstaduais" />
            </TechnicalSheetButton>
          </div>
        </div>

        <Catalogo atual={indicador} onEscolher={(k) => irPara({ indicador: k })} />

        <Suspense fallback={<Loading />}>
          <PainelEstadual
            key={indicador}
            indicador={indicador}
            ano0={anoInicial}
            ano1={anoFinal}
            ipca={ipca}
            onIpca={(ativo) => irPara({ ipca: ativo }, { substituir: true })}
          />
        </Suspense>
      </div>
    </div>
  );
}

export default StateIndicatorsContainer;
