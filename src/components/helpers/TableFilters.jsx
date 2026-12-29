import { Button, Collapse, Box, Typography } from '@mui/material';
import { ExpandMore, ExpandLess } from '@mui/icons-material';
import React, { useEffect, useState, useMemo } from 'react';
import { Select } from '../ui';
import YearRangeFilter from './YearRangeFilter';
import { FaixaPopulacional, municipios, Regioes } from '../../utils/municipios.mapping';
import { MOTIVO_MUNICIPIO_SELECIONADO } from '../ui/Select';
import {
  opcoesIndicadorEstadual as stateIndicatorTypeOptions,
  opcoesSubindicadorEstadual as stateSubIndicatorOptions,
  opcoesIndicadorMunicipal as municipalIndicatorTypeOptions,
  opcoesSubindicadorMunicipal as municipalSubIndicatorOptions,
} from '../../utils/opcoesIndicadores';

const findMunicipioCodigo = (nomeMunicipio) => {
  return Object.keys(municipios).find(
    codigo => municipios[codigo].nomeMunicipio === nomeMunicipio
  );
};

// Opções de tipos de tabela para dados municipais
// `descricao` é um resumo em linguagem simples, mostrado embaixo de cada
// opção no menu — os rótulos técnicos ficam, mas quem não é da área
// não precisa adivinhar o que cada um significa.
const tableTypeOptions = [
  { value: 'ownRevenues', label: 'Receita de impostos próprios', descricao: 'Quanto o município arrecadou com seus próprios impostos (IPTU, ISS, ITBI, IRRF).' },
  { value: 'constitutionalTransfersRevenue', label: 'Receita de transferências constitucionais e legais', descricao: 'Repasses que o município recebe do estado e da União (FPM, ICMS, IPVA, ITR).' },
  { value: 'municipalTaxesRevenues', label: 'Receita Líquida de Impostos do Município', descricao: 'Soma dos impostos próprios com os repasses, já descontado o que vai para o Fundeb.' },
  { value: 'additionalEducationRevenue', label: 'Receitas adicionais da educação nos municípios.', descricao: 'Outros recursos específicos para educação, como salário-educação e transferências do FNDE (PDDE, PNAE, PNATE).' },
  { value: 'municipalFundebFundefComposition', label: 'Composição do Fundeb nos municípios', descricao: 'Como o Fundeb é formado e quanto volta para o município.' },
  { value: 'complementationFundebFundef', label: 'Composição da complementação do Fundeb', descricao: 'Quanto a União complementa o Fundeb deste município (VAAF, VAAT, VAAR).' },
  { value: 'constitutionalLimitMde', label: 'Aplicação do mínimo constitucional em MDE pelos municípios.', descricao: 'Se o município está aplicando o mínimo de 25% exigido em Manutenção e Desenvolvimento do Ensino.' },
  { value: 'expensesBasicEducationFundeb', label: 'Despesas com profissionais da educação básica custeadas pelo Fundeb.', descricao: 'Quanto do Fundeb foi gasto com professores e outros profissionais da educação básica.' },
  { value: 'areasActivityExpense', label: 'Despesas em MDE por área de atuação', descricao: 'Gasto em educação dividido por etapa de ensino (creche, pré-escola, fundamental etc.).' },
  { value: 'basicEducationMinimalPotential', label: 'Receita Potencial Mínima vinculada à Educação Básica (RPEB)', descricao: 'Estimativa do mínimo de recursos disponíveis para a educação básica: impostos, Fundeb, salário-educação e programas do FNDE.' },
  { value: 'complementaryProtocol', label: 'Protocolo Complementar', descricao: 'Indicadores extras de aplicação mínima em MDE e do VAAT aplicado na educação infantil.' },
];


// Opções de tipos de tabela para dados estaduais
const stateTableTypeOptions = [
  { value: 'tabela1', label: 'Receita bruta de impostos próprios do Piauí', descricao: 'Quanto o Estado arrecadou com seus próprios impostos (ICMS, IPVA, ITCD, IRRF), antes de repassar a parte dos municípios.' },
  { value: 'tabela2', label: 'Receita líquida de impostos próprios do Piauí', descricao: 'Impostos próprios do Estado depois de descontar a parte repassada aos municípios (25% do ICMS e 50% do IPVA).' },
  { value: 'tabela3', label: 'Receita bruta de transferências constitucionais', descricao: 'Repasses que o Estado recebe da União (FPE, IPI-Exportação, IOF-Ouro e compensações), antes das deduções.' },
  { value: 'tabela4', label: 'Receita líquida de transferências constitucionais', descricao: 'Repasses da União ao Estado depois de descontar a parte que vai para os municípios.' },
  { value: 'tabela5', label: 'Receita líquida resultante de impostos e transferências', descricao: 'Soma das receitas líquidas de impostos e de transferências: a base usada para calcular o mínimo de 25% em MDE.' },
  { value: 'tabela6', label: 'Receitas adicionais para financiamento do ensino', descricao: 'Recursos para a educação além dos impostos: salário-educação, programas do FNDE (PDDE, PNAE, PNATE), convênios, royalties.' },
  { value: 'tabela7', label: 'Composição do Fundeb no Piauí', descricao: 'Quanto o Estado envia ao Fundeb, quanto recebe de volta e o saldo dessa redistribuição.' },
  { value: 'tabela8', label: 'Composição da complementação do Fundeb', descricao: 'Quanto a União complementa o Fundeb no Estado, por modalidade (VAAF, VAAT, VAAR).' },
  { value: 'tabela9', label: 'Limite constitucional em MDE no Piauí', descricao: 'Se o Estado aplica o mínimo de 25% da receita de impostos em Manutenção e Desenvolvimento do Ensino.' },
  { value: 'tabela10', label: 'Despesas com profissionais da educação básica (Fundeb)', descricao: 'Quanto do Fundeb foi gasto com professores e demais profissionais da educação básica.' },
  { value: 'tabela11', label: 'Despesas em MDE por área de atuação', descricao: 'Gasto em educação dividido por etapa e área (ensino fundamental, médio, transporte escolar etc.).' },
  { value: 'tabela12', label: 'Receita Potencial Mínima vinculada à Educação Básica (RPEB)', descricao: 'Estimativa do mínimo de recursos disponíveis para a educação básica: impostos, Fundeb, salário-educação e programas do FNDE.' },
  { value: 'tabela13', label: 'Protocolo Complementar', descricao: 'Aplicação do VAAT, despesas com pessoal ativo e inativo, despesas de capital e recursos de MDE fora do Fundeb.' },
];

const FilterComponent = ({
  onFilterChange,
  selectedMunicipio,
  territorioDeDesenvolvimentoMunicipio,
  faixaPopulacionalMunicipio,
  aglomeradoMunicipio,
  gerenciaRegionalMunicipio,
  anoInicial,
  anoFinal,
  filtersExpanded = false,
  showTableTypeFilter = false,
  showStateTableTypeFilter = false,
  showStateIndicatorTypeFilter = false,
  showMunicipalIndicatorTypeFilter = false,
  selectedTableType = 'ownRevenues',
  selectedStateTableType = 'tabela1',
  selectedStateIndicatorType = 'financasPublicas',
  selectedStateSubIndicatorType = 'receitasImpostosProprios',
  selectedMunicipalIndicatorType = 'financasPublicas',
  selectedMunicipalSubIndicatorType = 'composicaoReceitas',
  showMunicipioFilters = true,
}) => {
  // Referência para o portal dos menus dropdown
  const menuPortalTarget = typeof document !== 'undefined' ? document.body : null;

  const [filters, setFilters] = useState({
    nomeMunicipio: selectedMunicipio || '',
    territorioDeDesenvolvimentoMunicipio: territorioDeDesenvolvimentoMunicipio || '',
    faixaPopulacionalMunicipio: faixaPopulacionalMunicipio || '',
    aglomeradoMunicipio: aglomeradoMunicipio || '',
    gerenciaRegionalMunicipio: gerenciaRegionalMunicipio || '',
    // Vem das props quando a sidebar abre a partir de um link com filtros na URL
    anoInicial: anoInicial || 2007,
    anoFinal: anoFinal || 2025,
  });

  // Converter os valores recebidos para o formato do react-select
  const [selectedMunicipioState, setSelectedMunicipio] = useState(
    selectedMunicipio ?
      {
        value: selectedMunicipio, // selectedMunicipio já é o código agora
        label: municipios[selectedMunicipio]?.nomeMunicipio || selectedMunicipio
      } :
      null
  );
  const [territorioState, setTerritorioDeDesenvolvimentoMunicipio] = useState(
    territorioDeDesenvolvimentoMunicipio ? { value: territorioDeDesenvolvimentoMunicipio, label: Regioes[territorioDeDesenvolvimentoMunicipio] } : null
  );
  const [faixaState, setFaixaPopulacionalMunicipio] = useState(
    faixaPopulacionalMunicipio ? { value: faixaPopulacionalMunicipio, label: FaixaPopulacional[faixaPopulacionalMunicipio] } : null
  );
  const [aglomeradoState, setAglomeradoMunicipio] = useState(
    aglomeradoMunicipio && aglomeradoMunicipio !== 'undefined' ? { value: aglomeradoMunicipio, label: `AG ${aglomeradoMunicipio}` } : null
  );
  const [gerenciaState, setGerenciaRegionalMunicipio] = useState(
    gerenciaRegionalMunicipio && gerenciaRegionalMunicipio !== 'undefined' ? { value: gerenciaRegionalMunicipio, label: `${gerenciaRegionalMunicipio}ª GRE` } : null
  );

  // Estado para o tipo de tabela (municipal)
  const [tableTypeState, setTableTypeState] = useState(
    selectedTableType ? 
      tableTypeOptions.find(opt => opt.value === selectedTableType) || tableTypeOptions[0]
      : tableTypeOptions[0]
  );

  // Estado para o tipo de tabela (estadual)
  const [stateTableTypeState, setStateTableTypeState] = useState(
    selectedStateTableType ? 
      stateTableTypeOptions.find(opt => opt.value === selectedStateTableType) || stateTableTypeOptions[0]
      : stateTableTypeOptions[0]
  );

  // Estado para o tipo de indicador (estadual)
  const [stateIndicatorTypeState, setStateIndicatorTypeState] = useState(
    selectedStateIndicatorType ?
      stateIndicatorTypeOptions.find(opt => opt.value === selectedStateIndicatorType) || stateIndicatorTypeOptions[0]
      : stateIndicatorTypeOptions[0]
  );

  const getInitialStateSubIndicator = () => {
    const indicatorType = selectedStateIndicatorType || 'financasPublicas';
    const subOptions = stateSubIndicatorOptions[indicatorType] || stateSubIndicatorOptions.financasPublicas;
    if (selectedStateSubIndicatorType) {
      return subOptions.find(opt => opt.value === selectedStateSubIndicatorType) || subOptions[0];
    }
    return subOptions[0];
  };
  const [stateSubIndicatorState, setStateSubIndicatorState] = useState(getInitialStateSubIndicator);

  // Estado para o tipo de indicador (municipal)
  const [municipalIndicatorTypeState, setMunicipalIndicatorTypeState] = useState(
    selectedMunicipalIndicatorType ? 
      municipalIndicatorTypeOptions.find(opt => opt.value === selectedMunicipalIndicatorType) || municipalIndicatorTypeOptions[0]
      : municipalIndicatorTypeOptions[0]
  );

  // Estado para o subindicador (municipal)
  const getInitialSubIndicator = () => {
    const indicatorType = selectedMunicipalIndicatorType || 'financasPublicas';
    const subOptions = municipalSubIndicatorOptions[indicatorType] || [];
    if (selectedMunicipalSubIndicatorType) {
      return subOptions.find(opt => opt.value === selectedMunicipalSubIndicatorType) || subOptions[0];
    }
    return subOptions[0] || null;
  };
  const [municipalSubIndicatorState, setMunicipalSubIndicatorState] = useState(getInitialSubIndicator());

  // O indicador pode mudar por fora da lateral (link, "voltar" do navegador): acompanha
  useEffect(() => {
    setMunicipalIndicatorTypeState(municipalIndicatorTypeOptions.find((o) => o.value === selectedMunicipalIndicatorType) || municipalIndicatorTypeOptions[0]);
    setMunicipalSubIndicatorState(getInitialSubIndicator());
  }, [selectedMunicipalIndicatorType, selectedMunicipalSubIndicatorType]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setStateIndicatorTypeState(stateIndicatorTypeOptions.find((o) => o.value === selectedStateIndicatorType) || stateIndicatorTypeOptions[0]);
    setStateSubIndicatorState(getInitialStateSubIndicator());
  }, [selectedStateIndicatorType, selectedStateSubIndicatorType]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lógica de filtros dependentes - baseado nos filtros de localização
  const baseFilteredMunicipios = useMemo(() => {
    const territorioLabel = territorioState ? Regioes[territorioState.value] : null;
    const faixaLabel = faixaState ? FaixaPopulacional[faixaState.value] : null;

    return Object.values(municipios).filter((m) => {
      if (territorioLabel && m.territorioDesenvolvimento !== territorioLabel) return false;
      if (faixaLabel && m.faixaPopulacional !== faixaLabel) return false;
      if (aglomeradoState && String(m.aglomerado) !== String(aglomeradoState.value)) return false;
      if (gerenciaState) {
        const gerencias = String(m.gerencia).split(',').map((g) => g.trim());
        if (!gerencias.includes(String(gerenciaState.value))) return false;
      }
      return true;
    });
  }, [territorioState, faixaState, aglomeradoState, gerenciaState]);

  // Desabilitar outros filtros quando município específico é selecionado
  const otherLocalityDisabled = !!selectedMunicipioState;

  // Opções filtradas baseadas nos filtros de localização
  const filteredMunicipioOptions = useMemo(() => {
    return Object.entries(municipios)
      .filter(([, m]) => baseFilteredMunicipios.includes(m))
      .map(([key, { nomeMunicipio }]) => ({ value: key, label: nomeMunicipio }));
  }, [baseFilteredMunicipios]);

  const filteredTerritorioOptions = useMemo(() => {
    const uniqueLabels = [...new Set(baseFilteredMunicipios.map((m) => m.territorioDesenvolvimento).filter(Boolean))];
    return Object.entries(Regioes)
      .filter(([, label]) => uniqueLabels.includes(label))
      .map(([id, label]) => ({ value: id, label }));
  }, [baseFilteredMunicipios]);

  const filteredFaixaPopulacionalOptions = useMemo(() => {
    const uniqueLabels = [...new Set(baseFilteredMunicipios.map((m) => m.faixaPopulacional).filter(Boolean))];
    return Object.entries(FaixaPopulacional)
      .filter(([, label]) => uniqueLabels.includes(label))
      .map(([id, label]) => ({ value: id, label }));
  }, [baseFilteredMunicipios]);

  const filteredAglomeradoOptions = useMemo(() => {
    return [...new Set(baseFilteredMunicipios.map((m) => m.aglomerado).filter((a) => a && a !== 'undefined'))]
      .sort((a, b) => Number(a) - Number(b))
      .map((a) => ({ value: a, label: `AG ${a}` }));
  }, [baseFilteredMunicipios]);

  const filteredGerenciaOptions = useMemo(() => {
    return [...new Set(
      baseFilteredMunicipios
        .map((m) => m.gerencia)
        .filter((g) => g && g !== 'undefined')
        .flatMap((g) => (g.includes(',') ? g.split(',').map((x) => x.trim()) : [g]))
    )]
      .sort((a, b) => Number(a) - Number(b))
      .map((g) => ({ value: g, label: `${g}ª GRE` }));
  }, [baseFilteredMunicipios]);

  // Função para limpar filtros inválidos quando as opções mudam
  const useClearInvalidFilter = (value, setter, options) => {
    useEffect(() => {
      if (value && options.length > 0) {
        const exists = options.some((opt) => opt.value === value);
        if (!exists) {
          setter(null);
        }
      }
    }, [value, setter, options]);
  };

  // Aplicar limpeza de filtros inválidos
  useClearInvalidFilter(selectedMunicipioState?.value, setSelectedMunicipio, filteredMunicipioOptions);
  useClearInvalidFilter(territorioState?.value, setTerritorioDeDesenvolvimentoMunicipio, filteredTerritorioOptions);
  useClearInvalidFilter(faixaState?.value, setFaixaPopulacionalMunicipio, filteredFaixaPopulacionalOptions);
  useClearInvalidFilter(aglomeradoState?.value, setAglomeradoMunicipio, filteredAglomeradoOptions);
  useClearInvalidFilter(gerenciaState?.value, setGerenciaRegionalMunicipio, filteredGerenciaOptions);

  // Limpar filtros de localização quando um município específico é selecionado
  useEffect(() => {
    if (selectedMunicipioState) {
      setTerritorioDeDesenvolvimentoMunicipio(null);
      setFaixaPopulacionalMunicipio(null);
      setAglomeradoMunicipio(null);
      setGerenciaRegionalMunicipio(null);
    }
  }, [selectedMunicipioState]);

  useEffect(() => {
    setSelectedMunicipio(
      selectedMunicipio ?
        {
          value: selectedMunicipio, // selectedMunicipio já é o código agora
          label: municipios[selectedMunicipio]?.nomeMunicipio || selectedMunicipio
        } :
        null
    );
    setTerritorioDeDesenvolvimentoMunicipio(territorioDeDesenvolvimentoMunicipio ? { value: territorioDeDesenvolvimentoMunicipio, label: Regioes[territorioDeDesenvolvimentoMunicipio] } : null);
    setFaixaPopulacionalMunicipio(faixaPopulacionalMunicipio ? { value: faixaPopulacionalMunicipio, label: FaixaPopulacional[faixaPopulacionalMunicipio] } : null);
    setAglomeradoMunicipio(aglomeradoMunicipio && aglomeradoMunicipio !== 'undefined' ? { value: aglomeradoMunicipio, label: `AG ${aglomeradoMunicipio}` } : null);
    setGerenciaRegionalMunicipio(gerenciaRegionalMunicipio && gerenciaRegionalMunicipio !== 'undefined' ? { value: gerenciaRegionalMunicipio, label: `${gerenciaRegionalMunicipio}ª GRE` } : null);
  }, [selectedMunicipio, territorioDeDesenvolvimentoMunicipio, faixaPopulacionalMunicipio, aglomeradoMunicipio, gerenciaRegionalMunicipio, anoInicial, anoFinal]);

  const handleSearch = () => {
    onFilterChange({
      codigoMunicipio: selectedMunicipioState ? selectedMunicipioState.value : null,
      nomeMunicipio: selectedMunicipioState ? selectedMunicipioState.label : null,
      territorioDeDesenvolvimentoMunicipio: territorioState ? territorioState.value : null,
      faixaPopulacionalMunicipio: faixaState ? faixaState.value : null,
      aglomeradoMunicipio: aglomeradoState ? aglomeradoState.value : null,
      gerenciaRegionalMunicipio: gerenciaState ? gerenciaState.value : null,
      anoInicial: filters.anoInicial,
      anoFinal: filters.anoFinal,
      tableType: tableTypeState ? tableTypeState.value : 'ownRevenues',
      stateTableType: stateTableTypeState ? stateTableTypeState.value : 'tabela1',
      stateIndicatorType: stateIndicatorTypeState ? stateIndicatorTypeState.value : 'financasPublicas',
      stateSubIndicatorType: stateSubIndicatorState ? stateSubIndicatorState.value : 'receitasImpostosProprios',
      municipalIndicatorType: municipalIndicatorTypeState ? municipalIndicatorTypeState.value : 'financasPublicas',
      municipalSubIndicatorType: municipalSubIndicatorState ? municipalSubIndicatorState.value : 'composicaoReceitas',
      loading: true,
    });
  };

  const handleClearFilters = () => {
    setSelectedMunicipio(null);
    setTerritorioDeDesenvolvimentoMunicipio(null);
    setFaixaPopulacionalMunicipio(null);
    setAglomeradoMunicipio(null);
    setGerenciaRegionalMunicipio(null);
    setFilters({...filters, anoInicial: 2007, anoFinal: 2025});
    setTableTypeState(tableTypeOptions[0]); // Reset para o primeiro tipo (ownRevenues)
    setStateTableTypeState(stateTableTypeOptions[0]); // Reset para o primeiro tipo estadual (tabela1)
    setStateIndicatorTypeState(stateIndicatorTypeOptions[0]);
    setStateSubIndicatorState(stateSubIndicatorOptions.financasPublicas[0]);
    setMunicipalIndicatorTypeState(municipalIndicatorTypeOptions[0]); // Reset para o primeiro tipo de indicador municipal
    setMunicipalSubIndicatorState(municipalSubIndicatorOptions['financasPublicas'][0]); // Reset para o primeiro subindicador
    
    onFilterChange({
      codigoMunicipio: null,
      nomeMunicipio: null,
      territorioDeDesenvolvimentoMunicipio: null,
      faixaPopulacionalMunicipio: null,
      aglomeradoMunicipio: null,
      gerenciaRegionalMunicipio: null,
      anoInicial: 2007,
      anoFinal: 2025,
      tableType: 'ownRevenues',
      stateTableType: 'tabela1',
      stateIndicatorType: 'financasPublicas',
      stateSubIndicatorType: 'receitasImpostosProprios',
      municipalIndicatorType: 'financasPublicas',
      municipalSubIndicatorType: 'composicaoReceitas',
      loading: false,
    });
  };



  return (
    <div className="flex flex-col gap-2 p-0 m-0 w-full">
      {/* Header de Filtros */}
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Consulta</h3>
      </div>

      {/* Filtros recolhíveis */}
      <div className="flex flex-col gap-2 w-full">
        {/* Tipo de Dados Municipal - Exibido apenas quando showTableTypeFilter é true */}
        {showTableTypeFilter && (
          <div className="w-full">
            <label className="block text-xs font-medium text-gray-600 mb-0.5">Tipo de dado</label>
            <Select
              value={tableTypeState}
              onChange={setTableTypeState}
              options={tableTypeOptions}
              placeholder="Selecione o tipo..."
              size="xs"
            />
          </div>
        )}

        {/* Tipo de Dados Estadual - Exibido apenas quando showStateTableTypeFilter é true */}
        {showStateTableTypeFilter && (
          <div className="w-full">
            <label className="block text-xs font-medium text-gray-600 mb-0.5">Tipo de Dados</label>
            <Select
              value={stateTableTypeState}
              onChange={setStateTableTypeState}
              options={stateTableTypeOptions}
              placeholder="Selecione o tipo..."
              size="xs"
            />
          </div>
        )}

        {/* Indicador e subindicador estaduais, no mesmo modelo dos municipais */}
        {showStateIndicatorTypeFilter && (
          <div className="w-full">
            <label className="block text-xs font-medium text-gray-600 mb-0.5">Indicador</label>
            <Select
              value={stateIndicatorTypeState}
              onChange={(newValue) => {
                setStateIndicatorTypeState(newValue);
                const subOptions = stateSubIndicatorOptions[newValue?.value] || [];
                setStateSubIndicatorState(subOptions[0] || null);
              }}
              options={stateIndicatorTypeOptions}
              placeholder="Selecione o indicador..."
              size="xs"
            />
          </div>
        )}

        {showStateIndicatorTypeFilter && stateIndicatorTypeState && (
          <div className="w-full">
            <label className="block text-xs font-medium text-gray-600 mb-0.5">Subindicador</label>
            <Select
              value={stateSubIndicatorState}
              onChange={setStateSubIndicatorState}
              options={stateSubIndicatorOptions[stateIndicatorTypeState.value] || []}
              placeholder="Selecione o subindicador..."
              size="xs"
            />
          </div>
        )}

        {/* Tipo de Indicador Municipal - Exibido apenas quando showMunicipalIndicatorTypeFilter é true */}
        {showMunicipalIndicatorTypeFilter && (
          <div className="w-full">
            <label className="block text-xs font-medium text-gray-600 mb-0.5">Indicador</label>
            <Select
              value={municipalIndicatorTypeState}
              onChange={(newValue) => {
                setMunicipalIndicatorTypeState(newValue);
                // Resetar subindicador quando mudar o indicador
                const subOptions = municipalSubIndicatorOptions[newValue?.value] || [];
                setMunicipalSubIndicatorState(subOptions[0] || null);
              }}
              options={municipalIndicatorTypeOptions}
              placeholder="Selecione o indicador..."
              size="xs"
            />
          </div>
        )}

        {/* Subindicador Municipal - Exibido apenas quando showMunicipalIndicatorTypeFilter é true */}
        {showMunicipalIndicatorTypeFilter && municipalIndicatorTypeState && (
          <div className="w-full">
            <label className="block text-xs font-medium text-gray-600 mb-0.5">Subindicador</label>
            <Select
              value={municipalSubIndicatorState}
              onChange={setMunicipalSubIndicatorState}
              options={municipalSubIndicatorOptions[municipalIndicatorTypeState.value] || []}
              placeholder="Selecione o subindicador..."
              size="xs"
            />
          </div>
        )}

        {/* Filtros de Município - Exibidos apenas quando showMunicipioFilters é true */}
        {showMunicipioFilters && (
          <>
            {/* Município - Sempre visível */}
            <div className="w-full">
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Município</label>
              <Select
                value={selectedMunicipioState}
                onChange={setSelectedMunicipio}
                options={filteredMunicipioOptions}
                placeholder="Selecione..."
                size="xs"
                isClearable
              />
            </div>

            {/* Collapser para filtros de localização */}
            <Collapse in={filtersExpanded} timeout="auto" unmountOnExit>
              <div className="flex flex-col gap-2 w-full border-t border-line pt-3">
                {/* Território */}
                <div className="w-full">
                  <label className="block text-xs font-medium text-gray-600 mb-0.5">Território</label>
                  <Select
                        value={territorioState}
                        onChange={setTerritorioDeDesenvolvimentoMunicipio}
                        options={filteredTerritorioOptions}
                        placeholder="Selecione..."
                        size="xs"
                        isClearable
                        disabled={otherLocalityDisabled}
                        disabledReason={MOTIVO_MUNICIPIO_SELECIONADO}
                      />
                </div>

                {/* Faixa Populacional */}
                <div className="w-full">
                  <label className="block text-xs font-medium text-gray-600 mb-0.5">Faixa populacional</label>
                  <Select
                        value={faixaState}
                        onChange={setFaixaPopulacionalMunicipio}
                        options={filteredFaixaPopulacionalOptions}
                        placeholder="Selecione..."
                        size="xs"
                        isClearable
                        disabled={otherLocalityDisabled}
                        disabledReason={MOTIVO_MUNICIPIO_SELECIONADO}
                      />
                </div>

                {/* Aglomerado e Gerência em linha */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-0.5">Aglomerado</label>
                    <Select
                          value={aglomeradoState}
                          onChange={setAglomeradoMunicipio}
                          options={filteredAglomeradoOptions}
                          placeholder="AG"
                          fullWidth
                          size="xxs"
                          isClearable
                          disabled={otherLocalityDisabled}
                          disabledReason={MOTIVO_MUNICIPIO_SELECIONADO}
                        />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-0.5">Gerência</label>
                    <Select
                          value={gerenciaState}
                          onChange={setGerenciaRegionalMunicipio}
                          options={filteredGerenciaOptions}
                          placeholder="GRE"
                          fullWidth
                          size="xxs"
                          isSearchable={false}
                          isClearable
                          disabled={otherLocalityDisabled}
                          disabledReason={MOTIVO_MUNICIPIO_SELECIONADO}
                        />
                  </div>
                </div>
              </div>
            </Collapse>
          </>
        )}

        {/* Período */}
        <div className="w-full border-t border-line pt-3">
          <label className="block text-xs font-medium text-gray-600 mb-1">Período</label>
          <YearRangeFilter
            startYear={filters.anoInicial}
            endYear={filters.anoFinal}
            onStartYearChange={(year) => setFilters({...filters, anoInicial: year})}
            onEndYearChange={(year) => setFilters({...filters, anoFinal: year})}
            minYear={2007}
            maxYear={2025}
          />
        </div>

        {/* Botões — fixos no rodapé da sidebar enquanto os filtros estão na tela,
            pra não precisar rolar até o fim (principalmente no celular) */}
        <div
          className="flex gap-2 w-full pt-3 pb-3 border-t border-line sticky bottom-0 z-10"
          style={{ backgroundColor: '#FFFFFF' }}
        >
          <Button
            variant="contained"
            onClick={handleSearch}
            data-tour="mostrar"
            fullWidth
            size="small"
            sx={{ fontSize: '0.875rem' }}
          >
            Mostrar
          </Button>
          <Button
            variant="text"
            onClick={handleClearFilters}
            size="small"
            sx={{ fontSize: '0.8125rem', px: 2 }}
          >
            Limpar
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FilterComponent;
