import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { stateTableNames } from '../../../../../services/csvService.jsx';
import StateRevenueTable from './StateRevenueTable.jsx';
import StateFilters from './StateFilters.jsx';
import { useStateData } from '../../../../../hooks/useStateData.jsx';
import { useTheme } from '@mui/material/styles';
import { Typography, Box } from '@mui/material';
import { Select } from '../../../../ui';
import '../../../../../style/RevenueTableContainer.css';
import { Loading } from "../../../../ui";
import EmptyState from '../../../../common/EmptyState';
import { RESUMO_ESTADO } from './stateSummaryConfig';
import PageHeader, { periodoEtiqueta } from '../../../../common/PageHeader';
import SkeletonTabela from '../../../../common/SkeletonTabela';
import { repetirUltimaConsulta } from '../../../../../utils/repetirConsulta';
import AcoesPagina from '../../../../common/AcoesPagina';

// O endereço guarda a consulta (/estado?tabela=tabela7&anoInicial=2015&anoFinal=2025):
// o link copiado reproduz a tela, o "voltar" funciona e a página abre já com a
// Tabela 1 de 2007 a 2025 quando não há nada no endereço.
const ANO_MIN_ESTADO = 2007;
const ANO_MAX_ESTADO = 2025;
const lerAnoEstado = (v, padrao) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= ANO_MIN_ESTADO && n <= ANO_MAX_ESTADO ? n : padrao;
};
export const lerConsultaEstado = (search) => {
  const p = new URLSearchParams(search);
  const tabela = stateTableNames[p.get('tabela')] ? p.get('tabela') : 'tabela1';
  let anoInicial = lerAnoEstado(p.get('anoInicial'), ANO_MIN_ESTADO);
  let anoFinal = lerAnoEstado(p.get('anoFinal'), ANO_MAX_ESTADO);
  if (anoInicial > anoFinal) [anoInicial, anoFinal] = [anoFinal, anoInicial];
  return { tabela, anoInicial, anoFinal };
};
const enderecoEstado = ({ tabela, anoInicial, anoFinal }) => `/estado?tabela=${tabela}&anoInicial=${anoInicial}&anoFinal=${anoFinal}`;

const StateRevenueTableContainer = () => {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const inicial = useMemo(() => lerConsultaEstado(location.search), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [selectedTable, setSelectedTable] = useState(inicial.tabela);
  const [startYear, setStartYear] = useState(inicial.anoInicial);
  const [endYear, setEndYear] = useState(inicial.anoFinal);
  const [hasInitialLoad, setHasInitialLoad] = useState(false);
  const [tableTitle, setTableTitle] = useState('');

  // Usar o hook personalizado para gerenciar os dados (sem autoLoad)
  const { csvData, loading, error, refetch } = useStateData(selectedTable, startYear, endYear, false);

  const handleTableChange = (tableValue) => {
    setSelectedTable(tableValue);
    // Resetar dados e estado quando mudar de tabela
    setHasInitialLoad(false);
  };

  const handleStartYearChange = (year) => {
    setStartYear(year);
    // Não resetar hasInitialLoad quando apenas o ano mudar
  };

  const handleEndYearChange = (year) => {
    setEndYear(year);
    // Não resetar hasInitialLoad quando apenas o ano mudar
  };

  const handleFilter = () => {
    setHasInitialLoad(true);
    const yearDisplay = startYear === endYear ? startYear : `${startYear}-${endYear}`;
    const tableName = stateTableNames[selectedTable];
    setTableTitle(`${tableName} (${yearDisplay})`);
    refetch(selectedTable);
  };

  // O endereço manda: a cada mudança (link aberto, "Mostrar", voltar) carrega a consulta dele
  useEffect(() => {
    const c = lerConsultaEstado(location.search);
    if (!location.search) {
      navigate(enderecoEstado(c), { replace: true });
      return;
    }
    setSelectedTable(c.tabela);
    setStartYear(c.anoInicial);
    setEndYear(c.anoFinal);
    setHasInitialLoad(true);
    setTableTitle(`${stateTableNames[c.tabela]} (${c.anoInicial === c.anoFinal ? c.anoInicial : `${c.anoInicial}-${c.anoFinal}`})`);
    refetch(c.tabela);
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Mostrar" da lateral: grava a consulta no endereço (o efeito acima carrega)
  useEffect(() => {
    const handleApplyFilters = (event) => {
      const d = event.detail || {};
      navigate(enderecoEstado({
        tabela: stateTableNames[d.stateTableType] ? d.stateTableType : selectedTable,
        anoInicial: lerAnoEstado(d.anoInicial, ANO_MIN_ESTADO),
        anoFinal: lerAnoEstado(d.anoFinal, ANO_MAX_ESTADO),
      }));
    };
    window.addEventListener('applyFinancialFilters', handleApplyFilters);
    return () => window.removeEventListener('applyFinancialFilters', handleApplyFilters);
  }, [navigate, selectedTable]);

  return (
    <div className='app-container'>

      {/* Área de dados - sempre visível */}
      <div className="data-section">
        {loading && <SkeletonTabela />}

        {!loading && error && (
          <EmptyState erro titulo="Não foi possível carregar os dados" texto="Pode ser uma instabilidade na conexão ou no servidor." onTentarDeNovo={repetirUltimaConsulta} />
        )}

        {!loading && !error && !csvData && !hasInitialLoad && (
          <EmptyState titulo="Monte sua consulta" texto={'Escolha os filtros na lateral e clique em "Mostrar".'} />
        )}

        {!loading && !error && !csvData && hasInitialLoad && (
          <EmptyState titulo="Nenhum dado encontrado" texto="Tente outro período ou outro filtro." />
        )}

        {!loading && !error && csvData && (
          <>
            {tableTitle && (
              <PageHeader
                caminho="Dados financeiros  ›  Estado"
                titulo={stateTableNames[selectedTable]}
                etiquetas={['Piauí', periodoEtiqueta(startYear, endYear)]}
                acoes={<AcoesPagina ficha="estado" tituloFicha={stateTableNames[selectedTable]} citacao={`${stateTableNames[selectedTable]}: ${periodoEtiqueta(startYear, endYear)}`} />}
              />
            )}
            <div className='table-container'>
              <StateRevenueTable 
                csvData={csvData} 
                tableName={stateTableNames[selectedTable]}
                startYear={startYear}
                endYear={endYear}
                enableMonetaryCorrection={true}
                resumo={RESUMO_ESTADO[selectedTable]}
              />
            </div>

          </>
        )}
      </div>
    </div>
  );
};

export default StateRevenueTableContainer; 
