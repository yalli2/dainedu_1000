/* DAINEDU 1000 플랜 — 화면 로직 (데이터는 data.js) */
(function () {
  "use strict";

  /* ---------- 저장 (이 브라우저에만) ---------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem("d1000_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("d1000_" + k, JSON.stringify(v)); } catch (e) {} }
  };
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => (Math.round(n * 10) / 10).toLocaleString("ko-KR");
  const won = n => fmt(n) + "만원";
  const link = (repo, label) => `<a href="${SITE}${repo}/" target="_blank" rel="noopener">${esc(label || repo)}</a>`;

  const PAGES = [
    ["home", "대시보드"], ["plan", "매출 설계"], ["roadmap", "월별 로드맵"], ["weekly", "주간 루틴"],
    ["offers", "HR 상품·메시지"], ["funnel", "마케팅 퍼널"], ["targets", "타깃 리스트"],
    ["scripts", "고객 컨택"], ["crm", "리드 관리"], ["rules", "법·실무"], ["assets", "자산 링크"]
  ];

  /* ---------- 공통 계산 ---------- */
  function engVals() {
    const saved = LS.get("eng", {});
    const v = {};
    Object.keys(ENGINES).forEach(k => {
      v[k] = {};
      ENGINES[k].inputs.forEach(i => { v[k][i.key] = saved[k] && saved[k][i.key] != null ? +saved[k][i.key] : i.val; });
    });
    return v;
  }
  function engSum(v) {
    const r = {
      A: v.A.base,
      B: v.B.annual * v.B.annualFee + v.B.lectures * v.B.lectureFee,
      C: v.C.classes * v.C.hours * v.C.rate * v.C.weeks + v.C.licenses * v.C.licenseFee,
      D: v.D.students * v.D.fee
    };
    r.total = r.A + r.B + r.C + r.D;
    return r;
  }
  function curMonth() {
    const d = new Date();
    const m = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const first = ROADMAP[0].m, last = ROADMAP[ROADMAP.length - 1].m;
    return m < first ? first : m > last ? last : m;
  }
  function rmDone() { return LS.get("rm", {}); }
  function monthProgress(mi) {
    const d = rmDone(), t = ROADMAP[mi].tasks;
    const n = t.filter((_, i) => d[ROADMAP[mi].m + "|" + i]).length;
    return { n, total: t.length, pct: t.length ? Math.round(n / t.length * 100) : 0 };
  }
  function actuals() { return LS.get("act", {}); }
  function actualTotal(m) {
    const a = actuals()[m]; if (!a) return null;
    const s = ["A", "B", "C", "D"].reduce((t, k) => t + (+a[k] || 0), 0);
    return s || null;
  }

  /* ---------- 헤더·네비 ---------- */
  function renderNav() {
    $("#nav").innerHTML = PAGES.map(([id, label]) => `<a href="#${id}" data-p="${id}">${label}</a>`).join("");
  }
  function renderHeroKpi() {
    const s = engSum(engVals());
    const cm = curMonth(), mi = ROADMAP.findIndex(r => r.m === cm);
    const p = monthProgress(mi), act = actualTotal(cm);
    const allTasks = ROADMAP.reduce((t, r) => t + r.tasks.length, 0);
    const allDone = Object.values(rmDone()).filter(Boolean).length;
    $("#heroKpi").innerHTML = [
      ["목표 월 매출", won(TARGET), "2027년 10월 도달 · 이후 유지"],
      ["현재 설계 합계", won(s.total), s.total >= TARGET ? "목표 충족" : "목표까지 " + won(TARGET - s.total)],
      [`${cm.replace("-", ".")} 실적`, act == null ? "미입력" : won(act), `이번 달 목표 ${won(ROADMAP[mi].target)}`],
      ["이번 달 할 일", `${p.n}/${p.total}`, `전체 진행 ${Math.round(allDone / allTasks * 100)}%`]
    ].map(([a, b, c]) => `<div class="kpi"><small>${a}</small><b>${b}</b><div class="s">${c}</div></div>`).join("");
  }

  /* ---------- 대시보드 ---------- */
  function pageHome() {
    const cm = curMonth(), mi = ROADMAP.findIndex(r => r.m === cm), r = ROADMAP[mi];
    const d = rmDone();
    const todo = r.tasks.map((t, i) => ({ t, i })).filter(x => !d[r.m + "|" + x.i]).slice(0, 5);
    const s = engSum(engVals());
    return `
    <h2>대시보드</h2>
    <p class="sub">매일 열어서 ① 이번 달 할 일 ② 이번 주 루틴 ③ 월 실적만 확인하면 됩니다.</p>
    <div class="grid g2">
      <div class="card">
        <div class="spread"><h3>${r.m.replace("-", "년 ")}월 · ${esc(r.title)}</h3><span class="pill">목표 ${won(r.target)}</span></div>
        <p class="muted small" style="margin:0 0 6px">핵심 지표: ${esc(r.kpi)}</p>
        ${todo.length ? todo.map(x => `<label class="check"><input type="checkbox" data-rm="${r.m}|${x.i}"><span>${esc(x.t)}</span></label>`).join("")
          : `<p class="gap-ok"><b>이번 달 할 일을 모두 끝냈습니다.</b> 다음 달 항목을 미리 시작하세요.</p>`}
        <p class="small" style="margin-top:10px"><a href="#roadmap">이번 달 전체 보기 →</a></p>
      </div>
      <div class="card">
        <h3>매출 엔진 설계</h3>
        <div class="total">${won(s.total)}</div>
        ${stackBar(s)}
        <p class="small muted">기반 ${won(s.A)} · B2B ${won(s.B)} · B2G ${won(s.C)} · B2C ${won(s.D)} — <a href="#plan">숫자 바꾸기</a></p>
        <div class="note info small">KCIS 급여는 다인에듀 매출이 아니므로 넣지 않습니다. 기반 매출은 실제 금액으로 꼭 바꿔 주세요.</div>
      </div>
    </div>

    <div class="card sec">
      <div class="spread"><h3>월 목표 vs 실적</h3><span class="muted small">막대 = 실적(엔진별) · 선 = 목표</span></div>
      <div id="actChartBox">${actChart()}</div>
      <div style="overflow-x:auto;margin-top:12px">
      <table id="actTable">
        <thead><tr><th>월</th><th class="num">목표</th>${["A", "B", "C", "D"].map(k => `<th class="num" style="color:${ENGINES[k].color}">${ENGINES[k].name}</th>`).join("")}<th class="num">합계</th><th class="num">달성률</th></tr></thead>
        <tbody>${ROADMAP.map(x => {
          const a = actuals()[x.m] || {}, t = actualTotal(x.m);
          return `<tr><td>${x.m.replace("-", ".")}</td><td class="num">${fmt(x.target)}</td>
            ${["A", "B", "C", "D"].map(k => `<td class="num"><input class="rateIn" style="width:70px" type="number" min="0" step="1" data-act="${x.m}|${k}" value="${a[k] != null ? a[k] : ""}"></td>`).join("")}
            ${actCells(x)}</tr>`;
        }).join("")}</tbody>
      </table></div>
      <p class="small muted">단위: 만원 · 매달 말일에 입력하고, 같은 숫자를 dainedu_budget에도 기록하세요.</p>
    </div>

    <div class="card sec">
      <h3>왜 이 구조인가 — 3줄 요약</h3>
      <ol style="margin:0;padding-left:20px">
        <li><b>시간이 가장 부족한 자원</b>입니다. 국제학교 수업과 겹치지 않도록 1:1 레슨을 늘리는 대신, 이미 만든 사이트를 파는 <b>B2B 연간계약·기관 라이선스</b>로 시간당 매출을 올립니다.</li>
        <li><b>처음 고객은 아는 곳에서</b> 나옵니다. MDHTech·자원봉사센터·노인복지관·예스유학 레퍼런스와 소개가 가장 빠른 길입니다.</li>
        <li><b>무료 파일럿 → 연간계약</b>이 핵심 전환입니다. 사이트의 실시간 결과 도표가 담당자의 보고 자료가 되도록 설계합니다.</li>
      </ol>
    </div>`;
  }

  function actCells(x) {
    const t = actualTotal(x.m);
    return `<td class="num" id="at-${x.m}"><b>${t == null ? "-" : fmt(t)}</b></td><td class="num ${t == null ? "" : t >= x.target ? "gap-ok" : "gap-bad"}" id="ap-${x.m}">${t == null ? "-" : Math.round(t / x.target * 100) + "%"}</td>`;
  }
  function stackBar(s) {
    const tot = Math.max(s.total, 1);
    return `<div class="stack">${["A", "B", "C", "D"].map(k => {
      const w = s[k] / tot * 100;
      return `<div style="width:${w}%;background:${ENGINES[k].color}" title="${ENGINES[k].name} ${won(s[k])}">${w > 9 ? fmt(s[k]) : ""}</div>`;
    }).join("")}</div>
    <div class="legend">${["A", "B", "C", "D"].map(k => `<span><i style="background:${ENGINES[k].color}"></i>${ENGINES[k].name}</span>`).join("")}</div>`;
  }

  function actChart() {
    const W = 900, H = 260, pl = 44, pr = 10, pt = 14, pb = 30;
    const n = ROADMAP.length, bw = (W - pl - pr) / n;
    const max = Math.max(1200, ...ROADMAP.map(r => actualTotal(r.m) || 0));
    const y = v => pt + (H - pt - pb) * (1 - v / max);
    let g = "";
    [0, 250, 500, 750, 1000].forEach(v => {
      g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#eee"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    });
    ROADMAP.forEach((r, i) => {
      const a = actuals()[r.m] || {};
      let acc = 0;
      ["A", "B", "C", "D"].forEach(k => {
        const v = +a[k] || 0; if (!v) return;
        g += `<rect x="${pl + i * bw + bw * .2}" width="${bw * .6}" y="${y(acc + v)}" height="${y(acc) - y(acc + v)}" fill="${ENGINES[k].color}" rx="2"/>`;
        acc += v;
      });
      g += `<text x="${pl + i * bw + bw / 2}" y="${H - 10}" text-anchor="middle">${r.m.slice(2).replace("-", ".")}</text>`;
    });
    const pts = ROADMAP.map((r, i) => `${pl + i * bw + bw / 2},${y(r.target)}`).join(" ");
    g += `<polyline points="${pts}" fill="none" stroke="#1b1830" stroke-width="2" stroke-dasharray="5 4"/>`;
    ROADMAP.forEach((r, i) => { g += `<circle cx="${pl + i * bw + bw / 2}" cy="${y(r.target)}" r="3" fill="#1b1830"/>`; });
    g += `<line x1="${pl}" x2="${W - pr}" y1="${y(TARGET)}" y2="${y(TARGET)}" stroke="#6b4ee6" stroke-width="1.5"/><text x="${W - pr}" y="${y(TARGET) - 5}" text-anchor="end" style="fill:#6b4ee6;font-weight:700">1,000만원</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="월 목표 대비 실적">${g}</svg>`;
  }

  /* ---------- 매출 설계 ---------- */
  function planSummary() {
    const v = engVals(), s = engSum(v), gap = TARGET - s.total;
    return `<div class="spread"><div><small class="muted">설계 합계 (부가세 별도)</small><div class="total">${won(s.total)}</div></div>
        <div style="text-align:right">${gap > 0 ? `<b class="gap-bad">목표까지 ${won(gap)} 부족</b><br><span class="small muted">연간계약 ${Math.ceil(gap / Math.max(v.B.annualFee, 1))}곳 추가 또는 특강 ${Math.ceil(gap / Math.max(v.B.lectureFee, 1))}회 추가</span>` : `<b class="gap-ok">목표 ${won(TARGET)} 충족${gap < 0 ? " (+" + won(-gap) + ")" : ""}</b>`}</div></div>
      ${stackBar(s)}`;
  }
  function pagePlan() {
    const v = engVals(), s = engSum(v);
    const hrs = TIME_BUDGET.reduce((t, x) => t + x.hours, 0);
    return `
    <h2>매출 설계</h2>
    <p class="sub">칸의 숫자를 바꾸면 합계가 바로 다시 계산됩니다. 기본값은 월 1,000만원이 되도록 맞춘 설계안입니다.</p>
    <div class="card"><div id="planSum">${planSummary()}</div>
      <button class="btn sm" id="resetEng" style="margin-top:10px">기본값으로</button>
    </div>
    <div class="grid g4 sec">
      ${Object.keys(ENGINES).map(k => {
        const e = ENGINES[k];
        return `<div class="card eng" style="--c:${e.color}">
          <h3>${e.name}<span id="ev-${k}">${won(s[k])}</span></h3>
          <p class="small muted" style="margin:0 0 8px">${e.sub}</p>
          ${e.inputs.map(i => `<div class="field"><label for="in-${k}-${i.key}">${i.label}</label><span><input id="in-${k}-${i.key}" type="number" step="${i.step}" min="0" data-eng="${k}|${i.key}" value="${v[k][i.key]}"><span class="unit">${i.unit}</span></span></div>`).join("")}
          <p class="small muted" style="margin:10px 0 0">${e.desc}</p>
        </div>`;
      }).join("")}
    </div>

    <div class="card sec">
      <h3>B2B 연간계약 1곳 = 월 약 97만원, 이렇게 나옵니다</h3>
      <table>
        <tr><td>리더십·커뮤니케이션 패키지 (프로그램 5개 × 1만 2천원)</td><td class="num">1인 6만원</td></tr>
        <tr><td>30명 인원 할인 20% → 패키지 할인 30% → 연간 할인 20%</td><td class="num">1인 26,880원</td></tr>
        <tr><td>× 30명</td><td class="num">806,400원</td></tr>
        <tr><td>블렌디드 운영비 (월 2회 실시간 특강) 20만원 × 연간 20% 할인</td><td class="num">160,000원</td></tr>
        <tr><th>월 합계 (부가세 별도) · 연 약 1,160만원</th><th class="num">966,400원</th></tr>
      </table>
      <p class="small muted">${link("request_for_quotation", "견적 사이트")}에서 인원·패키지를 바꿔 고객사별 견적 링크를 만들어 보내세요.</p>
    </div>

    <div class="card sec">
      <h3>시간 예산 — 새로 늘어나는 시간 주 ${fmt(hrs)}시간</h3>
      <table><thead><tr><th>항목</th><th class="num">주당 시간</th><th>계산</th></tr></thead>
      <tbody>${TIME_BUDGET.map(t => `<tr><td>${t.item}</td><td class="num">${t.hours}</td><td class="small muted">${t.note}</td></tr>`).join("")}</tbody></table>
      <div class="note small" style="margin-top:12px">국제학교 수업 시간과 겹치는 평일 낮 강좌는 받지 않는 것을 원칙으로 합니다. 시간이 모자라면 1:1 레슨부터 줄이고 B2B·라이선스로 옮기세요 — 같은 1시간에 버는 돈이 가장 큰 쪽입니다.</div>
    </div>`;
  }

  /* ---------- 로드맵 ---------- */
  let selM = null;
  function pageRoadmap() {
    if (!selM) selM = curMonth();
    const mi = ROADMAP.findIndex(r => r.m === selM), r = ROADMAP[mi], d = rmDone(), p = monthProgress(mi);
    return `
    <h2>월별 로드맵 2026.12 → 2027.12</h2>
    <p class="sub">한 달에 한 화면. 체크하면 대시보드와 진행률에 바로 반영됩니다.</p>
    <div class="months">${ROADMAP.map((x, i) => {
      const pp = monthProgress(i);
      return `<button data-m="${x.m}" class="${x.m === selM ? "on" : ""}"><b>${x.m.replace("-", ".")}</b><small>${esc(x.title)} · ${fmt(x.target)}</small><div class="bar"><i style="width:${pp.pct}%"></i></div></button>`;
    }).join("")}</div>
    <div class="card">
      <div class="spread"><h3>${r.m.replace("-", "년 ")}월 · ${esc(r.title)}</h3><span class="pill">월 매출 목표 ${won(r.target)}</span></div>
      <p class="muted small" style="margin:0 0 8px">핵심 지표: ${esc(r.kpi)}</p>
      <div class="prog"><i style="width:${p.pct}%"></i></div>
      <p class="small muted" style="margin:4px 0 4px">${p.n}/${p.total} 완료</p>
      ${r.tasks.map((t, i) => {
        const k = r.m + "|" + i;
        return `<label class="check ${d[k] ? "done" : ""}"><input type="checkbox" data-rm="${k}" ${d[k] ? "checked" : ""}><span>${esc(t)}</span></label>`;
      }).join("")}
    </div>
    <div class="note info sec small">솔직한 기준: 2027년 1월부터 바로 1,000만원은 어렵습니다. 기업 교육은 '접촉 → 미팅 → 파일럿 → 계약'에 보통 2~3개월이 걸리기 때문입니다. 이 로드맵은 1월 450만원에서 시작해 10월 1,000만원에 도달하고, 11~12월엔 2028 연간계약으로 그 수준을 고정하는 계획입니다.</div>`;
  }

  /* ---------- 주간 루틴 ---------- */
  function weekKey(d) {
    d = d || new Date();
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return t.getUTCFullYear() + "-W" + String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, "0");
  }
  function pageWeekly() {
    const wk = weekKey(), all = LS.get("wk", {}), cur = all[wk] || {};
    const keys = Object.keys(all).sort().reverse().slice(0, 8);
    return `
    <h2>주간 루틴 — 주 8시간</h2>
    <p class="sub">매주 같은 요일에 같은 일을 합니다. 1년 동안 이 표만 지키면 로드맵의 숫자가 따라옵니다.</p>
    <div class="grid g2">
      <div class="card">
        <h3>요일별 할 일</h3>
        ${WEEKLY.map(w => `<div class="day"><div class="d">${w.day}</div><div><b>${esc(w.task)}</b> <span class="pill">${esc(w.time)}</span><div class="small muted">${esc(w.detail)}</div></div></div>`).join("")}
      </div>
      <div class="card">
        <div class="spread"><h3>이번 주 KPI</h3><span class="pill">${wk}</span></div>
        <div class="kpirow muted small"><span>항목</span><span style="text-align:right">실적</span><span style="text-align:right">목표</span></div>
        ${WEEKLY_KPI.map(k => {
          const v = +cur[k.key] || 0;
          return `<div class="kpirow"><span>${k.label}</span><input type="number" min="0" data-wk="${wk}|${k.key}" value="${cur[k.key] != null ? cur[k.key] : ""}"><span style="text-align:right" class="${v >= k.goal ? "gap-ok" : "muted"}">${k.goal}</span></div>`;
        }).join("")}
        <p class="small muted">금요일 저녁에 입력하세요. 목표를 3주 연속 못 채우는 항목이 있으면 그 요일 시간을 30분 늘립니다.</p>
      </div>
    </div>
    <div class="card sec">
      <h3>최근 기록</h3>
      ${keys.length ? `<div style="overflow-x:auto"><table><thead><tr><th>주</th>${WEEKLY_KPI.map(k => `<th class="num">${k.label.split(" ")[0]}</th>`).join("")}</tr></thead>
      <tbody>${keys.map(w => `<tr><td>${w}</td>${WEEKLY_KPI.map(k => { const v = +(all[w] || {})[k.key] || 0; return `<td class="num ${v >= k.goal ? "gap-ok" : ""}">${v}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="muted">아직 기록이 없습니다. 이번 주 금요일부터 입력하세요.</p>`}
    </div>`;
  }

  /* ---------- HR 상품·메시지 ---------- */
  function pageOffers() {
    return `
    <h2>HR 상품·메시지</h2>
    <p class="sub">이미 만든 HR 사이트들이 곧 상품입니다. 처음 문을 여는 '특강'과 매달 돈이 되는 '패키지'로 나눠 팝니다.</p>
    <div class="card">
      <span class="pill">한 줄 소개 (명함·메일 서명·링크드인 헤드라인)</span>
      <p style="font-size:20px;font-weight:800;margin:10px 0 0">${esc(POSITION.oneLiner)}</p>
    </div>
    <div class="grid g2 sec">
      <div class="card"><h3>교두보 시장 ${link("crossing_chasm", "(캐즘 크로서)")}</h3><p style="margin:0">${esc(POSITION.beachhead)}</p>
        <h3 style="margin-top:16px">포지셔닝 문장</h3><p style="margin:0" class="small">${esc(POSITION.statement)}</p></div>
      <div class="card"><h3>브랜드 스크립트 ${link("storybrand", "(스토리브랜드 7)")}</h3>
        <table class="sb7">${POSITION.sb7.map(([a, b]) => `<tr><td>${a}</td><td class="small">${esc(b)}</td></tr>`).join("")}</table></div>
    </div>

    <h3 class="sec">① 문 여는 특강 5종 — 무료 진단 또는 단건 판매</h3>
    <div class="grid g3">${FRONT_OFFERS.map(o => `<div class="card offer">
      <div class="spread"><b>${esc(o.name)}</b><span class="pill">${esc(o.time)}</span></div>
      <p class="small muted" style="margin:6px 0">해결하는 고민: ${esc(o.pain)}</p>
      <p class="small" style="margin:0 0 6px">${esc(o.hook)}</p>
      <p class="small" style="margin:0"><b>${esc(o.price)}</b></p>
      <p class="rp" style="margin:8px 0 0">사이트: ${link(o.repo)}${o.alt ? " · " + link(o.alt) : ""}</p></div>`).join("")}</div>

    <h3 class="sec">② 매달 매출이 되는 패키지 6종 — 2주 파일럿 → 연간계약</h3>
    <div class="grid g3">${CORE_PACKAGES.map(p => `<div class="card offer">
      <b>${esc(p.name)}</b> <span class="pill">${esc(p.who)}</span>
      <p class="small muted" style="margin:8px 0">담당자의 고민: "${esc(p.pain)}"</p>
      <div>${p.programs.map(([n, r]) => `<a class="chip" href="${SITE}${r}/" target="_blank" rel="noopener">${esc(n)}</a>`).join("")}</div>
      <p class="small" style="margin:10px 0 0">${link("request_for_quotation", "이 패키지 견적 만들기 →")}</p></div>`).join("")}</div>

    <div class="note sec small">고객에게는 사이트를 한 번에 하나만 보여 주세요. 담당자가 말한 고민 하나에 맞는 사이트 1개 → 실시간 결과 화면 → 보고서 순서가 가장 잘 팔립니다.</div>`;
  }

  /* ---------- 마케팅 퍼널 ---------- */
  function funnelBox() {
    const rates = LS.get("rates", {});
    const goal = LS.get("fgoal", { contracts: 3, weeks: 40 });
    let need = goal.contracts;
    const lv = FUNNEL.slice().reverse().map(f => {
      const r = f.rate == null ? null : (rates[f.key] != null ? +rates[f.key] : f.rate);
      const cur = need;
      if (r) need = need / (r / 100);
      return { f, r, n: cur };
    }).reverse();
    const top = lv[0].n;
    const colors = ["#c5b6ff", "#a48ef7", "#8a6ff2", "#6b4ee6", "#4b32b8"];
    return `<div class="fun">${lv.map((x, i) => `<div class="lv" style="background:${colors[i]};width:${100 - i * 14}%">${x.f.label} <b>${Math.ceil(x.n)}</b>${x.f.key === "contact" ? "곳" : "건"}<small>${x.f.desc}</small></div>`).join("")}</div>
        <p style="text-align:center;margin:16px 0 0">→ 매주 <b style="font-size:22px;color:var(--pri)">${Math.ceil(top / goal.weeks)}곳</b>에 첫 접촉 <span class="small muted">(연간계약용)</span></p>
        <p class="small muted" style="text-align:center;margin:4px 0 0">주간 루틴의 '접촉 20곳'에는 이 숫자 + 특강·기관·해외진출 몫이 함께 들어 있습니다.</p>`;
  }
  function pageFunnel() {
    const rates = LS.get("rates", {});
    const goal = LS.get("fgoal", { contracts: 3, weeks: 40 });
    return `
    <h2>마케팅 퍼널</h2>
    <p class="sub">'연간계약 몇 곳'을 정하면, 매주 몇 곳에 연락해야 하는지 거꾸로 계산합니다. 전환율은 내 실적으로 고쳐 가세요.</p>
    <div class="grid g2">
      <div class="card">
        <div class="row" style="margin-bottom:14px">
          <label>올해 연간계약 목표 <input class="rateIn" type="number" min="1" id="fgC" value="${goal.contracts}">곳</label>
          <label>영업 기간 <input class="rateIn" type="number" min="1" id="fgW" value="${goal.weeks}">주</label>
        </div>
        <div id="funBox">${funnelBox()}</div>
      </div>
      <div class="card">
        <h3>단계별 전환율 (%)</h3>
        ${FUNNEL.filter(f => f.rate != null).map(f => `<div class="field"><span>${f.label} <span class="small muted">(이전 단계 대비)</span></span><span><input class="rateIn" type="number" min="1" max="100" data-rate="${f.key}" value="${rates[f.key] != null ? rates[f.key] : f.rate}">%</span></div>`).join("")}
        <p class="small muted">기본값은 '전화 먼저 → 소개 → 무료 파일럿' 방식을 가정한 보수적 출발값입니다. 3개월마다 CRM 실적으로 고쳐 넣으세요.</p>
        <p class="small">특강·라이선스·B2C는 이 퍼널 밖에서 함께 나옵니다. 미팅까지 간 곳 중 파일럿을 안 하는 곳에는 <b>특강 단건</b>을 제안하세요.</p>
      </div>
    </div>
    <div class="card sec">
      <h3>채널 7개 — 무엇을, 어떻게</h3>
      <table><thead><tr><th>채널</th><th>역할</th><th>방법</th></tr></thead>
      <tbody>${CHANNELS.map(c => `<tr><td><b>${esc(c.name)}</b></td><td><span class="pill">${esc(c.role)}</span></td><td class="small">${esc(c.how)}</td></tr>`).join("")}</tbody></table>
    </div>
    <div class="card sec">
      <h3>콘텐츠 캘린더 (목요일 루틴)</h3>
      <table><thead><tr><th>주차</th><th>링크드인·블로그 글</th><th>함께 올릴 화면</th></tr></thead><tbody>
        <tr><td>1주</td><td>"교육 담당자 1명 회사가 교육을 운영하는 법" 체크리스트</td><td>dainedu_b2b 패키지 화면</td></tr>
        <tr><td>2주</td><td>신입 3개월 이탈을 줄이는 온보딩 5단계</td><td>퍼스트 바이트 실시간 결과 도표</td></tr>
        <tr><td>3주</td><td>팀장이 처음 됐을 때 가장 많이 하는 실수 (MBTI·에니어그램 관점)</td><td>타입 심포니 팀 결과 화면</td></tr>
        <tr><td>4주</td><td>해외 현장 10년에서 배운 '말이 안 통할 때 일하는 법'</td><td>해외 파견 패키지 · 건설 스페인어</td></tr>
      </tbody></table>
      <p class="small muted">4주 주기로 반복하고, 고객 사례가 생기면 1주차를 사례 글로 바꿉니다.</p>
    </div>`;
  }

  /* ---------- 타깃 ---------- */
  function pageTargets() {
    return `
    <h2>타깃 리스트</h2>
    <p class="sub">12월에 150곳을 만들고, 이후 매주 월요일 30곳씩 추가합니다. 찾은 곳은 바로 '리드 관리'에 넣으세요.</p>
    <div class="grid g2">${TARGETS.map(t => `<div class="card">
      <div class="spread"><h3>${esc(t.seg)}</h3><span class="pill">${t.prio} · ${t.size}</span></div>
      <p class="small" style="margin:0 0 6px"><b>연락할 사람:</b> ${esc(t.who)}</p>
      <p class="small" style="margin:0 0 4px"><b>어디서 찾나</b></p>
      <ul class="small" style="margin:0 0 8px;padding-left:18px">${t.where.map(w => `<li>${esc(w)}</li>`).join("")}</ul>
      <p class="small" style="margin:0"><b>첫 제안:</b> ${esc(t.offer)}</p></div>`).join("")}</div>
    <div class="card sec">
      <h3>좋은 리드 판별 체크 (3개 이상이면 우선 연락)</h3>
      <ul style="margin:0;padding-left:20px">
        <li>직원 50~300명, 인사·총무 담당자가 따로 있다</li>
        <li>최근 1년 안에 채용 공고를 여러 번 냈다 (신입 온보딩 수요)</li>
        <li>복지 제도에 '교육비·자기계발비' 항목이 있다</li>
        <li>해외 법인·현장이 있거나 중남미·스페인 거래가 있다</li>
        <li>기존 출강처·지인과 연결되어 있다 (소개 가능)</li>
        <li>안양에서 차로 40분 안이다 (출강 특강 가능)</li>
      </ul>
    </div>
    <div class="note sec small">${link("auto_marketing", "auto_marketing")}은 '회사 찾기·정리' 용도로만 쓰세요. 웹사이트에서 이메일 주소를 자동으로 모으는 방식은 법으로 금지되어 있습니다 → '법·실무' 탭.</div>`;
  }

  /* ---------- 스크립트 ---------- */
  let selS = null;
  function pageScripts() {
    if (!selS) selS = SCRIPTS[0].id;
    const s = SCRIPTS.find(x => x.id === selS);
    return `
    <h2>고객 컨택 — 첫 전화부터 재계약까지</h2>
    <p class="sub">○○ 부분만 바꿔서 그대로 쓰세요. 순서: ① 전화 → ② 자료 메일 → ③ 팔로업 → ⑦ 미팅 → ⑨ 파일럿 전환 → ⑩ 추천.</p>
    <div class="tabs2">${SCRIPTS.map(x => `<button data-s="${x.id}" class="${x.id === selS ? "on" : ""}">${esc(x.title.split(" ")[0])} ${esc(x.title.replace(/^\S+\s/, "").split("(")[0])}</button>`).join("")}</div>
    <div class="card">
      <div class="spread"><h3>${esc(s.title)}</h3><div class="row"><span class="pill">${esc(s.type)}</span><button class="btn sm pri" id="copyS">복사</button></div></div>
      <pre class="script" id="scriptBody">${esc(s.body)}</pre>
    </div>`;
  }

  /* ---------- CRM ---------- */
  const STAGES = [["lead", "리드", 5], ["contact", "접촉", 10], ["talk", "대화", 20], ["meeting", "미팅", 35], ["pilot", "파일럿", 50], ["proposal", "제안", 65], ["won", "계약", 100], ["hold", "보류", 0]];
  function leads() { return LS.get("crm", []); }
  function pageCrm() {
    const L = leads(), today = new Date().toISOString().slice(0, 10);
    const won_ = L.filter(l => l.stage === "won").reduce((t, l) => t + (+l.value || 0), 0);
    const wt = L.reduce((t, l) => { const st = STAGES.find(s => s[0] === l.stage); return t + (+l.value || 0) * (st ? st[2] : 0) / 100; }, 0);
    const due = L.filter(l => l.next && l.date && l.date <= today && l.stage !== "won" && l.stage !== "hold").length;
    return `
    <h2>리드 관리 (CRM)</h2>
    <p class="sub">모든 연락처는 여기 한 곳에. 저장은 이 브라우저에만 됩니다 — 매주 금요일 CSV로 백업하세요.</p>
    <div class="grid g4">
      <div class="card flat"><small class="muted">전체 리드</small><div class="total" style="font-size:26px">${L.length}</div></div>
      <div class="card flat"><small class="muted">계약 월매출 합계</small><div class="total gap-ok" style="font-size:26px">${won(won_)}</div></div>
      <div class="card flat"><small class="muted">가중 파이프라인</small><div class="total" style="font-size:26px">${won(wt)}</div></div>
      <div class="card flat"><small class="muted">오늘까지 할 연락</small><div class="total ${due ? "gap-bad" : ""}" style="font-size:26px">${due}건</div></div>
    </div>
    <div class="card sec">
      <h3>리드 추가</h3>
      <form id="crmForm" class="crm-form">
        <input name="company" placeholder="회사·기관명 *" required>
        <input name="person" placeholder="담당자 (이름·직함)">
        <input name="channel" placeholder="연락 경로 (대표번호·소개 등)">
        <select name="seg"><option>B2B</option><option>B2G</option><option>해외진출</option><option>B2C</option></select>
        <select name="stage">${STAGES.map(s => `<option value="${s[0]}">${s[1]}</option>`).join("")}</select>
        <input name="value" type="number" min="0" placeholder="예상 월매출(만원)">
        <input name="next" placeholder="다음 행동">
        <input name="date" type="date">
        <select name="consent"><option value="">자료 수신 동의?</option><option>동의함</option><option>요청 자료만</option><option>동의 없음</option></select>
        <input name="memo" placeholder="메모">
        <button class="btn pri" type="submit">추가</button>
      </form>
      <div class="row" style="margin-top:10px">
        <button class="btn sm" id="csvOut">CSV 내보내기</button>
        <button class="btn sm" id="jsonOut">전체 백업(JSON)</button>
        <label class="btn sm">백업 불러오기<input type="file" id="jsonIn" accept=".json" hidden></label>
      </div>
    </div>
    <div class="board sec">${STAGES.map(([id, label, p]) => {
      const items = L.map((l, i) => ({ l, i })).filter(x => x.l.stage === id);
      return `<div class="col"><h4><span>${label}</span><span class="muted">${items.length} · ${p}%</span></h4>
        ${items.map(({ l, i }) => `<div class="lead-c ${l.date && l.date <= today && id !== "won" && id !== "hold" ? "due" : ""}">
          <b>${esc(l.company)}</b>
          <span class="muted">${esc(l.seg)}${l.person ? " · " + esc(l.person) : ""}${l.value ? " · " + fmt(l.value) + "만원" : ""}</span>
          ${l.next ? `<div>→ ${esc(l.next)}${l.date ? " <span class='muted'>(" + l.date.slice(5) + ")</span>" : ""}</div>` : ""}
          ${l.consent ? `<div class="muted">수신: ${esc(l.consent)}</div>` : ""}
          ${l.memo ? `<div class="muted">${esc(l.memo)}</div>` : ""}
          <div class="act"><button data-mv="${i}|-1">◀</button><button data-mv="${i}|1">▶</button><button data-ed="${i}">날짜·행동</button><button data-del="${i}">삭제</button></div>
        </div>`).join("")}</div>`;
    }).join("")}</div>`;
  }

  /* ---------- 법·실무 ---------- */
  function pageRules() {
    return `
    <h2>법·실무 체크</h2>
    <p class="sub">영업을 빨리 하려다 신고·과태료를 받으면 모든 게 늦어집니다. 7가지만 지키세요.</p>
    <div class="grid g2">${RULES.map((r, i) => `<div class="card"><span class="pill">${i + 1}</span><h3 style="margin-top:8px">${esc(r.t)}</h3><p class="small" style="margin:0">${esc(r.d)}</p></div>`).join("")}</div>
    <div class="note sec small">세부 기준은 한국인터넷진흥원(KISA)의 「불법스팸 방지를 위한 정보통신망법 안내서」(2026년 3월 개정본)를 확인하세요. 이 사이트는 법률 자문이 아니며, 애매한 경우 '전화로 묻고 요청받은 자료만 보낸다'를 기본으로 합니다.</div>`;
  }

  /* ---------- 자산 ---------- */
  function pageAssets() {
    return `
    <h2>이미 가진 자산</h2>
    <p class="sub">새로 만들 것보다 이미 있는 것을 쓰는 게 먼저입니다.</p>
    <div class="grid g2">${ASSETS.map(g => `<div class="card asset"><h3>${esc(g.group)}</h3>${g.items.map(([n, r]) => `<a href="${SITE}${r}/" target="_blank" rel="noopener"><span>${esc(n)}</span><span class="muted small">${r} ↗</span></a>`).join("")}</div>`).join("")}</div>`;
  }

  const RENDER = { home: pageHome, plan: pagePlan, roadmap: pageRoadmap, weekly: pageWeekly, offers: pageOffers, funnel: pageFunnel, targets: pageTargets, scripts: pageScripts, crm: pageCrm, rules: pageRules, assets: pageAssets };

  function current() { const h = location.hash.slice(1); return RENDER[h] ? h : "home"; }
  function render() {
    const p = current();
    $("#app").innerHTML = `<section class="page on">${RENDER[p]()}</section>`;
    $$("#nav a").forEach(a => a.classList.toggle("on", a.dataset.p === p));
    renderHeroKpi();
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.rm) { const d = rmDone(); d[t.dataset.rm] = t.checked; LS.set("rm", d); render(); }

    if (t.id === "jsonIn" && t.files[0]) {
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const o = JSON.parse(fr.result);
          ["eng", "rm", "act", "wk", "crm", "rates", "fgoal"].forEach(k => { if (o[k] != null) LS.set(k, o[k]); });
          render(); alert("백업을 불러왔습니다.");
        } catch (err) { alert("파일을 읽지 못했습니다."); }
      };
      fr.readAsText(t.files[0]);
    }
  });
  document.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.eng) {
      const [k, key] = t.dataset.eng.split("|"); const s = LS.get("eng", {}); s[k] = s[k] || {}; s[k][key] = t.value === "" ? 0 : +t.value; LS.set("eng", s);
      const sum = engSum(engVals()); $("#planSum").innerHTML = planSummary();
      ["A", "B", "C", "D"].forEach(x => { const el = $("#ev-" + x); if (el) el.textContent = won(sum[x]); });
      renderHeroKpi();
    }
    if (t.dataset.act) {
      const [m, k] = t.dataset.act.split("|"); const a = actuals(); a[m] = a[m] || {}; a[m][k] = t.value === "" ? null : +t.value; LS.set("act", a);
      const x = ROADMAP.find(r => r.m === m), tmp = document.createElement("tr"); tmp.innerHTML = actCells(x);
      $("#at-" + m).replaceWith(tmp.children[0]); $("#ap-" + m).replaceWith(tmp.children[0]);
      $("#actChartBox").innerHTML = actChart(); renderHeroKpi();
    }
    if (t.dataset.wk) { const [w, key] = t.dataset.wk.split("|"); const a = LS.get("wk", {}); a[w] = a[w] || {}; a[w][key] = t.value === "" ? null : +t.value; LS.set("wk", a); }
    if (t.dataset.rate) { const r = LS.get("rates", {}); r[t.dataset.rate] = Math.min(100, Math.max(1, +t.value || 1)); LS.set("rates", r); $("#funBox").innerHTML = funnelBox(); }
    if (t.id === "fgC" || t.id === "fgW") { LS.set("fgoal", { contracts: Math.max(1, +$("#fgC").value || 1), weeks: Math.max(1, +$("#fgW").value || 1) }); $("#funBox").innerHTML = funnelBox(); }
  });
  document.addEventListener("click", e => {
    const t = e.target.closest("button,[data-m],[data-s]"); if (!t) return;
    if (t.dataset.m) { selM = t.dataset.m; render(); }
    if (t.dataset.s) { selS = t.dataset.s; render(); }
    if (t.id === "resetEng") { LS.set("eng", {}); render(); }
    if (t.id === "copyS") {
      const txt = $("#scriptBody").textContent;
      const done = () => { t.textContent = "복사됨"; setTimeout(() => (t.textContent = "복사"), 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
    }
    if (t.dataset.mv) {
      const [i, d] = t.dataset.mv.split("|").map(Number); const L = leads();
      const si = STAGES.findIndex(s => s[0] === L[i].stage); const ni = Math.min(STAGES.length - 1, Math.max(0, si + d));
      L[i].stage = STAGES[ni][0]; LS.set("crm", L); render();
    }
    if (t.dataset.ed) {
      const i = +t.dataset.ed, L = leads();
      const nx = prompt("다음 행동", L[i].next || ""); if (nx === null) return;
      const dt = prompt("날짜 (예: 2027-01-15)", L[i].date || ""); if (dt === null) return;
      L[i].next = nx; L[i].date = dt; LS.set("crm", L); render();
    }
    if (t.dataset.del) { const i = +t.dataset.del, L = leads(); if (confirm(`'${L[i].company}' 리드를 삭제할까요?`)) { L.splice(i, 1); LS.set("crm", L); render(); } }
    if (t.id === "csvOut") {
      const cols = ["company", "person", "channel", "seg", "stage", "value", "next", "date", "consent", "memo"];
      const head = ["회사", "담당자", "연락경로", "구분", "단계", "예상월매출", "다음행동", "날짜", "수신동의", "메모"];
      const rows = leads().map(l => cols.map(c => `"${String(c === "stage" ? (STAGES.find(s => s[0] === l.stage) || [, l.stage])[1] : l[c] == null ? "" : l[c]).replace(/"/g, '""')}"`).join(","));
      download("dainedu_leads_" + new Date().toISOString().slice(0, 10) + ".csv", "﻿" + [head.join(","), ...rows].join("\n"), "text/csv");
    }
    if (t.id === "jsonOut") {
      const o = {}; ["eng", "rm", "act", "wk", "crm", "rates", "fgoal"].forEach(k => (o[k] = LS.get(k, null)));
      download("dainedu_1000_backup_" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(o, null, 1), "application/json");
    }
  });
  document.addEventListener("submit", e => {
    if (e.target.id !== "crmForm") return;
    e.preventDefault();
    const f = new FormData(e.target), l = {};
    f.forEach((v, k) => (l[k] = v));
    l.value = l.value ? +l.value : 0;
    const L = leads(); L.push(l); LS.set("crm", L); render();
  });
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  window.addEventListener("hashchange", () => { render(); window.scrollTo({ top: $(".hero").offsetHeight, behavior: "smooth" }); });
  renderNav(); render();
})();
