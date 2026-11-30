"use strict";

const byId = (id) => document.getElementById(id);
const numberOf = (id) => byId(id).valueAsNumber;
const valueOf = (id) => byId(id).value;
const checked = (id) => byId(id).checked;
const labelOf = (id) => byId(id).selectedOptions[0].textContent;
const setText = (id, text) => { byId(id).textContent = text; };
const formatNumber = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });
const money = (value) => `${formatNumber.format(value)} 元`;
const percent = (value) => `${formatNumber.format(value)}%`;
const announce = (message) => setText("lab-announcement", message);

const periodLabels = { M01: "1 月", M02: "2 月" };
const entityLabels = { E01: "东店", E02: "西店" };
const channelLabels = { Retail: "零售", Wholesale: "批发" };
const budgetRows = [
  { entity: "E01", period: "M01", channel: "Retail", quantity: 10, price: 10, unitCost: 6 },
  { entity: "E01", period: "M01", channel: "Wholesale", quantity: 4, price: 8, unitCost: 5 },
  { entity: "E02", period: "M01", channel: "Retail", quantity: 8, price: 10, unitCost: 6 },
  { entity: "E02", period: "M01", channel: "Wholesale", quantity: 2, price: 8, unitCost: 5 },
  { entity: "E01", period: "M02", channel: "Retail", quantity: 12, price: 10, unitCost: 6 },
  { entity: "E01", period: "M02", channel: "Wholesale", quantity: 5, price: 8, unitCost: 5 },
  { entity: "E02", period: "M02", channel: "Retail", quantity: 9, price: 10, unitCost: 6 },
  { entity: "E02", period: "M02", channel: "Wholesale", quantity: 0, price: 8, unitCost: 5 },
];
const actualRows = [{ ...budgetRows[0], quantity: 9 }];

function findRows({ entity, period, channel, product = "P01", scenario = "Budget", year = "2026", version = "V1" }) {
  if (product !== "P01" || year !== "2026" || version !== "V1") return [];
  const source = scenario === "Actual" ? actualRows : budgetRows;
  return source.filter((row) => (
    (entity === "TotalEntity" || row.entity === entity)
    && (period === "all" || row.period === period)
    && (channel === "TotalChannel" || row.channel === channel)
  ));
}

function revenueSqlParts({ entities, channels, periods, product }) {
  const quote = (members) => members.map((member) => `'${member}'`).join(", ");
  return [
    "SELECT period_code, SUM(amount) AS revenue",
    "FROM lesson_fact",
    `WHERE year_code = '2026'
  AND scenario_code = 'Budget'
  AND version_code = 'V1'
  AND account_code = 'Revenue'
  AND product_code = '${product}'
  AND entity_code IN (${quote(entities)})
  AND channel_code IN (${quote(channels)})
  AND period_code IN (${quote(periods)})`,
    "GROUP BY period_code",
  ];
}

function summarize(rows) {
  if (!rows.length) return null;
  let revenue = 0;
  let cost = 0;
  let quantity = 0;
  for (const row of rows) {
    quantity += row.quantity;
    revenue += row.quantity * row.price;
    cost += row.quantity * row.unitCost;
  }
  return {
    Revenue: revenue,
    Cost: cost,
    GrossProfit: revenue - cost,
    Qty: quantity,
    UnitPrice: quantity === 0 ? null : revenue / quantity,
    GrossMargin: revenue === 0 ? null : (revenue - cost) / revenue * 100,
  };
}

function textNode(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function fillTable(id, headers, rows) {
  const table = byId(id);
  const cells = headers.map((label) => {
    const cell = textNode("th", label);
    cell.scope = "col";
    return cell;
  });
  table.tHead.rows[0].replaceChildren(...cells);
  const bodyRows = rows.map(([label, ...values]) => {
    const row = document.createElement("tr");
    const title = textNode("th", label);
    title.scope = "row";
    row.append(title);
    for (const value of values) {
      const cell = textNode("td", value);
      if (typeof value === "number") cell.className = "numeric";
      row.append(cell);
    }
    return row;
  });
  table.tBodies[0].replaceChildren(...bodyRows);
}

function watch(ids, render) {
  for (const id of ids) byId(id).addEventListener("input", render);
  render();
}

function moveThrough(flowId, render) {
  const list = [...byId(flowId).children];
  const previous = byId("previous-step");
  const next = byId("next-step");
  let step = 0;
  const update = () => {
    list.forEach((item, index) => {
      if (index === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    previous.disabled = step === 0;
    next.disabled = step === list.filter((item) => !item.hidden).length - 1;
    render(step);
  };
  previous.addEventListener("click", () => {
    if (step > 0) step -= 1;
    update();
    if (previous.disabled) next.focus();
  });
  next.addEventListener("click", () => {
    if (step < list.length - 1) step += 1;
    update();
    if (next.disabled) previous.focus();
  });
  update();
  return () => {
    step = 0;
    update();
  };
}

function lessonOne() {
  const render = () => {
    const quantity = numberOf("quantity");
    const price = numberOf("price");
    const unitCost = numberOf("unit-cost");
    const revenue = quantity * price;
    const cost = quantity * unitCost;
    const grossProfit = revenue - cost;
    const collectLater = valueOf("collect") === "later";
    setText("quantity-value", quantity);
    setText("price-value", price);
    setText("unit-cost-value", unitCost);
    setText("revenue", money(revenue));
    setText("cost", money(cost));
    setText("gross-profit", money(grossProfit));
    setText("gross-margin", revenue === 0 ? "无法计算" : percent(grossProfit / revenue * 100));
    setText("math-note", `${quantity} 盒 × ${price} 元/盒 = ${money(revenue)}收入。收入减成本可得毛利。`);
    fillTable("statements", ["报表", "1 月", "2 月"], [
      ["利润表", `收入 ${money(revenue)}，毛利 ${money(grossProfit)}`, "无这笔销售收入"],
      ["资产负债表", `月末应收 ${money(collectLater ? revenue : 0)}`, "月末应收 0 元"],
      ["现金流量表", `收款 ${money(collectLater ? 0 : revenue)}`, `收款 ${money(collectLater ? revenue : 0)}`],
    ]);
  };
  const ids = ["quantity", "price", "unit-cost", "collect"];
  watch(ids, render);
  for (const id of ids) {
    byId(id).addEventListener("change", () => announce(`1 月收入 ${byId("revenue").textContent}。毛利 ${byId("gross-profit").textContent}。收款时间为 ${labelOf("collect")}。`));
  }
}

function lessonTwo() {
  const ids = ["account", "entity", "scenario", "version", "year", "period", "product", "channel"];
  const members = document.querySelectorAll("[data-member]");
  const render = () => {
    const selected = Object.fromEntries(ids.map((id) => [id, valueOf(id)]));
    const tags = ids.filter((id) => selected[id]).map((id) => (
      textNode("li", `${byId(id).labels[0].textContent} · ${selected[id]}`)
    ));
    byId("coordinates").replaceChildren(...tags);
    for (const member of members) {
      member.setAttribute("aria-pressed", String(selected[member.dataset.dimension] === member.dataset.member));
    }
    let result = "选齐组织和科目后，就能查这个坐标。";
    if (selected.entity && selected.account) {
      const rows = findRows(selected);
      const total = summarize(rows);
      if (!total) {
        result = "无事实记录。检查产品、场景、版本和其他坐标条件。";
      } else {
        const amount = total[selected.account];
        const unit = selected.account === "Qty" ? "盒" : selected.account === "UnitPrice" ? "元/盒" : "元";
        const display = selected.account === "GrossMargin" ? percent(amount) : `${formatNumber.format(amount)} ${unit}`;
        result = amount === null
          ? "分母为 0，这个指标无法计算。"
          : `查询返回 ${display}，使用了 ${rows.length} 条案例记录。`;
      }
    }
    setText("coordinate-result", result);
    announce(result);
  };
  for (const member of members) {
    member.addEventListener("click", () => {
      byId(member.dataset.dimension).value = member.dataset.member;
      render();
    });
  }
  watch(ids, render);
}

function lessonThree() {
  const monthCodes = ["M01", "M02"];
  const analysisMetrics = [["Revenue", "收入（元）"], ["Cost", "成本（元）"], ["GrossProfit", "毛利（元）"]];
  const inputMetrics = [["quantity", "销量（盒）"], ["price", "售价（元/盒）"], ["unitCost", "单位成本（元/盒）"]];
  const render = () => {
    const isEntry = valueOf("layout") === "entry";
    const filters = { entity: valueOf("entity"), channel: valueOf("channel"), product: valueOf("product") };
    const area = monthCodes.map((period) => findRows({ ...filters, period }));
    const leaf = filters.entity !== "TotalEntity" && filters.channel !== "TotalChannel";
    const metrics = isEntry ? inputMetrics : analysisMetrics;
    const grid = metrics.map(([key, name]) => [name, ...area.map((rows) => {
      if (isEntry) {
        if (!leaf) return "选择叶子";
        return rows.length ? rows[0][key] : "待填";
      }
      return rows.length ? summarize(rows)[key] : "缺记录";
    })]);
    if (valueOf("axes") === "metric") {
      fillTable("budget-grid", ["科目", "1 月", "2 月"], grid);
    } else {
      fillTable("budget-grid", ["月份", ...metrics.map(([, name]) => name)],
        monthCodes.map((month, index) => [periodLabels[month], ...grid.map((row) => row[index + 1])]));
    }
    const note = isEntry
      ? leaf ? "销量、售价和单位成本是叶子格的输入，保存练习在第 5 课。" : "选择一家门店和一个渠道，再查看可填报的叶子样表。"
      : "分析表按当前筛选重新计算。缺记录与明确的 0 分开显示。";
    setText("layout-note", note);
    announce(`${labelOf("layout")}。组织为 ${labelOf("entity")}。${note}`);
  };
  watch(["layout", "axes", "entity", "channel", "product"], render);
}

function lessonFive() {
  let displayed = 10;
  let stored = 10;
  const update = (message) => {
    setText("display-quantity", `${displayed} 盒`);
    setText("stored-quantity", `${stored} 盒`);
    setText("display-revenue", money(displayed * 10));
    setText("save-result", message);
    announce(message);
  };
  const input = byId("edit-quantity");
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") byId("save").click();
  });
  byId("save").addEventListener("click", () => {
    if (!input.value) {
      input.focus();
      update("请输入销量，再保存格子。");
      return;
    }
    if (!input.reportValidity()) return;
    if (valueOf("write-access") === "denied") {
      update("保存失败。这个角色不可写，事实值保持原值。");
      return;
    }
    const previous = stored;
    stored = numberOf("edit-quantity");
    if (checked("audit-enabled")) setText("audit-result", `最近审计记录的销量为 ${previous} → ${stored} 盒。`);
    update("模型已保存。请刷新格子，用相同坐标读取。");
  });
  byId("refresh").addEventListener("click", () => {
    displayed = stored;
    update(`刷新完成。用同一坐标读回 ${displayed} 盒。`);
  });
  byId("reset").addEventListener("click", () => {
    displayed = 10;
    stored = 10;
    input.value = 11;
    byId("write-access").value = "allowed";
    byId("audit-enabled").checked = true;
    setText("audit-result", "还没有成功写入的审计。");
    update("已重置。东店 1 月零售销量回到 10 盒。");
  });
}

function lessonSix() {
  const allPeriods = ["M01", "M02"];
  watch(["entity", "channel", "period"], () => {
    const filters = { entity: valueOf("entity"), channel: valueOf("channel"), period: valueOf("period") };
    const rows = findRows(filters);
    const entities = filters.entity === "TotalEntity" ? ["E01", "E02"] : [filters.entity];
    const channels = filters.channel === "TotalChannel" ? ["Retail", "Wholesale"] : [filters.channel];
    const periods = filters.period === "all" ? allPeriods : [filters.period];
    const totals = periods.map((period) => {
      const summary = summarize(rows.filter((row) => row.period === period));
      return [periodLabels[period], summary?.Revenue ?? "缺记录"];
    });
    fillTable("sql-totals", ["期间", "收入（元）"], totals);
    fillTable("sql-rows", ["门店", "月份", "渠道", "收入（元）"], rows.map((row) => [
      entityLabels[row.entity], periodLabels[row.period], channelLabels[row.channel], row.quantity * row.price,
    ]));
    const sql = revenueSqlParts({ entities, channels, periods, product: "P01" }).join("\n");
    setText("sql", sql + "\nORDER BY period_code");
    announce(`匹配 ${rows.length} 行。汇总为 ${totals.map(([period, amount]) => `${period} ${amount} 元`).join("，")}。`);
  });
}

function lessonSeven() {
  const revenue = { M01: 228, M02: 250 };
  const cash = { M01: 50, M02: 70 };
  watch(["period", "view"], () => {
    const period = valueOf("period");
    const ytd = valueOf("view") === "ytd";
    const amount = ytd && period === "M02" ? revenue.M01 + revenue.M02 : revenue[period];
    byId("period-revenue").previousElementSibling.textContent = `${periodLabels[period]}${ytd ? "年初累计收入" : "当期收入"}`;
    setText("period-revenue", money(amount));
    setText("cash-balance", money(cash[period]));
    const note = period === "M02" ? "2 月末现金为 70 元。从 1 月末到 2 月末增加 20 元。"
      : "1 月末现金为 50 元。要计算 1 月现金净变动，还需期初余额或现金流水。";
    setText("period-note", note);
    announce(`${byId("period-revenue").previousElementSibling.textContent} ${money(amount)}。${note}`);
  });
}

function lessonEight() {
  watch(["pairing", "eliminate"], () => {
    const mismatch = valueOf("pairing") === "mismatch";
    const control = byId("eliminate");
    if (mismatch) control.checked = false;
    control.disabled = mismatch;
    const adjustment = control.checked ? -20 : 0;
    fillTable("consolidated", ["指标", "简单相加（元）", "调整（元）", "合并（元）"], [
      ["收入", 180, adjustment, mismatch ? "待对账" : 180 + adjustment],
      ["成本", 108, adjustment, mismatch ? "待对账" : 108 + adjustment],
      ["毛利", 72, 0, mismatch ? "待对账" : 72],
    ]);
    let message = "两家公司的原始数据直接相加时，内销收入与对应的内部采购成本仍在集团数里。";
    if (mismatch) message = "买卖两边差 2 元，先查对手方、期间和凭证。找到原因后再确定如何抵销。";
    else if (control.checked) message = "借记营业收入 20 元，贷记营业成本 20 元。按正数报表口径，收入和成本各减 20 元。";
    setText("elimination-note", message);
    announce(message);
  });
}

function lessonNine() {
  let stored = 10;
  let dbReads = 0;
  let builds = 0;
  let hits = 0;
  let returned = null;
  const indexes = new Map();
  const trace = byId("memory-trace");
  const update = (message) => {
    setText("db-reads", dbReads);
    setText("index-builds", builds);
    setText("index-hits", hits);
    setText("returned", returned === null ? "—" : `${returned} 盒`);
    setText("route-note", message);
    announce(message);
  };
  const addTrace = (message) => {
    trace.prepend(textNode("li", message));
    if (trace.children.length > 5) trace.lastElementChild.remove();
    update(message);
  };
  byId("read").addEventListener("click", () => {
    const route = valueOf("route");
    if (route === "memory") {
      const loader = valueOf("loader");
      if (indexes.has(loader)) {
        hits += 1;
        returned = indexes.get(loader);
        addTrace(`热读从已构建的内存索引取出 ${returned} 盒。`);
      } else {
        dbReads += 1;
        builds += 1;
        indexes.set(loader, stored);
        returned = stored;
        addTrace(`冷读从 ${labelOf("loader")} 装载事实，构建索引并读到 ${returned} 盒。`);
      }
    } else {
      dbReads += 1;
      returned = stored;
      addTrace(route === "ck" ? `财务模型经 ClickHouse 查到 ${returned} 盒。`
        : `命中合并配置映射，转由财务模型查询，读到 ${returned} 盒。`);
    }
  });
  byId("write").addEventListener("click", () => {
    stored += 1;
    const loader = valueOf("loader");
    if (indexes.has(loader)) {
      indexes.set(loader, stored);
      for (const key of indexes.keys()) if (key !== loader) indexes.delete(key);
      addTrace(`本例将持久值更新为 ${stored} 盒，并增量更新当前选中来源的索引。`);
    } else {
      indexes.clear();
      addTrace(`本例将持久值更新为 ${stored} 盒。选中来源的索引将在下一次冷读时装载。`);
    }
  });
  byId("reset").addEventListener("click", () => {
    stored = 10;
    dbReads = 0;
    builds = 0;
    hits = 0;
    returned = null;
    indexes.clear();
    trace.replaceChildren();
    update("已重置。初始事实值为 10 盒，本地索引未装载。");
  });
}

function lessonTen() {
  const baseline = {
    repeat: {
      completed: 1000, failed: 5, p95: 240, p99: 420,
      note: "代表轨迹中，成员解析花了 160 毫秒，数据库花了 45 毫秒。",
      samples: [54, 64, 69, 74, 81, 83, 90, 99, 106, 112, 121, 130, 141, 155, 169, 179, 195, 211, 240, 420],
    },
    scatter: {
      completed: 860, failed: 6, p95: 310, p99: 540,
      note: "代表轨迹中，成员解析花了 55 毫秒，数据库花了 190 毫秒。",
      samples: [80, 91, 102, 103, 121, 149, 150, 151, 162, 173, 188, 211, 212, 222, 230, 241, 278, 289, 310, 540],
    },
    region: {
      completed: 240, failed: 4, p95: 900, p99: 1500,
      note: "代表轨迹中，回填和序列化花了 520 毫秒，数据库花了 180 毫秒。",
      samples: [149, 172, 210, 281, 305, 374, 390, 422, 499, 509, 522, 554, 598, 646, 682, 750, 800, 852, 900, 1500],
    },
    mixed: {
      completed: 760, failed: 19, p95: 480, p99: 1100,
      note: "代表轨迹中有读请求排队和写请求超时。下一步看队列和连接池的占用。",
      samples: [60, 83, 108, 111, 163, 189, 197, 213, 249, 262, 275, 289, 299, 310, 335, 350, 370, 417, 480, 1100],
    },
  };
  const upperLimits = [100, 250, 500, 1000, Infinity];
  const labels = ["0–100 ms", "101–250 ms", "251–500 ms", "501–1,000 ms", "超过 1,000 ms"];
  const chart = byId("histogram");
  watch(["load"], () => {
    const load = baseline[valueOf("load")];
    const speed = `${formatNumber.format(load.completed / 20)} 请求/秒`;
    const errorRate = percent(load.failed / load.completed * 100);
    setText("throughput", speed);
    setText("error-rate", errorRate);
    setText("p95", `${formatNumber.format(load.p95)} 毫秒`);
    setText("p99", `${formatNumber.format(load.p99)} 毫秒`);
    setText("bottleneck-note", load.note);
    const counts = new Array(upperLimits.length).fill(0);
    for (const latency of load.samples) counts[upperLimits.findIndex((limit) => latency <= limit)] += 1;
    const chartRows = counts.map((count, index) => {
      const row = document.createElement("div");
      row.className = "histogram-row";
      const track = document.createElement("span");
      track.className = "histogram-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.className = "histogram-fill";
      fill.style.width = `${count / load.samples.length * 100}%`;
      track.append(fill);
      row.append(textNode("span", labels[index]), track, textNode("span", count));
      return row;
    });
    chart.replaceChildren(chart.querySelector("figcaption"), ...chartRows);
    announce(`${labelOf("load")}每秒完成 ${formatNumber.format(load.completed / 20)} 个请求。失败率为 ${errorRate}。`);
  });
}

function lessonEleven() {
  const reset = moveThrough("race-flow", (step) => {
    const guarded = valueOf("guard") === "version";
    const cached = step === 4 ? guarded ? 11 : 10 : step === 3 && !guarded ? 10 : "空";
    setText("db-value", step === 0 ? 10 : 11);
    setText("cache-value", cached);
    setText("observed-value", step === 4 ? cached : "—");
    const messages = [
      "甲在失效前从数据源读到 10。响应暂缓发布，缓存仍为空。",
      "乙将数据库里的值改为 11。甲还保存着读到的旧快照 10。",
      "乙通知甲使缓存失效。教学演示中，缓存代次从 0 加到 1。",
      guarded ? "甲发现代次已变，丢弃旧值。缓存仍为空。" : "甲把旧快照 10 填回缓存。",
      guarded ? "下一次查询未命中。回源读到并缓存新值 11。" : "下一次查询命中缓存，看到旧值 10。数据库里已经是 11。",
    ];
    setText("race-note", messages[step]);
    announce(messages[step]);
  });
  byId("guard").addEventListener("change", reset);

  let time = 0;
  let expiresAt = -1;
  const updateTTL = (message) => {
    setText("ttl-time", `${time} 秒`);
    setText("ttl-value", expiresAt > time ? "有效" : expiresAt === -1 ? "空" : "已过期");
    setText("ttl-note", message);
    announce(message);
  };
  byId("ttl-read").addEventListener("click", () => {
    if (expiresAt > time) {
      updateTTL(`命中。缓存还剩 ${expiresAt - time} 秒有效时间。`);
    } else {
      expiresAt = time + 2;
      updateTTL("未命中。数据源返回 11，已缓存 2 秒。");
    }
  });
  byId("ttl-advance").addEventListener("click", () => {
    time += 1;
    updateTTL(expiresAt === time ? "有效时间到，下一次读取将回源。" : "模拟时钟前进了 1 秒。");
  });
  byId("ttl-reset").addEventListener("click", () => {
    time = 0;
    expiresAt = -1;
    updateTTL("已重置。读取一次后会建立缓存。");
  });
}

function lessonTwelve() {
  const evidence = {
    request: {
      title: "请求范围",
      content: "模型：饼干销售预算\n坐标：E01 · 2026 · M01 · Budget · V1 · P01 · Retail · Qty\n同一坐标已做单格、动态区域、底板批量三种查询。",
      note: "先确保单格和批量使用同一坐标、角色、运行路由和查询选项。",
    },
    table: {
      title: "DeepTable 响应",
      content: "单格：11\n动态区域：11\n底板批量：目标格缺值，对照格返回 8。",
      note: "底板响应缺少值字段。可以继续追财务模型底板查询的原始响应。",
    },
    financial: {
      title: "财务模型底板原始响应",
      initial: ["暂未取得原始响应。", "同一批次的原始响应可以区分财务模型缺值与 DeepTable 回填缺值。"],
      upstream: ["目标临时格标识 cell-07，数值为 11。", "财务模型查到了值。接下来核对 DeepTable 的临时格标识与原始格子。"],
      extractor: ["已返回 cell-07，目标数值缺失。", "接下来检查合并后的成员范围和 SQL 原始结果，再比较提取键。"],
    },
    members: {
      title: "成员范围",
      content: "组织 E01，期间 M01，渠道 Retail，产品 P01，科目 Qty。对照组的成员专门标记。",
      note: "目标叶子成员已落在案例范围里。成员匹配本身还不能证明事实值能回到原格。",
    },
    cache: {
      title: "缓存证据",
      content: "暂无本次查询的命中、缓存键或写后失效证据。",
      note: "先找值从哪一步消失。只有观察到对应缓存键和命中信息，才能验证缓存假设。",
    },
    db: {
      title: "数据库查询结果",
      initial: ["暂未录到同一次请求的数据库结果。", "先用相同请求取得财务模型底板原始响应。"],
      upstream: ["此分支已有财务模型返回 11 的证据。", "先核对上游结果进入 DeepTable 后的映射。"],
      extractor: ["本次批量 SQL 中，目标坐标返回 11。", "数值在数据库结果中。检查提取和匹配过程中使用的结果键。"],
    },
    mapping: {
      title: "结果键",
      initial: ["未抓到任何原始结果键。", "先获取财务模型底板原始响应，再决定查哪一侧的映射。"],
      upstream: ["模拟记录\n上游返回 cell-07，DeepTable 按 cell-70 查原格。", "两个标识不一致。回到构造临时 ID 和回填的位置验证。"],
      extractor: ["模拟记录\n提取后键：E01/M01/Retail/Qty\n目标格键：E01/M01/Qty/Retail", "两个键的字段顺序不一致。用单格、两格和完整批量复核。"],
    },
  };
  let selected = "request";
  const render = () => {
    const item = evidence[selected];
    const [message, note] = item[valueOf("incident")] ?? [item.content, item.note];
    setText("evidence-title", item.title);
    setText("evidence", message);
    setText("incident-note", note);
    announce(`${item.title}。${note}`);
  };
  for (const key of Object.keys(evidence)) byId(`see-${key}`).addEventListener("click", () => {
    selected = key;
    render();
  });
  byId("incident").addEventListener("change", render);
  render();
}

const lessons = [lessonOne, lessonTwo, lessonThree, () => lessonFour(), lessonFive, lessonSix,
  lessonSeven, lessonEight, lessonNine, lessonTen, lessonEleven, lessonTwelve];
const answers = [
  [90, "正确。1 月已确认销售，月末还有 90 元未收，因此应收账款为 90 元。", "先看 1 月末这笔款是否已经到账，再判断应收余额。"],
  ["1", "正确。渠道需要与门店、期间独立组合，所以建立渠道维度。", "一家店能同时有零售和批发两条记录。试试能单独选择成员的建模办法。"],
  [9.5, "正确。228 元 ÷ 24 盒 = 9.50 元/盒。", "用集团收入除以集团销量。注意单位是元/盒。"],
  ["1", "正确。维度服务在此例中给出参与组织汇总的成员。", "区分成员名单、金额和界面样式。再看查询流程的成员准备一步。"],
  [110, "正确。11 盒 × 10 元/盒 = 110 元。保存后仍要按原坐标读回。", "销量已经变成 11，售价仍为 10 元/盒。再乘一次。"],
  [228, "正确。四条叶子收入相加等于 228 元。", "逐个累加这四笔叶子收入。每笔金额只使用一次。"],
  [478, "正确。1 月 228 元加 2 月 250 元，共 478 元。", "将 1 月和 2 月的当期收入相加。"],
  [160, "正确。东公司 100 元加西公司 80 元，再抵销内部销售 20 元，得到 160 元。", "先算合计收入 180 元，再扣掉 20 元内部销售。"],
  ["0", "正确。已装载同一索引时，本地读可从进程内索引取候选事实。", "试着连续点两次“查一次”，看看第二次是否还会增加索引构建次数。"],
  [38, "正确。760 ÷ 20 = 38 请求/秒。", "本题按所有完成的请求计数，包括失败请求。用 760 除以 20。"],
  ["1", "正确。旧值 10 回填后，下一次命中缓存会读到 10。", "顺着时间线看失效之后的回填步骤，确认甲发布了哪个值。"],
  ["0", "正确。先取财务模型的原始响应，才能判断缺值出现在查询侧还是回填侧。", "从表格响应往上一层找，对照同一次批量调用的原始返回。"],
];

const lessonIndex = Number(document.body.dataset.lesson) - 1;
lessons[lessonIndex]();
const [expected, correctMessage, retryMessage] = answers[lessonIndex];
const form = byId("exercise");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const chosen = form.elements.answer;
  const attempt = typeof expected === "number" ? chosen.valueAsNumber : chosen.value;
  const correct = typeof expected === "number" ? Math.abs(attempt - expected) < 0.000001 : attempt === expected;
  byId("feedback").dataset.kind = correct ? "correct" : "retry";
  setText("feedback", correct ? correctMessage : retryMessage);
});
form.addEventListener("input", () => setText("feedback", ""));
