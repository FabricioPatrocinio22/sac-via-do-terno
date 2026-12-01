export interface ExportSacExcelOptions {
  tickets: any[];
  surveys?: any[];
  periodoLabel?: string;
  fileNamePrefix?: string;
}

const WINE_HEADER_ARGB = "FF7A1228";
const WINE_SUBHEADER_ARGB = "FFF5EAEC";
const ZEBRA_ARGB = "FFFAF9F7";
const TOTAL_BG_ARGB = "FFF3F4F6";
const BORDER_COLOR_ARGB = "FFE2E8F0";

function toExcelDate(val?: string | Date | null): Date | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

function daysBetween(a?: string | null, b?: string | null): number {
  if (!a || !b) return 0;
  const da = new Date(a).getTime();
  const db = new Date(b).getTime();
  if (Number.isNaN(da) || Number.isNaN(db)) return 0;
  return Math.max(0, Math.round((db - da) / 86400000));
}

function classifyNps(nota: number | null | undefined): string {
  if (nota === null || nota === undefined) return "Aguardando";
  if (nota >= 9) return "Promotor (9-10)";
  if (nota >= 7) return "Neutro (7-8)";
  return "Detrator (0-6)";
}

function styleHeaderRow(row: any) {
  row.height = 26;
  row.eachCell((cell: any) => {
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: WINE_HEADER_ARGB } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: WINE_HEADER_ARGB } },
      bottom: { style: "medium", color: { argb: "FF4A0A18" } },
      left: { style: "thin", color: { argb: "FF9B2C42" } },
      right: { style: "thin", color: { argb: "FF9B2C42" } },
    };
  });
}

function applyDataRowBorders(row: any, isZebra: boolean) {
  row.eachCell({ includeEmpty: true }, (cell: any) => {
    cell.font = cell.font || { name: "Calibri", size: 10.5, color: { argb: "FF1E293B" } };
    if (isZebra) {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_ARGB } };
    }
    cell.border = {
      top: { style: "thin", color: { argb: BORDER_COLOR_ARGB } },
      bottom: { style: "thin", color: { argb: BORDER_COLOR_ARGB } },
      left: { style: "thin", color: { argb: BORDER_COLOR_ARGB } },
      right: { style: "thin", color: { argb: BORDER_COLOR_ARGB } },
    };
    if (!cell.alignment) {
      cell.alignment = { vertical: "middle" };
    }
  });
}

function downloadWorkbookBuffer(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function fileDateStamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

async function loadExcelJS() {
  const mod: any = await import("exceljs");
  if (mod?.Workbook) return mod;
  if (mod?.default?.Workbook) return mod.default;
  if (typeof window !== "undefined" && (window as any).ExcelJS?.Workbook) {
    return (window as any).ExcelJS;
  }
  return mod?.default || mod;
}

export async function exportSacExcel({
  tickets,
  surveys,
  periodoLabel = "Personalizado",
  fileNamePrefix = "relatorio-sac-viadoterno",
}: ExportSacExcelOptions): Promise<void> {
  const ExcelJS = await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  wb.creator = "Via do Terno SAC";
  wb.created = new Date();

  // =========================================================================
  // ABA 1: ATENDIMENTOS
  // =========================================================================
  const ws = wb.addWorksheet("Atendimentos", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  ws.columns = [
    { header: "Protocolo", key: "protocolo", width: 17 },
    { header: "Data Abertura", key: "dataAbertura", width: 14 },
    { header: "Prazo", key: "prazo", width: 14 },
    { header: "Data Resolução", key: "dataResolucao", width: 15 },
    { header: "Situação / Etapa", key: "status", width: 20 },
    { header: "Urgência", key: "prioridade", width: 12 },
    { header: "Cliente", key: "cliente", width: 28 },
    { header: "CPF / CNPJ", key: "documento", width: 18 },
    { header: "Telefone", key: "telefone", width: 18 },
    { header: "E-mail", key: "email", width: 26 },
    { header: "CEP", key: "cep", width: 13 },
    { header: "Cidade", key: "cidade", width: 20 },
    { header: "UF", key: "estado", width: 7 },
    { header: "Canal", key: "canal", width: 15 },
    { header: "Pedido", key: "pedido", width: 15 },
    { header: "Nota Fiscal", key: "notaFiscal", width: 15 },
    { header: "Setor", key: "setor", width: 18 },
    { header: "Vendedor", key: "vendedor", width: 20 },
    { header: "Responsável SAC", key: "responsavel", width: 20 },
    { header: "Tipo", key: "tipo", width: 16 },
    { header: "Categoria / Motivo", key: "categoria", width: 24 },
    { header: "Descrição", key: "descricao", width: 38 },
    { header: "Solução", key: "solucao", width: 36 },
    { header: "Valor Pedido", key: "valorPedido", width: 15 },
    { header: "Valor Envolvido", key: "valorEnvolvido", width: 16 },
    { header: "Valor Frete", key: "valorFrete", width: 14 },
    { header: "Frete Pago Por", key: "fretePagoPor", width: 16 },
    { header: "Custo PAC Reverso", key: "custoPacReverso", width: 18 },
    { header: "Custo Envio", key: "custoEnvio", width: 14 },
    { header: "Valor Estorno", key: "valorEstorno", width: 15 },
    { header: "Valor Abatimento", key: "valorAbatimento", width: 16 },
    { header: "Outros Custos", key: "outrosCustos", width: 15 },
    { header: "Defeito Fabricação", key: "defeitoFabricacao", width: 18 },
    { header: "Nota NPS", key: "nps", width: 11 },
    { header: "Cliente Satisfeito", key: "clienteSatisfeito", width: 18 },
  ];

  styleHeaderRow(ws.getRow(1));

  const currencyCols = [
    "valorPedido",
    "valorEnvolvido",
    "valorFrete",
    "custoPacReverso",
    "custoEnvio",
    "valorEstorno",
    "valorAbatimento",
    "outrosCustos",
  ];
  const dateCols = ["dataAbertura", "prazo", "dataResolucao"];

  tickets.forEach((t, idx) => {
    const row = ws.addRow({
      protocolo: t.protocolo || "",
      dataAbertura: toExcelDate(t.dataAbertura),
      prazo: toExcelDate(t.prazo),
      dataResolucao: toExcelDate(t.dataResolucao),
      status: t.status || "",
      prioridade: t.prioridade || "",
      cliente: t.cliente || "",
      documento: t.documento || "",
      telefone: t.telefone || "",
      email: t.email || "",
      cep: t.cep || "",
      cidade: t.cidade || "",
      estado: t.estado || "",
      canal: t.canal || "",
      pedido: t.pedido || "",
      notaFiscal: t.notaFiscal || "",
      setor: t.setor || "",
      vendedor: t.vendedor || "",
      responsavel: t.responsavel || t.responsavelResolucao || "",
      tipo: t.tipo || "",
      categoria: t.categoria || t.motivo || "",
      descricao: t.descricao || "",
      solucao: t.solucao || "",
      valorPedido: Number(t.valorPedido) || 0,
      valorEnvolvido: Number(t.valorEnvolvido) || 0,
      valorFrete: Number(t.valorFrete) || 0,
      fretePagoPor: t.fretePagoPor || "",
      custoPacReverso: Number(t.custoPacReverso) || 0,
      custoEnvio: Number(t.custoEnvio) || 0,
      valorEstorno: Number(t.valorEstorno) || 0,
      valorAbatimento: Number(t.valorAbatimento) || 0,
      outrosCustos: Number(t.outrosCustos) || 0,
      defeitoFabricacao: t.defeitoFabricacao ? "Sim" : "Não",
      nps: t.nps === null || t.nps === undefined || t.nps === "" ? null : Number(t.nps),
      clienteSatisfeito:
        t.clienteSatisfeito === true ? "Sim" : t.clienteSatisfeito === false ? "Não" : "—",
    });

    row.height = 20;
    applyDataRowBorders(row, idx % 2 === 1);

    dateCols.forEach((key) => {
      const cell = row.getCell(key);
      cell.numFmt = "dd/mm/yyyy";
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });

    currencyCols.forEach((key) => {
      const cell = row.getCell(key);
      cell.numFmt = '"R$" #,##0.00';
      cell.alignment = { vertical: "middle", horizontal: "right" };
    });

    ["protocolo", "estado", "defeitoFabricacao", "nps", "clienteSatisfeito", "prioridade"].forEach((key) => {
      row.getCell(key).alignment = { vertical: "middle", horizontal: "center" };
    });

    ["descricao", "solucao"].forEach((key) => {
      row.getCell(key).alignment = { vertical: "top", horizontal: "left", wrapText: true };
    });
  });

  if (tickets.length > 0) {
    const lastDataRow = tickets.length + 1;
    const totalRow = ws.addRow({
      protocolo: `TOTAL (${tickets.length})`,
      valorPedido: { formula: `SUM(X2:X${lastDataRow})` },
      valorEnvolvido: { formula: `SUM(Y2:Y${lastDataRow})` },
      valorFrete: { formula: `SUM(Z2:Z${lastDataRow})` },
      custoPacReverso: { formula: `SUM(AB2:AB${lastDataRow})` },
      custoEnvio: { formula: `SUM(AC2:AC${lastDataRow})` },
      valorEstorno: { formula: `SUM(AD2:AD${lastDataRow})` },
      valorAbatimento: { formula: `SUM(AE2:AE${lastDataRow})` },
      outrosCustos: { formula: `SUM(AF2:AF${lastDataRow})` },
      nps: { formula: `IFERROR(AVERAGE(AH2:AH${lastDataRow}),"")` },
    });

    totalRow.height = 24;
    totalRow.eachCell({ includeEmpty: true }, (cell: any) => {
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF1E293B" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TOTAL_BG_ARGB } };
      cell.border = {
        top: { style: "medium", color: { argb: WINE_HEADER_ARGB } },
        bottom: { style: "medium", color: { argb: WINE_HEADER_ARGB } },
        left: { style: "thin", color: { argb: BORDER_COLOR_ARGB } },
        right: { style: "thin", color: { argb: BORDER_COLOR_ARGB } },
      };
    });
    currencyCols.forEach((key) => {
      const cell = totalRow.getCell(key);
      cell.numFmt = '"R$" #,##0.00';
      cell.alignment = { vertical: "middle", horizontal: "right" };
    });
    totalRow.getCell("nps").numFmt = "0.0";
    totalRow.getCell("nps").alignment = { vertical: "middle", horizontal: "center" };
  }

  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, tickets.length + 1), column: ws.columns.length },
  };

  // =========================================================================
  // ABA 2: RESUMO
  // =========================================================================
  const wsResumo = wb.addWorksheet("Resumo");
  wsResumo.columns = [
    { width: 32 },
    { width: 22 },
    { width: 18 },
    { width: 20 },
  ];

  wsResumo.mergeCells("A1:D1");
  const titleCell = wsResumo.getCell("A1");
  titleCell.value = "VIA DO TERNO — RELATÓRIO DE ATENDIMENTOS (SAC)";
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: WINE_HEADER_ARGB } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsResumo.getRow(1).height = 32;

  wsResumo.addRow(["Período / Filtro:", periodoLabel, "Gerado em:", new Date().toLocaleString("pt-BR")]);
  wsResumo.getRow(2).height = 20;
  wsResumo.getCell("A2").font = { name: "Calibri", size: 10.5, bold: true };
  wsResumo.getCell("C2").font = { name: "Calibri", size: 10.5, bold: true };
  wsResumo.addRow([]);

  const isFinal = (s: string) => ["Resolvido", "Finalizado", "Cancelado", "Recusado"].includes(s);
  const now = new Date();
  const abertos = tickets.filter((t) => !isFinal(t.status));
  const concluidos = tickets.filter((t) => isFinal(t.status));
  const atrasados = abertos.filter((t) => t.prazo && new Date(t.prazo) < now);
  const resolvidosComData = tickets.filter((t) => t.dataResolucao);
  const tempoMedio = resolvidosComData.length
    ? Math.round(
        resolvidosComData.reduce((acc, t) => acc + daysBetween(t.dataAbertura, t.dataResolucao), 0) /
          resolvidosComData.length
      )
    : 0;
  const comNps = tickets.filter((t) => t.nps !== null && t.nps !== undefined && t.nps !== "");
  const promotores = comNps.filter((t) => Number(t.nps) >= 9).length;
  const detratores = comNps.filter((t) => Number(t.nps) <= 6).length;
  const npsScore = comNps.length ? Math.round(((promotores - detratores) / comNps.length) * 100) : null;

  const somaValorEnvolvido = tickets.reduce((s, t) => s + (Number(t.valorEnvolvido) || 0), 0);
  const somaCorreios = tickets.reduce(
    (s, t) => s + (Number(t.custoPacReverso) || 0) + (Number(t.custoEnvio) || 0),
    0
  );
  const somaEstornos = tickets.reduce(
    (s, t) => s + (Number(t.valorEstorno) || 0) + (Number(t.valorAbatimento) || 0),
    0
  );

  const addSectionHeader = (label: string, headers: string[]) => {
    const secRow = wsResumo.addRow([label]);
    secRow.height = 24;
    wsResumo.mergeCells(`A${secRow.number}:D${secRow.number}`);
    secRow.getCell(1).font = { name: "Calibri", size: 11.5, bold: true, color: { argb: WINE_HEADER_ARGB } };
    secRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: WINE_SUBHEADER_ARGB } };
    secRow.getCell(1).alignment = { vertical: "middle", indent: 1 };

    const hdr = wsResumo.addRow(headers);
    styleHeaderRow(hdr);
  };

  addSectionHeader("INDICADORES GERAIS", ["Indicador", "Valor", "Observação", ""]);
  const kpiRows: Array<[string, any, string, string?]> = [
    ["Total de Atendimentos", tickets.length, "Registros exportados"],
    ["Em Aberto", abertos.length, `${atrasados.length} fora do prazo`],
    ["Concluídos / Encerrados", concluidos.length, tickets.length ? `${Math.round((concluidos.length / tickets.length) * 100)}% do total` : "0%"],
    ["Tempo Médio de Resolução", `${tempoMedio} dia(s)`, `${resolvidosComData.length} caso(s) com data de resolução`],
    ["Score NPS (Atendimentos)", npsScore === null ? "—" : npsScore, `${comNps.length} avaliação(ões) vinculada(s)`],
    ["Valor Envolvido Total", somaValorEnvolvido, "Soma dos atendimentos", '"R$" #,##0.00'],
    ["Custos de Correios (PAC + Envio)", somaCorreios, "PAC Reverso + Envio", '"R$" #,##0.00'],
    ["Estornos e Abatimentos", somaEstornos, "Estorno + Abatimento", '"R$" #,##0.00'],
  ];

  kpiRows.forEach(([label, value, obs, fmt], idx) => {
    const r = wsResumo.addRow([label, value, obs, ""]);
    r.height = 20;
    applyDataRowBorders(r, idx % 2 === 1);
    r.getCell(1).font = { name: "Calibri", size: 10.5, bold: true };
    if (fmt) {
      r.getCell(2).numFmt = fmt;
      r.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    } else {
      r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
    }
  });

  wsResumo.addRow([]);

  // Breakdown por Situação
  const byStatus: Record<string, number> = {};
  tickets.forEach((t) => {
    const key = t.status || "Sem Situação";
    byStatus[key] = (byStatus[key] || 0) + 1;
  });
  addSectionHeader("ATENDIMENTOS POR SITUAÇÃO (ETAPA)", ["Situação", "Quantidade", "% do Total", ""]);
  Object.entries(byStatus)
    .sort((a, b) => b[1] - a[1])
    .forEach(([status, qty], idx) => {
      const r = wsResumo.addRow([status, qty, tickets.length ? qty / tickets.length : 0, ""]);
      r.height = 20;
      applyDataRowBorders(r, idx % 2 === 1);
      r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
      r.getCell(3).numFmt = "0.0%";
      r.getCell(3).alignment = { vertical: "middle", horizontal: "center" };
    });

  wsResumo.addRow([]);

  // Breakdown por Motivo
  const byMotivo: Record<string, number> = {};
  tickets.forEach((t) => {
    const key = t.categoria || t.motivo || "Não informado";
    byMotivo[key] = (byMotivo[key] || 0) + 1;
  });
  addSectionHeader("ATENDIMENTOS POR CATEGORIA / MOTIVO", ["Categoria / Motivo", "Quantidade", "% do Total", ""]);
  Object.entries(byMotivo)
    .sort((a, b) => b[1] - a[1])
    .forEach(([motivo, qty], idx) => {
      const r = wsResumo.addRow([motivo, qty, tickets.length ? qty / tickets.length : 0, ""]);
      r.height = 20;
      applyDataRowBorders(r, idx % 2 === 1);
      r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
      r.getCell(3).numFmt = "0.0%";
      r.getCell(3).alignment = { vertical: "middle", horizontal: "center" };
    });

  wsResumo.addRow([]);

  // Breakdown por Setor
  const bySetor: Record<string, { qty: number; valor: number }> = {};
  tickets.forEach((t) => {
    const key = t.setor || "Não informado";
    if (!bySetor[key]) bySetor[key] = { qty: 0, valor: 0 };
    bySetor[key].qty += 1;
    bySetor[key].valor += Number(t.valorEnvolvido) || 0;
  });
  addSectionHeader("ATENDIMENTOS POR SETOR", ["Setor", "Quantidade", "% do Total", "Valor Envolvido"]);
  Object.entries(bySetor)
    .sort((a, b) => b[1].qty - a[1].qty)
    .forEach(([setor, info], idx) => {
      const r = wsResumo.addRow([setor, info.qty, tickets.length ? info.qty / tickets.length : 0, info.valor]);
      r.height = 20;
      applyDataRowBorders(r, idx % 2 === 1);
      r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
      r.getCell(3).numFmt = "0.0%";
      r.getCell(3).alignment = { vertical: "middle", horizontal: "center" };
      r.getCell(4).numFmt = '"R$" #,##0.00';
      r.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    });

  // =========================================================================
  // ABA 3: PESQUISAS NPS (opcional)
  // =========================================================================
  if (Array.isArray(surveys)) {
    const wsNps = wb.addWorksheet("Pesquisas NPS", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    wsNps.columns = [
      { header: "Cliente", key: "cliente", width: 28 },
      { header: "Protocolo", key: "protocolo", width: 17 },
      { header: "Canal", key: "canal", width: 15 },
      { header: "Data Envio", key: "dataEnvio", width: 14 },
      { header: "Situação", key: "status", width: 15 },
      { header: "Nota", key: "nota", width: 10 },
      { header: "Classificação", key: "classificacao", width: 18 },
      { header: "Data Resposta", key: "dataResposta", width: 15 },
      { header: "Comentário do Cliente", key: "comentario", width: 42 },
    ];
    styleHeaderRow(wsNps.getRow(1));

    surveys.forEach((s, idx) => {
      const notaNum = s.nota === null || s.nota === undefined || s.nota === "" ? null : Number(s.nota);
      const r = wsNps.addRow({
        cliente: s.cliente || "",
        protocolo: s.protocolo || "",
        canal: s.canal || "",
        dataEnvio: toExcelDate(s.dataEnvio),
        status: s.status || "",
        nota: notaNum,
        classificacao: classifyNps(notaNum),
        dataResposta: toExcelDate(s.dataResposta),
        comentario: s.comentario || "",
      });
      r.height = 20;
      applyDataRowBorders(r, idx % 2 === 1);
      r.getCell("dataEnvio").numFmt = "dd/mm/yyyy";
      r.getCell("dataEnvio").alignment = { vertical: "middle", horizontal: "center" };
      r.getCell("dataResposta").numFmt = "dd/mm/yyyy";
      r.getCell("dataResposta").alignment = { vertical: "middle", horizontal: "center" };
      r.getCell("protocolo").alignment = { vertical: "middle", horizontal: "center" };
      r.getCell("status").alignment = { vertical: "middle", horizontal: "center" };
      r.getCell("nota").alignment = { vertical: "middle", horizontal: "center" };
      r.getCell("comentario").alignment = { vertical: "top", horizontal: "left", wrapText: true };
    });

    wsNps.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, surveys.length + 1), column: wsNps.columns.length },
    };
  }

  const buffer = await wb.xlsx.writeBuffer();
  downloadWorkbookBuffer(buffer as ArrayBuffer, `${fileNamePrefix}-${fileDateStamp()}.xlsx`);
}

export async function exportNpsExcel(surveys: any[]): Promise<void> {
  const ExcelJS = await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  wb.creator = "Via do Terno SAC";
  wb.created = new Date();

  const wsNps = wb.addWorksheet("Pesquisas NPS", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  wsNps.columns = [
    { header: "Cliente", key: "cliente", width: 28 },
    { header: "Protocolo", key: "protocolo", width: 17 },
    { header: "Canal", key: "canal", width: 15 },
    { header: "Data Envio", key: "dataEnvio", width: 14 },
    { header: "Situação", key: "status", width: 15 },
    { header: "Nota", key: "nota", width: 10 },
    { header: "Classificação", key: "classificacao", width: 18 },
    { header: "Data Resposta", key: "dataResposta", width: 15 },
    { header: "Comentário do Cliente", key: "comentario", width: 42 },
  ];
  styleHeaderRow(wsNps.getRow(1));

  surveys.forEach((s, idx) => {
    const notaNum = s.nota === null || s.nota === undefined || s.nota === "" ? null : Number(s.nota);
    const r = wsNps.addRow({
      cliente: s.cliente || "",
      protocolo: s.protocolo || "",
      canal: s.canal || "",
      dataEnvio: toExcelDate(s.dataEnvio),
      status: s.status || "",
      nota: notaNum,
      classificacao: classifyNps(notaNum),
      dataResposta: toExcelDate(s.dataResposta),
      comentario: s.comentario || "",
    });
    r.height = 20;
    applyDataRowBorders(r, idx % 2 === 1);
    r.getCell("dataEnvio").numFmt = "dd/mm/yyyy";
    r.getCell("dataEnvio").alignment = { vertical: "middle", horizontal: "center" };
    r.getCell("dataResposta").numFmt = "dd/mm/yyyy";
    r.getCell("dataResposta").alignment = { vertical: "middle", horizontal: "center" };
    r.getCell("protocolo").alignment = { vertical: "middle", horizontal: "center" };
    r.getCell("status").alignment = { vertical: "middle", horizontal: "center" };
    r.getCell("nota").alignment = { vertical: "middle", horizontal: "center" };
    r.getCell("comentario").alignment = { vertical: "top", horizontal: "left", wrapText: true };
  });

  wsNps.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, surveys.length + 1), column: wsNps.columns.length },
  };

  const buffer = await wb.xlsx.writeBuffer();
  downloadWorkbookBuffer(buffer as ArrayBuffer, `pesquisas-nps-viadoterno-${fileDateStamp()}.xlsx`);
}
