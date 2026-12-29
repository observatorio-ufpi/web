import React from 'react';
import { Link } from 'react-router-dom';
import FinancialDataPage from '../../FinancialDataPage';
import IndicadoresMunicipaisDev from './municipality/indicators-dev/IndicadoresMunicipaisDev';
import IndicadoresEstaduaisDev from './state/indicators-dev/IndicadoresEstaduaisDev';

// Aba "Em desenvolvimento": a proposta nova de layout dos indicadores, para a
// equipe analisar. As páginas oficiais continuam em /indicadores e
// /indicadores-estaduais, com o layout anterior (decisão de 28/12/2026).
const ABAS = [
  { escopo: 'municipais', rotulo: 'Municípios', path: '/desenvolvimento/indicadores' },
  { escopo: 'estaduais', rotulo: 'Estado', path: '/desenvolvimento/indicadores-estaduais' },
];

const IndicadoresDevPage = ({ escopo = 'municipais' }) => (
  <FinancialDataPage currentCategory="desenvolvimento">
    <div className="mx-4 mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line pb-2 md:mx-6" role="note">
      <p className="min-w-0 text-[13px] text-muted">
        <strong className="font-semibold text-texto">Em desenvolvimento:</strong> proposta de layout em análise. A versão oficial está em{' '}
        <Link to={escopo === 'estaduais' ? '/indicadores-estaduais' : '/indicadores'} className="font-semibold text-brand underline-offset-2 hover:underline">
          {escopo === 'estaduais' ? 'Indicadores estaduais' : 'Indicadores municipais'}
        </Link>.
      </p>
      <nav aria-label="Indicadores em desenvolvimento" className="inline-flex gap-3">
        {ABAS.map((a) => (
          <Link
            key={a.escopo}
            to={a.path}
            aria-current={a.escopo === escopo ? 'page' : undefined}
            className={`border-b-2 px-0.5 py-1 text-[13px] font-semibold transition-colors ${a.escopo === escopo ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {a.rotulo}
          </Link>
        ))}
      </nav>
    </div>
    {escopo === 'estaduais' ? <IndicadoresEstaduaisDev /> : <IndicadoresMunicipaisDev />}
  </FinancialDataPage>
);

export default IndicadoresDevPage;
