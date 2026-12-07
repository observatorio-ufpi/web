import React, { useEffect, useState } from 'react';
import { FaShareAlt, FaDownload, FaTimes } from 'react-icons/fa';
import { serie } from './ResumoEmTexto';

// "Cartão do município" para compartilhar (WhatsApp, Instagram): uma imagem
// 1080 × 1350 com os números principais do perfil, nas cores do Piauí, com a
// serra e figuras da Serra da Capivara. Desenhado direto no canvas a partir dos
// dados que o perfil já carregou (não depende de html2canvas).

const L = 1080;
const A = 1350;
const C = {
  areia: '#F3E6DE', areiaEscura: '#EBD8CC', terracota: '#8E4A2E', tinta: '#2A2019', texto: '#4A3B30',
  suave: '#7A6A5E', atende: '#2E6E4F', naoAtende: '#A33A2B', branco: '#FFFFFF', petroleo: '#1F5F73',
};
const FONTE = '"Public Sans", system-ui, sans-serif';
const COL_MDE = '% aplicado em MDE';
const COL_FUNDEB = '% aplicado com profissionais da Educação Básica';
const COL_RECEITA = 'Total de Receita Líquida de Impostos';

const pct = (v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const reais = (v) => {
  const a = Math.abs(v);
  const f = (x, c) => x.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  if (a >= 1e9) return `R$ ${f(v / 1e9, 2)} bi`;
  if (a >= 1e6) return `R$ ${f(v / 1e6, 1)} mi`;
  if (a >= 1e3) return `R$ ${f(v / 1e3, 0)} mil`;
  return `R$ ${f(v, 0)}`;
};

// quebra o texto em linhas que cabem na largura
const linhas = (ctx, texto, largura) => {
  const palavras = texto.split(' ');
  const saida = [];
  let atual = '';
  palavras.forEach((p) => {
    const tentativa = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(tentativa).width > largura && atual) { saida.push(atual); atual = p; } else atual = tentativa;
  });
  if (atual) saida.push(atual);
  return saida;
};

const retanguloArredondado = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// figuras rupestres (mesmos traços de common/Rupestre.jsx), em escala
const desenharHumano = (ctx, x, y, escala, abertos = false) => {
  ctx.save();
  ctx.translate(x, y); ctx.scale(escala, escala);
  ctx.fillStyle = C.terracota; ctx.strokeStyle = C.terracota; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(20, 8, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4.2; ctx.stroke(new Path2D('M20 14 L20 34'));
  ctx.lineWidth = 3; ctx.stroke(new Path2D(abertos ? 'M20 19 L9 25 M20 19 L31 25' : 'M20 19 L11 9 M20 19 L29 9'));
  ctx.lineWidth = 3.2; ctx.stroke(new Path2D('M20 34 L12 53 M20 34 L28 53'));
  ctx.restore();
};
const desenharVeado = (ctx, x, y, escala) => {
  ctx.save();
  ctx.translate(x, y); ctx.scale(escala, escala);
  ctx.fillStyle = C.terracota; ctx.strokeStyle = C.terracota; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.ellipse(38, 30, 19, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(64.5, 11, 5.5, 3.4, -18 * Math.PI / 180, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5; ctx.stroke(new Path2D('M53 27 L61 13'));
  ctx.lineWidth = 1.8; ctx.stroke(new Path2D('M62 8 L59 1 M60.5 4 L56.5 2 M66 7.5 L70 1 M68.5 4 L73 3'));
  ctx.lineWidth = 3; ctx.stroke(new Path2D('M24 33 L20 54 M30 35 L29 55 M46 35 L48 55 M52 32 L57 53 M20 27 L13 23'));
  ctx.restore();
};

export const desenharCartao = async (canvas, { nome, codigo, territorio, populacao, secoes }) => {
  if (document.fonts?.ready) await document.fonts.ready;
  canvas.width = L; canvas.height = A;
  const ctx = canvas.getContext('2d');

  // fundo: céu de fim de tarde sobre a areia
  const ceu = ctx.createLinearGradient(0, 0, 0, A);
  ceu.addColorStop(0, '#F6E3D2'); ceu.addColorStop(0.55, C.areia); ceu.addColorStop(1, '#EFD9C6');
  ctx.fillStyle = ceu; ctx.fillRect(0, 0, L, A);

  // serra no pé
  const serra = 'M0 60 V44 L60 41 L95 28 L150 28 L170 36 L240 35 L270 21 L340 20 L360 31 L430 32 L470 42 L560 41 L590 25 L650 24 L668 15 L730 15 L752 28 L820 31 L860 39 L930 38 L960 27 L1010 26 L1030 35 L1110 36 L1150 43 L1200 42 V60 Z';
  ctx.save(); ctx.translate(0, A - 170); ctx.scale(L / 1200, 2.4);
  ctx.fillStyle = C.areiaEscura; ctx.fill(new Path2D(serra));
  ctx.restore();
  ctx.fillStyle = C.areiaEscura; ctx.fillRect(0, A - 26, L, 26);

  const M = 84;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.terracota;
  ctx.font = `700 26px ${FONTE}`;
  ctx.fillText('OPEPI · FINANCIAMENTO DA EDUCAÇÃO', M, 120);

  ctx.fillStyle = C.tinta;
  let tam = 96;
  ctx.font = `800 ${tam}px ${FONTE}`;
  while (ctx.measureText(nome).width > L - 2 * M && tam > 60) { tam -= 4; ctx.font = `800 ${tam}px ${FONTE}`; }
  const linhasNome = linhas(ctx, nome, L - 2 * M).slice(0, 2);
  let y = 120 + 30 + tam;
  linhasNome.forEach((l) => { ctx.fillText(l, M, y); y += tam * 1.05; });

  ctx.fillStyle = C.texto;
  ctx.font = `500 30px ${FONTE}`;
  const sub = [territorio && `Território ${territorio}`, populacao && `${Number(populacao).toLocaleString('pt-BR')} habitantes`].filter(Boolean).join(' · ');
  linhas(ctx, sub, L - 2 * M).forEach((l) => { ctx.fillText(l, M, y); y += 40; });
  y += 30;

  const mde = serie(secoes.constitutionalLimitMde, COL_MDE);
  const fundeb = serie(secoes.expensesBasicEducationFundeb, COL_FUNDEB);
  const receita = serie(secoes.municipalTaxesRevenues, COL_RECEITA);
  const uMde = mde[mde.length - 1];
  const uFundeb = fundeb[fundeb.length - 1];
  const uReceita = receita[receita.length - 1];
  const minFundeb = uFundeb && Number(uFundeb.ano) >= 2021 ? 70 : 60;
  const anosCumpriu = mde.filter((p) => p.v >= 25).length;

  const blocos = [
    uMde && { rotulo: `Aplicado em MDE em ${uMde.ano}`, valor: pct(uMde.v), nota: uMde.v >= 25 ? '✓ cumpriu o mínimo de 25%' : '✗ abaixo do mínimo de 25%', ok: uMde.v >= 25 },
    uFundeb && { rotulo: `Fundeb nos profissionais em ${uFundeb.ano}`, valor: pct(uFundeb.v), nota: uFundeb.v >= minFundeb ? `✓ cumpriu o mínimo de ${minFundeb}%` : `✗ abaixo do mínimo de ${minFundeb}%`, ok: uFundeb.v >= minFundeb },
    mde.length > 1 && { rotulo: `Cumpriu o mínimo em MDE`, valor: `${anosCumpriu} de ${mde.length} anos`, nota: `${mde[0].ano} a ${uMde.ano}`, ok: anosCumpriu === mde.length },
    uReceita && { rotulo: `Receita líquida de impostos em ${uReceita.ano}`, valor: reais(uReceita.v), nota: 'base do mínimo de 25% em MDE', neutro: true },
  ].filter(Boolean);

  const colunas = 2;
  const gap = 28;
  const larg = (L - 2 * M - gap) / colunas;
  const alt = 230;
  blocos.forEach((b, i) => {
    const x = M + (i % colunas) * (larg + gap);
    const yy = y + Math.floor(i / colunas) * (alt + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    retanguloArredondado(ctx, x, yy, larg, alt, 26); ctx.fill();
    ctx.strokeStyle = C.areiaEscura; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.suave; ctx.font = `600 25px ${FONTE}`;
    linhas(ctx, b.rotulo, larg - 56).slice(0, 2).forEach((l, k) => ctx.fillText(l, x + 28, yy + 52 + k * 32));
    ctx.fillStyle = b.neutro ? C.tinta : C.terracota; ctx.font = `800 58px ${FONTE}`;
    let v = 58;
    while (ctx.measureText(b.valor).width > larg - 56 && v > 36) { v -= 2; ctx.font = `800 ${v}px ${FONTE}`; }
    ctx.fillText(b.valor, x + 28, yy + 160);
    ctx.fillStyle = b.neutro ? C.suave : b.ok ? C.atende : C.naoAtende; ctx.font = `600 24px ${FONTE}`;
    ctx.fillText(b.nota, x + 28, yy + 202);
  });
  if (!blocos.length) {
    ctx.fillStyle = C.suave; ctx.font = `500 32px ${FONTE}`;
    ctx.fillText('Sem dados financeiros carregados para este município.', M, y + 40);
  }

  // figuras da Serra da Capivara e rodapé
  desenharHumano(ctx, L - 330, A - 300, 2.2);
  desenharHumano(ctx, L - 255, A - 290, 2.0, true);
  desenharVeado(ctx, L - 190, A - 300, 1.9);
  ctx.fillStyle = C.tinta; ctx.font = `700 28px ${FONTE}`;
  ctx.fillText(`${window.location.host || 'opepi.pi.gov.br'}/municipio/${codigo}`, M, A - 120);
  ctx.fillStyle = C.texto; ctx.font = `500 22px ${FONTE}`;
  ctx.fillText('Fonte: RREO (Anexo 8), SIOPE/FNDE. Valores nominais.', M, A - 82);
  ctx.fillText('Elaboração: Observatório da Política Educacional Piauiense (UFPI).', M, A - 52);
};

const CartaoMunicipio = ({ nome, codigo, territorio, populacao, secoes, pronto }) => {
  const [aberto, setAberto] = useState(false);
  const [imagem, setImagem] = useState(null);
  const [arquivo, setArquivo] = useState(null);

  useEffect(() => {
    if (!aberto) return undefined;
    let vivo = true;
    const canvas = document.createElement('canvas');
    desenharCartao(canvas, { nome, codigo, territorio, populacao, secoes }).then(() => {
      if (!vivo) return;
      setImagem(canvas.toDataURL('image/png'));
      canvas.toBlob((b) => vivo && b && setArquivo(new File([b], `opepi-${codigo}.png`, { type: 'image/png' })));
    });
    return () => { vivo = false; };
  }, [aberto, nome, codigo, territorio, populacao, secoes]);

  useEffect(() => {
    if (!aberto) return undefined;
    const fechar = (e) => e.key === 'Escape' && setAberto(false);
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [aberto]);

  const podeCompartilhar = arquivo && navigator.canShare?.({ files: [arquivo] });
  const compartilhar = async () => {
    try { await navigator.share({ files: [arquivo], title: `${nome} · OPEPI`, text: `Financiamento da educação em ${nome}` }); } catch { /* cancelado */ }
  };

  return (
    <>
      <button
        type="button"
        disabled={!pronto}
        onClick={() => { setImagem(null); setArquivo(null); setAberto(true); }}
        title={pronto ? 'Gerar uma imagem com os números principais' : 'Aguarde os dados carregarem'}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
      >
        <FaShareAlt aria-hidden="true" />
        Cartão para compartilhar
      </button>
      {aberto && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={`Cartão de ${nome}`} onClick={() => setAberto(false)}>
          <div className="flex max-h-full w-full max-w-md flex-col gap-3 overflow-auto rounded-2xl bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-base font-bold text-ink">Cartão de {nome}</p>
              <button type="button" onClick={() => setAberto(false)} className="rounded-full p-2 text-muted hover:bg-areia hover:text-ink" aria-label="Fechar"><FaTimes /></button>
            </div>
            {imagem
              ? <img src={imagem} alt={`Cartão com os números principais de ${nome}`} className="w-full rounded-lg border border-line" />
              : <div className="aspect-[4/5] w-full animate-pulse rounded-lg bg-areia" />}
            <div className="flex flex-wrap gap-2">
              {imagem && (
                <a href={imagem} download={`opepi-${codigo}-${nome.replace(/\s+/g, '_')}.png`} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">
                  <FaDownload aria-hidden="true" /> Baixar imagem
                </a>
              )}
              {podeCompartilhar && (
                <button type="button" onClick={compartilhar} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-line-strong bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-delta">
                  <FaShareAlt aria-hidden="true" /> Compartilhar
                </button>
              )}
            </div>
            <p className="text-xs text-muted">Tamanho 1080 × 1350, bom para WhatsApp e Instagram. Os números são os mesmos do perfil.</p>
          </div>
        </div>
      )}
    </>
  );
};

export default CartaoMunicipio;
