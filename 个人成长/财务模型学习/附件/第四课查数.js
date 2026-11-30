"use strict";

function lessonFour() {
  const cases = {
    shop: { entity: "E01", channel: "Retail", product: "P01", period: "M01" },
    group: { entity: "TotalEntity", channel: "Retail", product: "P01", period: "M01" },
    all: { entity: "TotalEntity", channel: "TotalChannel", product: "P01", period: "M01" },
    empty: { entity: "E01", channel: "Retail", product: "P02", period: "M01" },
    zero: { entity: "E02", channel: "Wholesale", product: "P01", period: "M02" },
    bad: { entity: "E01", channel: "Retail", product: "P01", period: "M01" },
  };
  const phaseNames = ["生成区域请求", "选择调用路径", "展开维度成员",
    "检查事实行", "组装 SQL", "查看数据库结果", "回填工作簿"];
  const panels = [...document.querySelectorAll("[data-district-panel]")];
  const buttons = [...document.querySelectorAll("#query-flow button")];
  const sqlButtons = [...document.querySelectorAll("#build-sql button")];
  const previous = byId("previous-step");
  const next = byId("next-step");
  let phase = 0;
  let sqlPhase = 3;

  function update() {
    const key = valueOf("request");
    const choice = cases[key];
    const local = valueOf("runtime") === "local";
    const allowed = valueOf("visible-entity") === "east" ? ["E01"] : ["E01", "E02"];
    const requested = choice.entity === "TotalEntity" ? ["E01", "E02"] : [choice.entity];
    const entities = requested.filter((entity) => allowed.includes(entity));
    const channels = choice.channel === "TotalChannel" ? ["Retail", "Wholesale"] : [choice.channel];
    const dates = [choice.period];
    const invalid = key === "bad";
    const blocked = invalid || entities.length === 0;
    const last = blocked ? 2 : 6;
    phase = Math.min(phase, last);

    const dimensions = [
      ["Account", "科目", "Revenue", "Revenue", "account_code", "报表的行"],
      ["Period", "期间", choice.period, choice.period, "period_code", "报表的列"],
      ["Entity", "组织", choice.entity, entities.join("、") || "空集合", "entity_code", "整张表的筛选和权限"],
      ["Channel", "渠道", choice.channel, channels.join("、"), "channel_code", "整张表的筛选"],
      ["Product", "产品", choice.product, choice.product, "product_code", "整张表的筛选"],
      ["Scenario", "场景", "Budget", "Budget", "scenario_code", "整张表的筛选"],
      ["Version", "版本", "V1", "V1", "version_code", "整张表的筛选"],
      ["Year", "财年", "2026", "2026", "year_code", "整张表的筛选"],
    ];
    fillTable("district-dimensions", ["维度标签", "从哪来", "原来选的", "最后要查的", "教学列名"], dimensions.map(
      ([name, label, requested, resolved, column, origin]) => [`${label} ${name}`, origin, requested, resolved, column],
    ));

    const facts = budgetRows.map((row, index) => {
      const reasons = [];
      if (!entities.includes(row.entity)) reasons.push("组织");
      if (!channels.includes(row.channel)) reasons.push("渠道");
      if (row.period !== choice.period) reasons.push("期间");
      if (choice.product !== "P01") reasons.push("产品");
      return { ...row, id: `F${String(index + 1).padStart(2, "0")}`, amount: row.quantity * row.price, reasons };
    });
    const hits = facts.filter((row) => row.reasons.length === 0);
    const sum = summarize(hits);
    const amount = sum?.Revenue;
    const label = amount === undefined ? "缺记录" : money(amount);
    const equation = (hits.length ? hits.map((row) => row.amount).join(" + ") : "");
    fillTable("district-facts", ["事实行", "组织", "期间", "渠道", "产品", "收入（元）", "过滤结果"], facts.map(
      (row) => [row.id, row.entity, row.period, row.channel, "P01", row.amount,
        row.reasons.length ? `排除 · ${row.reasons.join("、")}` : "命中"],
    ));
    for (const [index, row] of [...byId("district-facts").tBodies[0].rows].entries()) {
      row.classList.toggle("fact-match", facts[index].reasons.length === 0);
    }
    fillTable("district-db-result", ["period_code", "revenue"], amount === undefined
      ? [["无结果行", "—"]]
      : [[choice.period, amount]]);
    fillTable("district-grid", ["科目", periodLabels[choice.period]], [["收入 Revenue", label]]);
    setText("district-fact-summary", `浏览器内的 8 条收入记录中，${hits.length} 条符合本次所有条件。`);
    setText("district-sum", amount === undefined ? "没有匹配的事实行，本次分组未返回结果。"
      : `${hits.map((row) => row.id).join("、")} 进入同一期间分组。${equation} = ${money(amount)}。`);
    setText("district-grid-note", amount === undefined ? "查数返回无记录，工作簿按当前空值设置显示。"
      : amount === 0 ? "回填 B2 为数值 0。本次有一条明确的零值记录。" : `将 ${label} 回填到 B2，行是收入，列是${periodLabels[choice.period]}。`);

    setText("district-request", JSON.stringify({
      sheet: "预算报表",
      district: "销售收入",
      districtType: invalid ? "99" : "1",
      rowAxis: { Account: "Revenue" },
      columnAxis: { Period: choice.period },
      pov: { Entity: choice.entity, Channel: choice.channel, Product: choice.product, Scenario: "Budget", Version: "V1", Year: "2026" },
    }, null, 2));
    setText("district-route", local
      ? "QueryDataService.queryDataFromFinancialV3\n  → FinancialModelGateway\n  → LocalFinancialModelGateway.queryDistrictData\n  → 本地 DTO 转换 → DeepTableServiceImpl.queryDistrictData"
      : "QueryDataService.queryDataFromFinancialV3\n  → FinancialModelGateway\n  → FinancialModelHttpClient.queryDistrictDataV3\n  → POST /deep-table/query-data-list-V3\n  → DeepTableServiceImpl.queryDistrictData");
    byId("district-members").hidden = invalid;
    setText("district-members-note", invalid ? "财务模型拒绝不支持的区域类型，后续事实查询在此停止。"
      : `选中的店来自 ${choice.entity}，名单是 ${requested.join("、")}。这个角色能看 ${allowed.join("、")}。两张名单都有的店是 ${entities.join("、") || "空集合"}。`);

    const stages = revenueSqlParts({ entities, channels, periods: dates, product: choice.product });
    setText("district-sql", blocked ? "这次没有生成教学 SQL。" : stages.slice(0, sqlPhase + 1).join("\n"));
    setText("district-sql-note", [
      "SELECT 决定取回什么。这里取期间和收入合计，合计列取名为 revenue。",
      "FROM 指向保存待查金额的事实表。这里用教学表名 lesson_fact。",
      "WHERE 将 8 个维度条件逐个用 AND 相连。同一维度下的多个叶子用 IN 表示。",
      "GROUP BY period_code 把同一期间的命中行合成一组。SUM 给出每组的金额。",
    ][sqlPhase]);

    const notes = [
      "先给格子贴标签。左边是收入，上面是月份，剩下的店和渠道也写在纸条上。",
      local ? "都在同一个进程里，表格就把纸条换成财务模型认识的格式，再直接递过去。"
        : "两个服务分开时，用 HTTP 送纸条。这个 V3 接口成功后，用 ZIP 把结果送回来。",
      invalid ? "区域类型配置错误，路径在校验时结束。"
        : entities.length ? "选集团时，先找集团下面的店。再留下这个角色有权看的店。右边就是最后的名单。"
          : "这次选的门店不在这个角色的名单里。课堂演示只走到这里。",
      "这里是小店的账。标签都对上的行标成绿色。其他行会写出原因。",
      "给数据库也写张找数纸条。选 WHERE，看看这张纸条上写了哪几家店。",
      `数据库的结果是 ${label}。回到“事实表”，可以用绿色的行对一次。`,
      "用“收入”和月份找到交叉的小格，再把刚查到的数放回去。",
    ];
    setText("step-note", notes[phase]);
    setText("district-stage-title", phaseNames[phase]);
    previous.disabled = phase === 0;
    next.disabled = phase === last;
    for (const [index, button] of buttons.entries()) {
      button.parentElement.hidden = index > last;
      if (index === phase) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      panels[index].hidden = index !== phase;
    }
    for (const [index, button] of sqlButtons.entries()) button.setAttribute("aria-pressed", String(index === sqlPhase));

    const snippets = [null, "districtCall", invalid ? null : "dimensionBatch", "sqlMembers", "sqlBuild"];
    showSourceExample("district-excerpt", snippets[phase]);
    const sourceOptions = [
      [["districtRead", "QueryDataService.getQueryDistrictParamDTOS"], ["regionRequest", "QueryDistrictParamDTO"]],
      local ? [["financialGateway", "FinancialModelGateway"], ["localGateway", "LocalFinancialModelGateway.queryDistrictData"]]
        : [["httpGateway", "FinancialModelHttpClient.queryDistrictDataV3"], ["districtApi", "DeepTableController.queryDistrictDataV3"]],
      invalid ? [["districtQuery", "DeepTableServiceImpl.queryDistrictData"]]
        : [["dimensionService", "DimensionService.dealParentDimensions"], ["dimensionClient", "DimensionBatchService.queryDimensionMemberV3"]],
      [["cubeFactory", "CubeFactory.create"], ["sqlBuilder", "SqlGenerateAbstract.getMainSql"]],
      [["aggs", "BuCubeAggregation.getSqls"], ["rowSql", "BuCkDataOnRowSumSqlGenerateImpl"], ["sqlBuilder", "SqlGenerateAbstract.buildSqlWithWhereItems"]],
      [["ckQuery", "CkCubeDatasource.query"], ["districtQuery", "DeepTableServiceImpl.query"]],
      [["districtQuery", "DeepTableServiceImpl.getDistrictDataDTO"], ["districtRead", "QueryDataService.queryDistrictInfo"]],
    ][phase];
    byId("district-links").replaceChildren(...sourceOptions.map(([key, label]) => {
      const item = document.createElement("li");
      item.append(createSourceLink(key, label));
      return item;
    }));
    announce(`${phaseNames[phase]}。${notes[phase]}`);
  }

  for (const [index, button] of buttons.entries()) button.addEventListener("click", () => {
    phase = index;
    update();
  });
  previous.addEventListener("click", () => {
    phase -= 1;
    update();
    if (previous.disabled) buttons[phase].focus();
  });
  next.addEventListener("click", () => {
    phase += 1;
    update();
    if (next.disabled) buttons[phase].focus();
  });
  for (const [index, button] of sqlButtons.entries()) button.addEventListener("click", () => {
    sqlPhase = index;
    update();
  });
  for (const id of ["runtime", "request", "visible-entity"]) byId(id).addEventListener("change", update);
  update();
}
