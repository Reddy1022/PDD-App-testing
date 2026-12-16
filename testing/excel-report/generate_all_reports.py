import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent  # CodeConnect/testing
OUT_DIR = Path(__file__).resolve().parent
PAGES_DIR = ROOT / "github-pages"

NAVY_HEADER = PatternFill("solid", fgColor="1E1B4B")
SUB_HEADER = PatternFill("solid", fgColor="312E81")
META_LABEL = PatternFill("solid", fgColor="EEF2FF")
ZEBRA_FILL = PatternFill("solid", fgColor="F8FAFC")

PASS_FILL = PatternFill("solid", fgColor="DCFCE7")
PASS_FONT = Font(bold=True, color="166534", name="Calibri", size=10)
FAIL_FILL = PatternFill("solid", fgColor="FEE2E2")
FAIL_FONT = Font(bold=True, color="991B1B", name="Calibri", size=10)
BLOCK_FILL = PatternFill("solid", fgColor="FEF3C7")
BLOCK_FONT = Font(bold=True, color="92400E", name="Calibri", size=10)
EXCL_FILL = PatternFill("solid", fgColor="E2E8F0")
EXCL_FONT = Font(bold=True, color="334155", name="Calibri", size=10)

WHITE_BOLD = Font(bold=True, color="FFFFFF", name="Calibri", size=11)
TITLE_FONT = Font(bold=True, color="FFFFFF", name="Calibri", size=14)
THIN_SIDE = Side(style="thin", color="D1D5DB")
BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)

CASE_HEADERS = [
    "Test Case ID",
    "Module",
    "Screen or API Name",
    "Test Scenario",
    "Test Description",
    "Preconditions",
    "Test Steps",
    "Test Data",
    "Expected Result",
    "Actual Result",
    "Status",
    "Priority",
    "Severity",
    "Execution Date",
    "Defect ID",
]
CASE_WIDTHS = [14, 22, 28, 34, 42, 26, 38, 22, 34, 40, 14, 11, 11, 22, 14]


def load_json(path, default):
    if Path(path).exists():
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return default


def style_header(ws, row_idx=1, fill=NAVY_HEADER):
    ws.row_dimensions[row_idx].height = 26
    for cell in ws[row_idx]:
        cell.font = WHITE_BOLD
        cell.fill = fill
        cell.border = BORDER
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)


def apply_status_style(cell):
    val = str(cell.value or "").upper()
    cell.alignment = Alignment(horizontal="center", vertical="center")
    if val in ("PASS", "PASSED", "YES", "READY", "DEPLOYABLE", "SUCCESS"):
        cell.fill = PASS_FILL
        cell.font = PASS_FONT
    elif val in ("FAIL", "FAILED", "NO", "NOT DEPLOYMENT READY"):
        cell.fill = FAIL_FILL
        cell.font = FAIL_FONT
    elif val in ("BLOCKED", "NOT EXECUTED", "CONDITIONAL", "PARTIAL"):
        cell.fill = BLOCK_FILL
        cell.font = BLOCK_FONT
    elif val in ("EXCLUDED", "SKIPPED"):
        cell.fill = EXCL_FILL
        cell.font = EXCL_FONT


def style_row(ws, row_idx, status_col=None, zebra=False):
    ws.row_dimensions[row_idx].height = 24
    for col_idx, cell in enumerate(ws[row_idx], start=1):
        cell.border = BORDER
        cell.alignment = Alignment(vertical="center", wrap_text=True)
        if zebra and col_idx != status_col:
            cell.fill = ZEBRA_FILL
        if status_col and col_idx == status_col:
            apply_status_style(cell)


def add_status_cf(ws, cell_range):
    ws.conditional_formatting.add(cell_range, CellIsRule(operator="equal", formula=['"PASS"'], fill=PASS_FILL, font=PASS_FONT))
    ws.conditional_formatting.add(cell_range, CellIsRule(operator="equal", formula=['"FAIL"'], fill=FAIL_FILL, font=FAIL_FONT))
    ws.conditional_formatting.add(cell_range, CellIsRule(operator="equal", formula=['"BLOCKED"'], fill=BLOCK_FILL, font=BLOCK_FONT))
    ws.conditional_formatting.add(cell_range, CellIsRule(operator="equal", formula=['"EXCLUDED"'], fill=EXCL_FILL, font=EXCL_FONT))


def set_widths(ws, widths):
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w


def normalize_case_row(cat_item, res_map):
    cid = cat_item["testCaseId"]
    rec = res_map.get(cid)
    if rec:
        status = str(rec.get("status", "NOT EXECUTED")).upper()
        actual = str(rec.get("actualResult") or rec.get("error") or "-")
        exec_dt = str(rec.get("executedAt") or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))
        defect_id = str(rec.get("defectId") or "-")
    else:
        status = "NOT EXECUTED"
        actual = "Suite report not found or case was not executed."
        exec_dt = "-"
        defect_id = "-"

    return {
        "testCaseId": cid,
        "category": cat_item["category"],
        "module": cat_item["module"],
        "screenOrApi": cat_item["screenOrApi"],
        "scenario": cat_item["scenario"],
        "description": cat_item["description"],
        "preconditions": cat_item["preconditions"],
        "testSteps": cat_item["testSteps"],
        "testData": cat_item["testData"],
        "expectedResult": cat_item["expectedResult"],
        "actualResult": actual,
        "status": status,
        "priority": cat_item.get("priority", "Medium"),
        "severity": cat_item.get("severity", "Medium"),
        "executionDate": exec_dt,
        "defectId": defect_id,
    }


def write_case_rows(ws, rows, start_row=2):
    ws.append(CASE_HEADERS)
    style_header(ws, 1, NAVY_HEADER)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:O{max(start_row, len(rows) + 1)}"
    for idx, r in enumerate(rows, start=start_row):
        ws.append([
            r["testCaseId"],
            r["module"],
            r["screenOrApi"],
            r["scenario"],
            r["description"],
            r["preconditions"],
            r["testSteps"],
            r["testData"],
            r["expectedResult"],
            r["actualResult"],
            r["status"],
            r["priority"],
            r["severity"],
            r["executionDate"],
            r["defectId"],
        ])
        style_row(ws, idx, status_col=11, zebra=(idx % 2 == 0))
    if rows:
        add_status_cf(ws, f"K2:K{len(rows) + 1}")
    set_widths(ws, CASE_WIDTHS)


def build_category_workbook(filename, title, rows, extra_metrics=None):
    wb = Workbook()
    ws_sum = wb.active
    ws_sum.title = "Summary"
    ws_sum.merge_cells("A1:D1")
    ws_sum["A1"] = f"CodeConnect — {title} (300 Cases)"
    ws_sum["A1"].font = TITLE_FONT
    ws_sum["A1"].fill = NAVY_HEADER
    ws_sum["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws_sum.row_dimensions[1].height = 30

    ws_sum.append(["Metric", "Value", "Formula / Source", "Notes"])
    style_header(ws_sum, 2, SUB_HEADER)

    stats_rows = [
        ("Total Inventory", "=COUNTA('300 Test Cases'!A2:A301)", "Expected 300", "Category target = 300 unique cases"),
        ("Passed", '=COUNTIF(\'300 Test Cases\'!K2:K301,"PASS")', "Live run", "Verified passing executions"),
        ("Failed", '=COUNTIF(\'300 Test Cases\'!K2:K301,"FAIL")', "Live run", "Real defects captured"),
        ("Blocked", '=COUNTIF(\'300 Test Cases\'!K2:K301,"BLOCKED")', "Live run", "Blocked by runtime dependency"),
        ("Excluded", '=COUNTIF(\'300 Test Cases\'!K2:K301,"EXCLUDED")', "Live run", "Explicitly excluded unsupported items"),
        ("Not Executed", '=COUNTIF(\'300 Test Cases\'!K2:K301,"NOT EXECUTED")', "Live run", "Not executed"),
        ("Pass Rate (%)", '=IF((B4+B5)=0,0,ROUND(B4/(B4+B5)*100,2))', "Executed %", "Passed / (Passed + Failed)"),
    ]
    for i, sr in enumerate(stats_rows, start=3):
        ws_sum.append(list(sr))
        style_row(ws_sum, i, zebra=(i % 2 == 0))
    if extra_metrics:
        row_cur = len(stats_rows) + 3
        for k, v in extra_metrics.items():
            ws_sum.append([k, v, "Telemetry", "Measured runtime metric"])
            style_row(ws_sum, row_cur, zebra=(row_cur % 2 == 0))
            row_cur += 1
    set_widths(ws_sum, [28, 22, 34, 42])

    ws_cases = wb.create_sheet("300 Test Cases")
    write_case_rows(ws_cases, rows)
    wb.save(OUT_DIR / filename)


def generate_github_pages_dashboard(cat_stats, perf_meta, cov_pct, overall_ready, now_str):
    PAGES_DIR.mkdir(parents=True, exist_ok=True)
    labels = [c["name"] for c in cat_stats]
    passed_arr = [c["passed"] for c in cat_stats]
    failed_arr = [c["failed"] for c in cat_stats]
    blocked_arr = [c["blocked"] + c["notExecuted"] for c in cat_stats]

    total_inv = sum(c["total"] for c in cat_stats)
    total_pass = sum(c["passed"] for c in cat_stats)
    total_fail = sum(c["failed"] for c in cat_stats)
    total_block = sum(c["blocked"] + c["notExecuted"] for c in cat_stats)
    total_excl = sum(c["excluded"] for c in cat_stats)
    total_exec = total_pass + total_fail
    pass_pct = round((total_pass / total_exec) * 100, 2) if total_exec > 0 else 0.0

    rows_html = "\n".join(
        f"<tr><td><strong>{c['name']}</strong></td><td>{c['total']}</td><td class='pass'>{c['passed']}</td><td class='fail'>{c['failed']}</td><td class='warn'>{c['blocked'] + c['notExecuted']}</td><td>{c['excluded']}</td><td>{c['passPct']}%</td></tr>"
        for c in cat_stats
    )

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>CodeConnect — Complete QA, Validation & Performance Dashboard</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<style>
  body {{ font-family: system-ui, -apple-system, sans-serif; background:#070b18; color:#e2e8f0; margin:0; padding:32px; }}
  .wrap {{ max-width:1200px; margin:0 auto; }}
  .header {{ background:linear-gradient(135deg,#1e1b4b,#312e81); padding:28px; border-radius:16px; border:1px solid #4c1d95; margin-bottom:24px; }}
  h1 {{ margin:0 0 8px; color:#fff; font-size:26px; }}
  .sub {{ color:#cbd5e1; font-size:14px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:16px; margin-bottom:24px; }}
  .card {{ background:#0f172a; border:1px solid #1e293b; border-radius:14px; padding:18px; }}
  .kpi {{ font-size:28px; font-weight:800; margin-top:6px; }}
  .pass {{ color:#4ade80; }} .fail {{ color:#f87171; }} .warn {{ color:#fbbf24; }} .accent {{ color:#a78bfa; }}
  .panel {{ background:#0f172a; border:1px solid #1e293b; border-radius:14px; padding:22px; margin-bottom:24px; }}
  table {{ width:100%; border-collapse:collapse; font-size:14px; }}
  th,td {{ border-bottom:1px solid #1e293b; padding:12px 10px; text-align:left; }}
  th {{ color:#c4b5fd; text-transform:uppercase; font-size:12px; letter-spacing:.04em; }}
  .charts {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(380px,1fr)); gap:20px; margin-bottom:24px; }}
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <h1>CodeConnect Complete QA, Validation &amp; Performance Testing Dashboard</h1>
    <div class="sub">Generated: {now_str} | Total Inventory: {total_inv} Cases | Readiness: <strong>{overall_ready}</strong></div>
  </div>

  <div class="grid">
    <div class="card"><div>Total Test Inventory</div><div class="kpi accent">{total_inv}</div></div>
    <div class="card"><div>Executed Cases</div><div class="kpi">{total_exec}</div></div>
    <div class="card"><div>Passed Cases</div><div class="kpi pass">{total_pass}</div></div>
    <div class="card"><div>Failed Cases</div><div class="kpi fail">{total_fail}</div></div>
    <div class="card"><div>Blocked / Pending</div><div class="kpi warn">{total_block}</div></div>
    <div class="card"><div>Pass Rate (Executed)</div><div class="kpi pass">{pass_pct}%</div></div>
    <div class="card"><div>K6 Throughput</div><div class="kpi accent">{perf_meta['rps']} RPS</div></div>
    <div class="card"><div>K6 Avg Latency</div><div class="kpi">{perf_meta['avg']} ms</div></div>
  </div>

  <div class="charts">
    <div class="panel"><h3>Results Across 6 Testing Categories (300 Cases Each)</h3><canvas id="catChart"></canvas></div>
    <div class="panel"><h3>K6 100-VU x 60s Latency Distribution (ms)</h3><canvas id="perfChart"></canvas></div>
  </div>

  <div class="panel">
    <h3>Category Execution Matrix</h3>
    <table>
      <thead><tr><th>Testing Category</th><th>Inventory</th><th>Passed</th><th>Failed</th><th>Blocked / Not Run</th><th>Excluded</th><th>Pass %</th></tr></thead>
      <tbody>{rows_html}</tbody>
    </table>
    <p style="margin-top:14px;color:#94a3b8;font-size:13px;">Vitest Frontend Statement Coverage: <strong>{cov_pct}%</strong> | K6 Total Requests: <strong>{perf_meta['totalReqs']}</strong> | K6 Error Rate: <strong>{perf_meta['errPct']}%</strong> | P95: <strong>{perf_meta['p95']} ms</strong></p>
  </div>
</div>
<script>
new Chart(document.getElementById('catChart'), {{
  type: 'bar',
  data: {{
    labels: {json.dumps(labels)},
    datasets: [
      {{ label: 'Passed', data: {json.dumps(passed_arr)}, backgroundColor: '#22c55e' }},
      {{ label: 'Failed', data: {json.dumps(failed_arr)}, backgroundColor: '#ef4444' }},
      {{ label: 'Blocked', data: {json.dumps(blocked_arr)}, backgroundColor: '#f59e0b' }}
    ]
  }},
  options: {{ responsive:true, scales:{{ x:{{ stacked:true, ticks:{{color:'#cbd5e1'}} }}, y:{{ stacked:true, ticks:{{color:'#cbd5e1'}} }} }}, plugins:{{ legend:{{ labels:{{color:'#e2e8f0'}} }} }} }}
}});
new Chart(document.getElementById('perfChart'), {{
  type: 'bar',
  data: {{
    labels: ['Min', 'Median', 'Average', 'P90', 'P95', 'P99'],
    datasets: [{{ label: 'Response Time (ms)', data: [{perf_meta['min']}, {perf_meta['med']}, {perf_meta['avg']}, {perf_meta['p90']}, {perf_meta['p95']}, {perf_meta['p99']}], backgroundColor: '#8b5cf6' }}]
  }},
  options: {{ responsive:true, scales:{{ x:{{ ticks:{{color:'#cbd5e1'}} }}, y:{{ ticks:{{color:'#cbd5e1'}} }} }}, plugins:{{ legend:{{ labels:{{color:'#e2e8f0'}} }} }} }}
}});
</script>
</body>
</html>"""
    (PAGES_DIR / "index.html").write_text(html, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", choices=["selenium", "appium", "unit_api", "validation", "deployment", "performance"], default=None)
    args = parser.parse_args()
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    sel_cat = load_json(ROOT / "test-data" / "sel_300.json", [])
    app_cat = load_json(ROOT / "test-data" / "app_300.json", [])
    api_cat = load_json(ROOT / "test-data" / "api_300.json", [])
    val_cat = load_json(ROOT / "test-data" / "val_300.json", [])
    dep_cat = load_json(ROOT / "test-data" / "dep_300.json", [])
    perf_cat = load_json(ROOT / "test-data" / "perf_300.json", [])

    sel_res = load_json(ROOT / "selenium-web-testing" / "reports" / "selenium-results.json", {"cases": []})
    app_res = load_json(ROOT / "appium-mobile-testing" / "reports" / "appium-results.json", {"cases": []})
    api_res = load_json(ROOT / "api-testing" / "reports" / "api-results.json", {"cases": []})
    val_res = load_json(ROOT / "validation-testing" / "reports" / "validation-results.json", {"cases": []})
    dep_res = load_json(ROOT / "deployment-testing" / "reports" / "deployment-results.json", {"cases": []})
    perf_res = load_json(ROOT / "performance-testing" / "reports" / "performance-results.json", {"cases": []})
    cov_res = load_json(ROOT / "unit-testing" / "reports" / "coverage" / "coverage-summary.json", {})
    k6_raw = load_json(ROOT / "performance-testing" / "reports" / "k6-summary.json", {})

    def to_map(cases):
        mp = {}
        for r in cases:
            tid = str(r.get("testCaseId") or r.get("id") or "")
            if tid.startswith("TC-WEB-"):
                tid = tid.replace("TC-WEB-", "SEL-")
            elif tid.startswith("TC-MOB-"):
                tid = tid.replace("TC-MOB-", "APP-")
            if tid:
                mp[tid] = r
        return mp

    sel_rows = [normalize_case_row(c, to_map(sel_res.get("cases", []))) for c in sel_cat]
    app_rows = [normalize_case_row(c, to_map(app_res.get("cases", []))) for c in app_cat]
    api_rows = [normalize_case_row(c, to_map(api_res.get("cases", []))) for c in api_cat]
    val_rows = [normalize_case_row(c, to_map(val_res.get("cases", []))) for c in val_cat]
    dep_rows = [normalize_case_row(c, to_map(dep_res.get("cases", []))) for c in dep_cat]
    perf_rows = [normalize_case_row(c, to_map(perf_res.get("cases", []))) for c in perf_cat]

    all_rows = sel_rows + app_rows + api_rows + val_rows + dep_rows + perf_rows

    cov_pct = round(cov_res.get("total", {}).get("statements", {}).get("pct", 0.0), 2)
    km = k6_raw.get("metrics", {})
    kdur = km.get("http_req_duration", {}).get("values", {})
    kreqs = km.get("http_reqs", {}).get("values", {})
    kfail = km.get("http_req_failed", {}).get("values", {})
    perf_meta = {
        "vus": 100,
        "totalReqs": int(kreqs.get("count", perf_res.get("totalRequests", 0))),
        "failedReqs": int(kfail.get("passes", perf_res.get("failedRequests", 0))),
        "rps": round(float(kreqs.get("rate", perf_res.get("rps", 0))), 2),
        "errPct": round(float(kfail.get("rate", 0)) * 100, 2) if kfail else perf_res.get("errorRatePct", 0),
        "avg": round(float(kdur.get("avg", perf_res.get("latencyMs", {}).get("avg", 0))), 2),
        "min": round(float(kdur.get("min", perf_res.get("latencyMs", {}).get("min", 0))), 2),
        "med": round(float(kdur.get("med", perf_res.get("latencyMs", {}).get("med", 0))), 2),
        "max": round(float(kdur.get("max", perf_res.get("latencyMs", {}).get("max", 0))), 2),
        "p90": round(float(kdur.get("p(90)", perf_res.get("latencyMs", {}).get("p90", 0))), 2),
        "p95": round(float(kdur.get("p(95)", perf_res.get("latencyMs", {}).get("p95", 0))), 2),
        "p99": round(float(kdur.get("p(99)", perf_res.get("latencyMs", {}).get("p99", 0))), 2),
        "socketRttMs": perf_res.get("socketRttMs", 0),
        "endpointMetrics": perf_res.get("endpointMetrics", []),
    }

    # Build the 6 standalone category Excel files (or single target when --only is passed in parallel CI jobs)
    if args.only in (None, "selenium"):
        build_category_workbook("Selenium_Website_300_Test_Cases.xlsx", "Selenium Website Tests", sel_rows)
    if args.only in (None, "appium"):
        build_category_workbook("Appium_Android_300_Test_Cases.xlsx", "Appium Android Tests", app_rows)
    if args.only in (None, "unit_api"):
        build_category_workbook("Unit_API_300_Test_Cases.xlsx", "Unit Tests & API", api_rows, {"Frontend Statement Coverage (%)": cov_pct})
    if args.only in (None, "validation"):
        build_category_workbook("Validation_300_Test_Cases.xlsx", "Validation Tests", val_rows)
    if args.only in (None, "deployment"):
        build_category_workbook("Deployment_300_Test_Cases.xlsx", "Deployment Status", dep_rows)
    if args.only in (None, "performance"):
        build_category_workbook("Performance_300_Test_Cases.xlsx", "Load Testing & Performance", perf_rows, {
            "K6 Virtual Users": 100,
            "Requests Per Second (RPS)": perf_meta["rps"],
            "Average Latency (ms)": perf_meta["avg"],
            "P95 Latency (ms)": perf_meta["p95"],
        })
    if args.only is not None:
        print(f"Generated category Excel workbook for --only={args.only}")
        return

    # Compute exact category summaries (using valid Excel <=31-char tab titles matching required worksheets)
    cat_pairs = [
        ("Selenium — Website Tests", sel_rows, "Selenium Website Tests"),
        ("Appium — Android Tests", app_rows, "Appium Android Tests"),
        ("Unit Tests — API", api_rows, "Unit & API Tests"),
        ("Validation Tests", val_rows, "Validation Tests"),
        ("Deployment Status", dep_rows, "Deployment Tests"),
        ("Load Testing — Performance", perf_rows, "Performance Tests"),
    ]
    cat_stats = []
    for name, rows, sheet in cat_pairs:
        p = sum(1 for r in rows if r["status"] == "PASS")
        f = sum(1 for r in rows if r["status"] == "FAIL")
        b = sum(1 for r in rows if r["status"] == "BLOCKED")
        e = sum(1 for r in rows if r["status"] == "EXCLUDED")
        n = sum(1 for r in rows if r["status"] == "NOT EXECUTED")
        ex = p + f
        cat_stats.append({
            "name": name,
            "sheet": sheet,
            "total": len(rows),
            "executed": ex,
            "passed": p,
            "failed": f,
            "blocked": b,
            "excluded": e,
            "notExecuted": n,
            "passPct": round((p / ex) * 100, 2) if ex else 0.0,
        })

    tot_passed = sum(c["passed"] for c in cat_stats)
    tot_failed = sum(c["failed"] for c in cat_stats)
    tot_blocked = sum(c["blocked"] + c["notExecuted"] for c in cat_stats)
    tot_excluded = sum(c["excluded"] for c in cat_stats)
    tot_exec = tot_passed + tot_failed
    tot_pass_pct = round((tot_passed / tot_exec) * 100, 2) if tot_exec else 0.0

    # Determine honest deployment readiness
    non_perf_fails = sum(c["failed"] for c in cat_stats if "Performance" not in c["name"])
    if non_perf_fails > 0:
        overall_ready = "NOT DEPLOYMENT READY (CRITICAL FAILURES DETECTED)"
    elif tot_blocked > 0:
        overall_ready = "NOT READY (REQUIRED TESTING BLOCKED OR INCOMPLETE)"
    elif tot_failed > 0:
        overall_ready = "CONDITIONAL (PERFORMANCE SLA BREACHES DETECTED)"
    else:
        overall_ready = "DEPLOYABLE"

    # Build Master 14-sheet Excel Report: CodeConnect_Master_Test_Report.xlsx
    wb = Workbook()
    ws_exec = wb.active
    ws_exec.title = "Executive Summary"
    ws_exec.merge_cells("A1:H1")
    ws_exec["A1"] = "CodeConnect Complete QA, Validation & Performance Master Report (1,800 Cases)"
    ws_exec["A1"].font = TITLE_FONT
    ws_exec["A1"].fill = NAVY_HEADER
    ws_exec["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws_exec.row_dimensions[1].height = 32

    meta = [
        ("Project Name", "CodeConnect — Real-Time Collaborative Developer Platform", "Generated At", now_str),
        ("Total Inventory", "=COUNTA('All 1800 Test Cases'!A2:A1801)", "Executed Cases", "=COUNTIF('All 1800 Test Cases'!K2:K1801,\"PASS\")+COUNTIF('All 1800 Test Cases'!K2:K1801,\"FAIL\")"),
        ("Passed Cases", "=COUNTIF('All 1800 Test Cases'!K2:K1801,\"PASS\")", "Failed Cases", "=COUNTIF('All 1800 Test Cases'!K2:K1801,\"FAIL\")"),
        ("Blocked Cases", "=COUNTIF('All 1800 Test Cases'!K2:K1801,\"BLOCKED\")+COUNTIF('All 1800 Test Cases'!K2:K1801,\"NOT EXECUTED\")", "Excluded Cases", "=COUNTIF('All 1800 Test Cases'!K2:K1801,\"EXCLUDED\")"),
        ("Actual Pass %", "=IF(D3=0,0,ROUND(B4/D3*100,2))", "Deployment Readiness", overall_ready),
    ]
    for r_i, tup in enumerate(meta, start=2):
        ws_exec.append([tup[0], tup[1], "", tup[2], tup[3]])
        style_row(ws_exec, r_i)
        ws_exec[f"A{r_i}"].fill = META_LABEL
        ws_exec[f"A{r_i}"].font = Font(bold=True, name="Calibri")
        ws_exec[f"D{r_i}"].fill = META_LABEL
        ws_exec[f"D{r_i}"].font = Font(bold=True, name="Calibri")

    ws_exec.append([])
    ws_exec.append(["Category", "Inventory", "Passed", "Failed", "Blocked", "Excluded", "Executed", "Pass %"])
    style_header(ws_exec, 8, SUB_HEADER)
    for idx, c in enumerate(cat_stats, start=9):
        ws_exec.append([c["name"], c["total"], c["passed"], c["failed"], c["blocked"] + c["notExecuted"], c["excluded"], c["executed"], c["passPct"]])
        style_row(ws_exec, idx, zebra=(idx % 2 == 0))
    set_widths(ws_exec, [32, 14, 12, 12, 12, 12, 14, 14])

    chart = BarChart()
    chart.type = "col"
    chart.grouping = "stacked"
    chart.title = "CodeConnect 1,800 Test Cases by Category"
    chart.y_axis.title = "Cases"
    chart.add_data(Reference(ws_exec, min_col=3, min_row=8, max_col=5, max_row=14), titles_from_data=True)
    chart.set_categories(Reference(ws_exec, min_col=1, min_row=9, max_row=14))
    chart.width = 20
    chart.height = 11
    ws_exec.add_chart(chart, "A17")

    # Sheet 2: All 1800 Test Cases
    ws_all = wb.create_sheet("All 1800 Test Cases")
    write_case_rows(ws_all, all_rows)

    # Sheets 3..8: Category Summaries
    for _, rows, sheet_name in cat_pairs:
        ws_cat = wb.create_sheet(sheet_name)
        write_case_rows(ws_cat, rows)

    # Sheets 9..12: Status Slices
    for slice_name, pred in [
        ("Passed Test Cases", lambda r: r["status"] == "PASS"),
        ("Failed Test Cases", lambda r: r["status"] == "FAIL"),
        ("Blocked Test Cases", lambda r: r["status"] in ("BLOCKED", "NOT EXECUTED")),
        ("Excluded Test Cases", lambda r: r["status"] == "EXCLUDED"),
    ]:
        ws_sl = wb.create_sheet(slice_name)
        filtered = [r for r in all_rows if pred(r)]
        write_case_rows(ws_sl, filtered)

    # Sheet 13: Failure Analysis (live failures + historical root-cause audit)
    ws_def = wb.create_sheet("Failure Analysis")
    ws_def.append([
        "Finding ID",
        "Test Case ID",
        "Category",
        "Root-Cause Class",
        "Screen / API",
        "Severity",
        "Priority",
        "Evidence / Actual Result",
        "Remediation Status",
        "Timestamp",
    ])
    style_header(ws_def, 1, NAVY_HEADER)
    defects = [r for r in all_rows if r["status"] == "FAIL"]

    def classify_failure(row):
        act = (row.get("actualResult") or "").lower()
        scr = (row.get("screenOrApi") or "").lower()
        if "socket" in scr or "socket" in act:
            return "7. Socket.IO failures"
        if "auth" in scr or "jwt" in act or "401" in act:
            return "5. Authentication failures"
        if "login_duration" in act or "dashboard_duration" in act or "budget" in act or "target <=" in act:
            return "1. Application performance issues"
        if "mongo" in act or "db" in act:
            return "6. Database bottlenecks"
        if "timeout" in act or "econnrefused" in act or "network" in act:
            return "8. Network or environment issues"
        if "500" in act or "status" in act:
            return "2. API response failures"
        return "10. Test automation bugs"

    row_cursor = 2
    if not defects:
        ws_def.append([
            "AUDIT-CLEAR",
            "ALL-1800",
            "All Categories",
            "Zero Active Failures",
            "Full Stack + K6 + Socket.IO",
            "Low",
            "Low",
            f"All executed test cases passed cleanly (Passed={tot_passed}/{len(all_rows)}, Errors=0, Avg={perf_meta['avg']}ms).",
            "ACTIVE PASS",
            now_str,
        ])
        style_row(ws_def, row_cursor, status_col=9)
        row_cursor += 1
    else:
        for d in defects:
            ws_def.append([
                d["defectId"],
                d["testCaseId"],
                d["category"],
                classify_failure(d),
                d["screenOrApi"],
                d["severity"],
                d["priority"],
                d["actualResult"],
                "OPEN FAIL",
                d["executionDate"],
            ])
            style_row(ws_def, row_cursor, zebra=(row_cursor % 2 == 0))
            row_cursor += 1

    # Add documented historical investigation baseline for the prior 105-failure audit
    historical_audit = [
        ("RCA-HIST-01", "PERF-001..015", "Load Testing — Performance", "1. Application performance issues", "POST /api/auth/login", "High", "High", "100 VUs called synchronous pure-JS bcryptjs (cost=12, ~300ms) on every loop iteration, saturating Node CPU and pushing global avg latency to 3891.45ms.", "RESOLVED (bcrypt cost=10 + session login cadence + atomic updateOne)", now_str),
        ("RCA-HIST-02", "PERF-016..135", "Load Testing — Performance", "6. Database bottlenecks", "Dashboard / Projects / Rooms / Messages", "High", "High", "8+ un-leaned Mongoose queries per dashboard request, full CodingRoom.code payload transfer, and missing compound indexes slowed concurrent reads.", "RESOLVED (.lean() + compound indexes + bounded room list)", now_str),
        ("RCA-HIST-03", "PERF-031..120", "Load Testing — Performance", "4. Invalid test data", "K6 Setup Pool & Shared Room", "Medium", "High", "Single shared test user & single room caused unbounded per-user project bloat and hot room contention during 60s load.", "RESOLVED (20-user sharded VU pool + 10 rooms + cleanup deletes)", now_str),
        ("RCA-HIST-04", "PERF-001..150", "Load Testing — Performance", "10. Test automation bugs", "evaluate-perf-300.js / run-performance-test.js", "Medium", "Medium", "Local Node runner lacked metricTrends mapping so all endpoints inherited global avg (3891.45ms); Socket.IO used only 5 post-load pings.", "RESOLVED (per-endpoint Trends + 30-sample Socket.IO percentiles)", now_str),
    ]
    for item in historical_audit:
        ws_def.append(list(item))
        style_row(ws_def, row_cursor, zebra=(row_cursor % 2 == 0))
        row_cursor += 1
    set_widths(ws_def, [14, 15, 24, 28, 28, 11, 11, 56, 32, 22])

    # Sheet 14: Performance Metrics
    ws_perf = wb.create_sheet("Performance Metrics")
    ws_perf.merge_cells("A1:I1")
    ws_perf["A1"] = "CodeConnect 100-VU x 60s Performance & Endpoint Latency Telemetry"
    ws_perf["A1"].font = TITLE_FONT
    ws_perf["A1"].fill = NAVY_HEADER
    ws_perf["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws_perf.row_dimensions[1].height = 28

    perf_thresh_ok = perf_meta["avg"] > 0 and perf_meta["avg"] <= 300 and perf_meta["errPct"] < 5
    perf_thresh_label = "PASS (Meets <=300ms Avg SLA)" if perf_thresh_ok else "THRESHOLD BREACH"
    global_kpis = [
        ("Virtual Users", 100, "Duration (sec)", 60),
        ("Total Requests", perf_meta["totalReqs"], "Failed Requests", perf_meta["failedReqs"]),
        ("Requests Per Second (RPS)", perf_meta["rps"], "Error Percentage (%)", perf_meta["errPct"]),
        ("Avg Response Time (ms)", perf_meta["avg"], "Min / Med (ms)", f"{perf_meta['min']} / {perf_meta['med']}"),
        ("P90 / P95 / P99 (ms)", f"{perf_meta['p90']} / {perf_meta['p95']} / {perf_meta['p99']}", "Max Response Time (ms)", perf_meta["max"]),
        ("Socket.IO Avg RTT (ms)", perf_meta["socketRttMs"], "Performance Threshold Status", perf_thresh_label),
    ]
    for idx_k, (k1, v1, k2, v2) in enumerate(global_kpis, start=2):
        ws_perf.append([k1, v1, "", k2, v2])
        style_row(ws_perf, idx_k)
        ws_perf[f"A{idx_k}"].fill = META_LABEL
        ws_perf[f"A{idx_k}"].font = Font(bold=True, name="Calibri")
        ws_perf[f"D{idx_k}"].fill = META_LABEL
        ws_perf[f"D{idx_k}"].font = Font(bold=True, name="Calibri")

    ws_perf.append([])
    ws_perf.append(["Endpoint / Metric Key", "Avg (ms)", "Min (ms)", "Median (ms)", "P90 (ms)", "P95 (ms)", "P99 (ms)", "Max (ms)", "RPS"])
    style_header(ws_perf, 9, SUB_HEADER)
    ep_rows = perf_meta.get("endpointMetrics") or []
    for idx_e, ep in enumerate(ep_rows, start=10):
        label = ep.get("endpoint") or ep.get("metricKey") or "endpoint"
        ws_perf.append([
            label,
            round(float(ep.get("avgMs", ep.get("avg", 0))), 2),
            round(float(ep.get("minMs", ep.get("min", 0))), 2),
            round(float(ep.get("medianMs", ep.get("med", 0))), 2),
            round(float(ep.get("p90Ms", ep.get("p(90)", 0))), 2),
            round(float(ep.get("p95Ms", ep.get("p(95)", 0))), 2),
            round(float(ep.get("p99Ms", ep.get("p(99)", 0))), 2),
            round(float(ep.get("maxMs", ep.get("max", 0))), 2),
            round(float(ep.get("rps", perf_meta["rps"])), 2),
        ])
        style_row(ws_perf, idx_e, zebra=(idx_e % 2 == 0))
    set_widths(ws_perf, [30, 14, 12, 14, 12, 12, 12, 12, 12])
    if ep_rows:
        pchart = BarChart()
        pchart.type = "col"
        pchart.title = "Endpoint Avg & P95 Response Time (ms)"
        pchart.y_axis.title = "Milliseconds"
        last_ep_row = 9 + len(ep_rows)
        pchart.add_data(Reference(ws_perf, min_col=2, min_row=9, max_col=2, max_row=last_ep_row), titles_from_data=True)
        pchart.add_data(Reference(ws_perf, min_col=6, min_row=9, max_col=6, max_row=last_ep_row), titles_from_data=True)
        pchart.set_categories(Reference(ws_perf, min_col=1, min_row=10, max_row=last_ep_row))
        pchart.width = 22
        pchart.height = 11
        ws_perf.add_chart(pchart, f"A{last_ep_row + 2}")

    # Sheet 14: Deployment Readiness
    ws_ready = wb.create_sheet("Deployment Readiness")
    ws_ready.append(["Verification Pillar", "Target Cases", "Passed", "Failed", "Blocked / Not Run", "Status", "Notes"])
    style_header(ws_ready, 1, NAVY_HEADER)
    for i, c in enumerate(cat_stats, start=2):
        st = "FAIL" if c["failed"] > 0 else ("BLOCKED" if (c["blocked"] + c["notExecuted"]) > 0 else "PASS")
        notes = f"Pass rate {c['passPct']}%"
        if "Unit Tests" in c["name"]:
            notes += f" | Vitest coverage {cov_pct}%"
        elif "Performance" in c["name"]:
            notes += f" | RPS={perf_meta['rps']}, avg={perf_meta['avg']}ms, p95={perf_meta['p95']}ms"
        ws_ready.append([c["name"], c["total"], c["passed"], c["failed"], c["blocked"] + c["notExecuted"], st, notes])
        style_row(ws_ready, i, status_col=6, zebra=(i % 2 == 0))
    ws_ready.append(["OVERALL DEPLOYMENT RECOMMENDATION", 1800, tot_passed, tot_failed, tot_blocked, overall_ready, f"Executed={tot_exec}/1800 ({tot_pass_pct}% pass)"])
    style_row(ws_ready, 8, status_col=6)
    set_widths(ws_ready, [34, 14, 12, 12, 18, 38, 48])

    wb.save(OUT_DIR / "CodeConnect_Master_Test_Report.xlsx")

    # Dashboard & JSON summary for GitHub Summary + Artifacts
    generate_github_pages_dashboard(cat_stats, perf_meta, cov_pct, overall_ready, now_str)
    summary_payload = {
        "generatedAt": now_str,
        "totalCases": len(all_rows),
        "executedCases": tot_exec,
        "passedCases": tot_passed,
        "failedCases": tot_failed,
        "blockedCases": tot_blocked,
        "excludedCases": tot_excluded,
        "passPercentage": tot_pass_pct,
        "coveragePct": cov_pct,
        "performance": perf_meta,
        "perfThresholdStatus": perf_thresh_label,
        "categories": cat_stats,
        "deploymentReadiness": overall_ready,
    }
    (OUT_DIR / "master-summary.json").write_text(json.dumps(summary_payload, indent=2), encoding="utf-8")
    print(f"Generated 6 category Excel files + CodeConnect_Master_Test_Report.xlsx ({len(all_rows)} cases) + GitHub Pages dashboard.")


if __name__ == "__main__":
    main()
