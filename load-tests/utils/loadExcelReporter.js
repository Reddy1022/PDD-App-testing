const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const COLORS = {
  headerFill: 'FF1E1B4B',
  subHeaderFill: 'FF312E81',
  accentFill: 'FF6D28D9',
  zebraFill: 'FFF8FAFC',
  passFill: 'FFDCFCE7',
  passText: 'FF166534',
  failFill: 'FFFEE2E2',
  failText: 'FF991B1B',
  border: 'FFD1D5DB',
};

const styleHeaderRow = (row, fillColor = COLORS.headerFill) => {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillColor } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'thin', color: { argb: COLORS.border } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    };
  });
};

const applyBorder = (cell) => {
  cell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } },
  };
};

async function generateLoadExcelReport({
  outputPath,
  targetUrl,
  vus,
  durationSec,
  actualDurationSec,
  startedAt,
  finishedAt,
  overall,
  endpoints,
  intervals,
}) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CodeConnect Load & Performance QA';
  workbook.created = new Date();

  // =========================================================
  // 1. BASELINE SUMMARY SHEET
  // =========================================================
  const sumSheet = workbook.addWorksheet('Baseline Load Summary', {
    views: [{ showGridLines: true }],
  });
  sumSheet.columns = [{ width: 34 }, { width: 24 }, { width: 28 }, { width: 30 }];

  sumSheet.mergeCells('A1:D1');
  const title = sumSheet.getCell('A1');
  title.value = `CodeConnect — Baseline Load Test Analysis Report (${vus} VUs x ${durationSec}s)`;
  title.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.headerFill } };
  title.alignment = { vertical: 'middle', horizontal: 'center' };
  sumSheet.getRow(1).height = 34;

  const meta = [
    ['Target Base URL', targetUrl, 'Started At', startedAt.toISOString()],
    ['Concurrent Virtual Users', vus, 'Finished At', finishedAt.toISOString()],
    ['Target Duration (sec)', durationSec, 'Actual Duration (sec)', actualDurationSec.toFixed(2)],
  ];
  meta.forEach((vals, idx) => {
    const r = sumSheet.getRow(3 + idx);
    r.values = vals;
    r.height = 22;
    [1, 3].forEach((c) => {
      r.getCell(c).font = { bold: true, color: { argb: 'FF1E293B' } };
      r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF2FF' } };
    });
    r.eachCell((cell) => {
      applyBorder(cell);
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    });
  });

  const kpiHead = sumSheet.getRow(7);
  kpiHead.values = ['Performance Metric', 'Measured Value', 'Baseline Target', 'Status'];
  styleHeaderRow(kpiHead, COLORS.subHeaderFill);

  const deployable = overall.errorRatePct < 1 && overall.avgMs < 500;
  const kpis = [
    ['Total Requests Sent', overall.totalRequests, 'Thousands of requests in 1 min', overall.totalRequests >= 1000 ? 'PASS' : 'LOW VOLUME'],
    ['Successful Responses (2xx)', overall.successRequests, '>= 99% Success Rate', overall.errorRatePct < 1 ? 'PASS' : 'WARN'],
    ['Failed / Error Responses', overall.failedRequests, '< 1.0% Error Rate', `${overall.errorRatePct.toFixed(2)}% Errors`],
    ['Requests Per Second (RPS)', Number(overall.rps.toFixed(2)), 'Throughput Capacity', `${overall.rps.toFixed(1)} req/sec`],
    ['Response Time — Average (ms)', Number(overall.avgMs.toFixed(2)), '< 500 ms', overall.avgMs < 500 ? 'FAST' : 'SLOW'],
    ['Response Time — Min (ms)', Number(overall.minMs.toFixed(2)), 'Fastest Response', 'OK'],
    ['Response Time — Median p50 (ms)', Number(overall.p50Ms.toFixed(2)), '50th Percentile', 'OK'],
    ['Response Time — p95 (ms)', Number(overall.p95Ms.toFixed(2)), '< 1000 ms', overall.p95Ms < 1000 ? 'PASS' : 'WARN'],
    ['Response Time — p99 (ms)', Number(overall.p99Ms.toFixed(2)), 'Tail Latency', 'INFO'],
    ['Response Time — Max (ms)', Number(overall.maxMs.toFixed(2)), 'Slowest Response', 'INFO'],
    ['Deployable Performance Status', deployable ? 'DEPLOYABLE - READY' : 'NEEDS TUNING', 'RPS Stable & Low Latency', deployable ? 'APPROVED' : 'REVIEW'],
  ];

  kpis.forEach((vals, idx) => {
    const r = sumSheet.getRow(8 + idx);
    r.values = vals;
    r.height = 22;
    r.getCell(1).font = { bold: true };
    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
    r.eachCell((cell) => {
      applyBorder(cell);
      if (idx === kpis.length - 1 && (cell.col === 2 || cell.col === 4)) {
        cell.font = { bold: true, color: { argb: deployable ? COLORS.passText : COLORS.failText } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: deployable ? COLORS.passFill : COLORS.failFill },
        };
      } else if (idx % 2 === 1 && cell.col !== 2) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebraFill } };
      }
    });
  });

  // =========================================================
  // 2. ENDPOINT BREAKDOWN SHEET
  // =========================================================
  const epSheet = workbook.addWorksheet('Endpoint Breakdown', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  epSheet.columns = [
    { header: 'Endpoint', key: 'name', width: 28 },
    { header: 'Method & Path', key: 'path', width: 26 },
    { header: 'Requests', key: 'requests', width: 14 },
    { header: '2xx OK', key: 'ok', width: 12 },
    { header: 'Errors', key: 'errors', width: 12 },
    { header: 'RPS', key: 'rps', width: 12 },
    { header: 'Min (ms)', key: 'minMs', width: 12 },
    { header: 'Avg (ms)', key: 'avgMs', width: 12 },
    { header: 'p95 (ms)', key: 'p95Ms', width: 12 },
    { header: 'Max (ms)', key: 'maxMs', width: 12 },
  ];
  styleHeaderRow(epSheet.getRow(1));

  endpoints.forEach((ep) => {
    const r = epSheet.addRow({
      name: ep.name,
      path: `${ep.method} ${ep.path}`,
      requests: ep.requests,
      ok: ep.ok,
      errors: ep.errors,
      rps: Number(ep.rps.toFixed(2)),
      minMs: Number(ep.minMs.toFixed(2)),
      avgMs: Number(ep.avgMs.toFixed(2)),
      p95Ms: Number(ep.p95Ms.toFixed(2)),
      maxMs: Number(ep.maxMs.toFixed(2)),
    });
    r.eachCell((cell) => {
      applyBorder(cell);
      cell.alignment = { vertical: 'middle', horizontal: cell.col <= 2 ? 'left' : 'center' };
    });
  });

  // =========================================================
  // 3. TIME SERIES (5s BUCKETS) SHEET
  // =========================================================
  const tsSheet = workbook.addWorksheet('Time Series (5s Intervals)', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  tsSheet.columns = [
    { header: 'Time Window', key: 'window', width: 18 },
    { header: 'Requests', key: 'requests', width: 14 },
    { header: 'RPS', key: 'rps', width: 12 },
    { header: 'Avg Latency (ms)', key: 'avgMs', width: 18 },
    { header: 'Min (ms)', key: 'minMs', width: 12 },
    { header: 'Max (ms)', key: 'maxMs', width: 12 },
    { header: 'Errors', key: 'errors', width: 12 },
  ];
  styleHeaderRow(tsSheet.getRow(1), COLORS.accentFill);

  intervals.forEach((iv) => {
    const r = tsSheet.addRow({
      window: iv.window,
      requests: iv.requests,
      rps: Number(iv.rps.toFixed(2)),
      avgMs: Number(iv.avgMs.toFixed(2)),
      minMs: Number(iv.minMs.toFixed(2)),
      maxMs: Number(iv.maxMs.toFixed(2)),
      errors: iv.errors,
    });
    r.eachCell((cell) => {
      applyBorder(cell);
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
  });

  await workbook.xlsx.writeFile(outputPath);
  return outputPath;
}

module.exports = { generateLoadExcelReport };
