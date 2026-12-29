// Anos cobertos pelos dados financeiros municipais (RREO, Anexo 8, 6º bimestre).
// Ao carregar um ano novo no banco, atualize aqui: perfis, ranking, comparação,
// busca e links passam a oferecer o ano novo. (O seletor de anos das tabelas fica
// em components/helpers/TableFilters.jsx e FinancialCategorySidebar.jsx.)
export const ANO_INICIAL_RREO = 2007;

// 2025 carregado para os 224 municípios em 01/12/2026.
export const ANO_FINAL_RREO_MUNICIPAL = 2025;

// Ano aberto por padrão nas telas com "todos os municípios num ano" (tabelas sem
// município, ranking, comparação, atalhos da busca). Ao carregar um ano novo só de
// parte dos municípios, deixe aqui o último ano completo até a carga terminar.
export const ANO_PADRAO_MUNICIPAL = ANO_FINAL_RREO_MUNICIPAL;
