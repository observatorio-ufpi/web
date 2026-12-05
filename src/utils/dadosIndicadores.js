// Leitura das respostas da API de indicadores municipais (usada pelo painel de
// /indicadores e pela página-história).

// número do item: "valor", "porcentagem" ou, nos períodos antigos, o último campo numérico
export const numeroDoItem = (item) => {
  if (typeof item?.valor === 'number') return item.valor;
  if (typeof item?.porcentagem === 'number') return item.porcentagem;
  const nums = Object.entries(item || {}).filter(([k, v]) => k !== 'id' && !/Id$/.test(k) && typeof v === 'number').map(([, v]) => v);
  return nums.length ? nums[nums.length - 1] : undefined;
};

// resposta da API -> { codigo: { ano: valor } }, só no período (alguns endpoints ignoram o filtro de ano)
export const porMunicipio = (resp, tipos, ano0, ano1, ignorarZero = false) => {
  const saida = {};
  Object.entries(resp?.data || {}).forEach(([cod, periodos]) => {
    if (!periodos || typeof periodos !== 'object') return;
    Object.values(periodos).forEach((regs) => {
      (Array.isArray(regs) ? regs : []).forEach((reg) => {
        const ano = Number(reg.ano);
        if (!(ano >= ano0 && ano <= ano1)) return;
        const itens = Object.values(reg).filter(Array.isArray).flat();
        const item = tipos?.length ? itens.find((i) => tipos.includes(i.tipo)) : itens.find((i) => typeof numeroDoItem(i) === 'number');
        const v = numeroDoItem(item);
        if (typeof v === 'number' && Number.isFinite(v) && !(ignorarZero && v === 0)) {
          (saida[String(cod).slice(0, 6)] ||= {})[ano] = v;
        }
      });
    });
  });
  return saida;
};
