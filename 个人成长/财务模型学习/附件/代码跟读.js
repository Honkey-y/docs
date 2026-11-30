"use strict";

const walk = (title, input, process, output, details) => ({ title, input, process, output, ...details });
const evidenceTable = (caption, headers, rows) => ({ caption, headers, rows });
const visibleText = (id) => byId(id).textContent.trim();
const visibleRows = (id) => [...byId(id).tBodies[0].rows].map((row) => [...row.cells].map((cell) => cell.textContent.trim()));
const visibleHeaders = (id) => [...byId(id).tHead.rows[0].cells].map((cell) => cell.textContent.trim());

function readSales() {
  const quantity = numberOf("quantity");
  const price = numberOf("price");
  const cost = numberOf("unit-cost");
  const revenue = quantity * price;
  const basicTable = evidenceTable("手上的三个输入", ["输入科目", "成员编码", "值"], [
    ["销量", "Qty", `${quantity} 盒`], ["售价", "UnitPrice", `${price} 元/盒`], ["单位成本", "UnitCost", `${cost} 元/盒`],
  ]);
  return [
    walk("拆成三项数据", "同一门店、月份、渠道下的一笔销售。", "给销量、售价、单位成本分别贴上科目标签。", "一组坐标下有三个不同的输入值。", {
      table: basicTable,
      check: "只改售价时，销量保持原值。后续请求可以用科目找到所需的数据。",
      sources: [["cubeRequest", "CubeQueryForOutVo · 查询 DTO"]],
    }),
    walk("从输入算收入与毛利", `${quantity} 盒、${price} 元/盒、${cost} 元/盒。`, "先算收入和成本，再用收入减成本。", `收入 ${money(revenue)}，毛利 ${money(revenue - quantity * cost)}。`, {
      label: "教学计算",
      snippet: `Revenue     = ${quantity} × ${price} = ${revenue}\nCost        = ${quantity} × ${cost} = ${quantity * cost}\nGrossProfit = Revenue − Cost  = ${revenue - quantity * cost}`,
      check: "项目里的计算取决于模型配置与脚本。对外查数时，从模型标识和查询表达式开始找数据。",
      sources: [["cubeApi", "CubeDataController.queryCubeData"], ["mdxApi", "MdxScriptCalculationController · 计算任务入口"]],
    }),
    walk("区分确认收入和实际收款", `1 月完成销售，收款时间选择 ${labelOf("collect")}。`, "按业务发生与款项到账分别记入对应期间。", "当月收入与当月现金收到的数可能不同。", {
      table: evidenceTable("同一笔销售的三个观察位置", visibleHeaders("statements"), visibleRows("statements")),
      check: "把收款改到 2 月再看。1 月利润表的该笔收入不动，1 月末应收和现金流发生变化。",
    }),
  ];
}

function readCoordinate() {
  const dims = [
    ["组织", "Entity", "entity_code", "entity"], ["期间", "Period", "period_code", "period"],
    ["渠道", "Channel", "channel_code", "channel"], ["科目", "Account", "account_code", "account"],
    ["场景", "Scenario", "scenario_code", "scenario"], ["版本", "Version", "version_code", "version"],
    ["财年", "Year", "year_code", "year"], ["产品", "Product", "product_code", "product"],
  ];
  const entity = valueOf("entity");
  const channel = valueOf("channel");
  return [
    walk("把标签写成坐标", "上方选择的八个维度成员。", "看看每种标签写在事实表的哪一列，再把要查的成员放过去。", "得到完整的条件集。", {
      table: evidenceTable("当前坐标与教学列", ["维度", "成员值", "教学列名"], dims.map(([name, key, column, field]) => [
        `${name} ${key}`, valueOf(field) || "待选", column,
      ])),
      check: "改一个月份，坐标中的 Period 会变。售价和销量使用不同 Account。实际列名从模型元数据读取。",
      sources: [["cubeFactory", "CubeFactory.create · 建出模型对象"], ["sqlBuilder", "SqlGenerateAbstract.getMainSql · getDatatableColumn"]],
    }),
    walk("展开父成员", `组织 ${entity || "待选"}，渠道 ${channel}。`, "查看成员树，再决定父级覆盖哪些叶子。", "得到要查的店和渠道名单。", {
      table: evidenceTable("课堂成员展开", ["维度", "原选择", "查询候选"], [
        ["Entity", entity || "待选", entity === "TotalEntity" ? "E01、E02" : entity || "待选"],
        ["Channel", channel, channel === "TotalChannel" ? "Retail、Wholesale" : channel],
      ]),
      check: "TotalChannel 会展开到两个业务渠道，NoChannel 是单独的成员。",
      sources: [["dimensionApi", "DimensionQueryController.selectDimensionMemberByNameFunctionBatch"], ["dimensionService", "DimensionService.dealParentDimensions"]],
    }),
    walk("读取坐标并解释空值", "已展开的成员与其余固定坐标。", "用相同条件筛选事实后再按科目计算。", visibleText("coordinate-result"), {
      label: "课堂数据的对照查询",
      snippet: `E02 + M02 + Wholesale + P01 + Qty → 0 盒\nE02 + M02 + Wholesale + P02 + Qty → 缺记录`,
      check: "选择西店、2 月、批发和销量，再切换 P01 与 P02。对照值和记录状态两项。",
      sources: [["cubeApi", "CubeDataController.queryCubeData"], ["cubeQuery", "QueryCubeDataService.query"]],
    }),
  ];
}

function readFactLayout() {
  const filters = { entity: valueOf("entity"), period: "all", channel: valueOf("channel"), product: valueOf("product") };
  const filtered = findRows(filters);
  const facts = filtered.flatMap((row) => [
    [row.entity, row.period, row.channel, filters.product, "Qty", row.quantity, "盒"],
    [row.entity, row.period, row.channel, filters.product, "UnitPrice", row.price, "元/盒"],
    [row.entity, row.period, row.channel, filters.product, "UnitCost", row.unitCost, "元/盒"],
  ]);
  return [
    walk("对照两行事实与一行报表", "东店、原味饼干、零售、2026、Budget、V1 的销量。", "以“每条逻辑记录一个期间、一个科目”拆开输入。", "M01 与 M02 各一条事实，报表显示在同一销量行。", {
      table: evidenceTable("固定口径下的两条销量事实", ["组织", "科目", "期间", "金额或数量"], [
        ["E01", "Qty", "M01", "10 盒"], ["E01", "Qty", "M02", "12 盒"],
      ]),
      check: "切换报表行列，只会改变两个数字摆放的位置。案例使用逻辑逐行存储；实际模型可以按不同的物理粒度存数。",
      sources: [["cubeFactory", "CubeFactory.create · 查看数据表绑定和 cubeType"]],
    }),
    walk("看当前口径的源数据", `组织 ${filters.entity}，渠道 ${filters.channel}，产品 ${filters.product}。`, "用背景条件筛选，再拆成销量、售价、单位成本三种输入。", `本次取到 ${facts.length} 条教学逻辑事实。`, {
      table: evidenceTable("当前口径的输入事实 · 财年 2026 · Budget · V1", ["组织", "期间", "渠道", "产品", "科目", "值", "单位"],
        facts.length ? facts : [["无记录", "—", "—", "—", "—", "—", "—"]]),
      check: "选东店与零售，两个月共 6 条输入事实。只关心销量时筛选 Qty，只剩 2 条。",
      sources: [["cubeFactory", "CubeFactory.create"], ["aggs", "BuCubeAggregation.getSqls · 按模型类型选择生成器"]],
    }),
    walk("把数据摆到报表上", `${labelOf("layout")}，${labelOf("axes")}。`, "用行键和列键找到格子。分析视图汇总叶子后计算收入、成本和毛利。", "同一批数字可以换一种排法显示。", {
      table: evidenceTable("当前报表的行、列和格子", visibleHeaders("budget-grid"), visibleRows("budget-grid")),
      label: "查阅真实实现时关注的数据",
      snippet: "工作簿区域 → QueryDistrictParamDTO → Dynamic Query\n                                          ↓\n                     行列顺序与成员匹配 ← DistrictDataDTO",
      check: "在这页切换行列。核对东店 1 月零售在两种布局中的金额是否相同。",
      sources: [["districtRead", "QueryDataService.queryDistrictInfo"], ["districtQuery", "DeepTableServiceImpl.getDistrictDataDTO"]],
    }),
  ];
}

function readDistrict() {
  const local = valueOf("runtime") === "local";
  return [
    walk("先确定真实运行形态", `${labelOf("runtime")}的区域参数列表。`, "DeepTable 通过 FinancialModelGateway 访问财务模型。", local ? "本地适配转换请求与响应。" : "独立 HTTP V3 发送请求并解包 ZIP 响应。", {
      label: "对应当前选择的调用链",
      snippet: visibleText("district-route"),
      check: "给 QueryDataService.queryDataFromFinancialV3 打断点，查看 financialModelGateway 的实际实现类。",
      sources: [["districtRead", "QueryDataService.queryDataFromFinancialV3"],
        local ? ["localGateway", "LocalFinancialModelGateway.queryDistrictData"] : ["httpGateway", "FinancialModelHttpClient.queryDistrictDataV3"]],
    }),
    walk("追维度到实际 SQL 生成器", "区域行列与固定条件、成员和模型列映射。", "选聚合器与 SQL 生成器，分开准备选择列、过滤条件和分组列。", "执行器接到已组装的 SQL。", {
      label: "源码方法顺序 · ClickHouse 行存汇总示例",
      snippet: "CubeFactory.create\n  → BuCubeAggregation.getSqls\n  → BuCkDataOnRowSumSqlGenerateImpl\n  → SqlGenerateAbstract.getMainSql\n  → buildSqlWithWhereItems",
      check: "在 getMainSql 里查看 whereItems。找出实际列名、成员编码及最终 AND 条件。请结合运行的 Cube 类型与配置选择分支。",
      sources: [["districtQuery", "DeepTableServiceImpl.query"], ["aggs", "BuCubeAggregation.getSqls"], ["sqlBuilder", "SqlGenerateAbstract.getMainSql"]],
    }),
    walk("查清缺记录、零和错误", "同一组查询坐标，可能得到零值、空范围或错误。", "从授权后的成员范围、查询返回和回填分别核对。", "找到哪个边界先改变了语义。", {
      table: evidenceTable("上方可以复现的四种情况", ["查询场景", "成员准备", "结果"], [
        ["P02", "可查；产品为 P02", "无匹配事实记录"],
        ["西店 2 月批发", "E02 在授权内", "返回明确的 0"],
        ["角色只看东店却查西店", "组织交集为空", "课堂路径到此结束"],
        ["区域配置无效", "配置校验失败", "不会进入事实查询"],
      ]),
      check: "实际环境核对区域权限、数据隐藏和请求选项之后，再判断一个空白格的原因。",
      sources: [["districtQuery", "DeepTableServiceImpl.queryDistrictData"], ["districtResult", "DistrictDataDTO"]],
    }),
  ];
}

function readSave() {
  const input = valueOf("edit-quantity") || "未输入";
  return [
    walk("定位要修改的格子", "东店 1 月零售，科目 Qty。", "把这个格子的全套标签和新数装进请求，再查这个人能不能改。", `待写入值 ${input} 盒，权限为 ${labelOf("write-access")}。`, {
      label: "教学请求片段",
      snippet: JSON.stringify({ entity: "E01", period: "M01", channel: "Retail", product: "P01", year: "2026",
        scenario: "Budget", version: "V1", account: "Qty", value: input }, null, 2),
      check: "看实际的保存 DTO 时，先确定行、单元格坐标和明确的数值字段。",
      sources: [["workbookSave", "WorkbookDataSaveService · 构造保存数据"]],
    }),
    walk("请求校验与业务保存", "表格的保存请求和数据范围。", "走网关进财务模型保存服务，再按具体验证、执行路由和权限处理。", "返回会告诉你有没有保存成功。某行失败时再对照那一行。", {
      label: "统一运行下的一条调用链",
      snippet: "WorkbookDataSaveService\n  → FinancialModelGateway.saveSpreadsheet\n  → LocalFinancialModelGateway.saveSpreadsheet\n  → SpreadsheetSaveApplicationService.save\n  → ReactSpreadsheetService.saveV2",
      check: "对同一个格子分别尝试允许和禁止写入。核对业务反馈和存储值，再看失败归属。",
      sources: [["localGateway", "LocalFinancialModelGateway.saveSpreadsheet"], ["modelSave", "SpreadsheetSaveApplicationService.save"], ["saveErrors", "ReactSpreadsheetService.appendErrorMsg"]],
    }),
    walk("写后读回和审计", "保存调用完成。", "按原坐标刷新，并在审计启用时核对旧值和新值。", visibleText("save-result"), {
      table: evidenceTable("当前写入与回读证据", ["观察点", "值"], [
        ["事实层已保存", visibleText("stored-quantity")], ["格子已读回", visibleText("display-quantity")],
        ["按本课公式重算的收入", visibleText("display-revenue")], ["审计", visibleText("audit-result")],
      ]),
      check: "单看提交反馈不能确认读到了新值。记录同一坐标的写前与写后结果。",
      sources: [["modelSave", "SpreadsheetSaveApplicationService"], ["cubeApi", "CubeDataController · 查询边界"]],
    }),
  ];
}

function readSql() {
  return [
    walk("选择事实表和执行方式", "模型和各维度、数据源、模型类型。", "CubeFactory 解析已绑定的数据表，聚合器按数据源、Cube 类型和条件选 SQL 生成器。", "本课采用 ClickHouse 路径来理解查数。", {
      table: evidenceTable("定位数据库时应记录", ["项目", "获取位置"], [
        ["实际表名", "模型的数据表绑定和路由"], ["数据源", "CubeFactory.create 中的 dataSync 分支"],
        ["聚合实现", "模型配置与 Cube 类型"], ["本课表名", "lesson_fact"],
      ]),
      check: "换成科目列或期间列模型时，对照 BuCubeAggregation 选了哪个生成器。",
      sources: [["cubeFactory", "CubeFactory.create"], ["aggs", "BuCubeAggregation.getSqls"]],
    }),
    walk("把成员条件拼成查询", `组织 ${labelOf("entity")}，渠道 ${labelOf("channel")}，期间 ${labelOf("period")}。`, "选择列与汇总表达式。将各维条件组装成 WHERE，再按期间分组。", "一条随筛选条件改变的教学 SQL。", {
      label: "当前筛选下的教学 SQL",
      snippet: visibleText("sql"),
      check: "真实实现可对照 getMainSql 中的 selectItems 和 whereItems，再跟到 buildSqlWithWhereItems。",
      sources: [["rowSql", "BuCkDataOnRowSumSqlGenerateImpl · ClickHouse 行存分支"], ["sqlBuilder", "SqlGenerateAbstract.getMainSql / buildSqlWithWhereItems"]],
    }),
    walk("用明细复算结果", `${visibleRows("sql-rows").length} 条命中事实记录。`, "数据库按期间合计，并将结果交给提取或回填层。", "每个期间返回一条分组合计。", {
      table: evidenceTable("当前 SQL 的分组结果", visibleHeaders("sql-totals"), visibleRows("sql-totals")),
      check: "调试时保存实际生成 SQL、查询标识和结果。把请求总耗时与数据库执行时间分别记录。",
      sources: [["ckQuery", "CkCubeDatasource.query"], ["clickHouse", "ClickHouseServiceImpl.select"]],
    }),
  ];
}

function readPeriod() {
  const period = valueOf("period");
  return [
    walk("从事实读当期和期末", `选择${labelOf("period")}，口径为${labelOf("view")}。`, "收入按当期或累计计算，现金余额取指定月末。", `收入 ${visibleText("period-revenue")}，现金余额 ${visibleText("cash-balance")}。`, {
      table: evidenceTable("用于计算的两个月原始数据", visibleHeaders("time-rows"), visibleRows("time-rows")),
      check: period === "M02" ? "核对 478 来自 228 + 250。2 月末余额直接读 70。" : "1 月的年初累计与当期相同。月末现金只取 1 月末快照。",
    }),
    walk("确认模型的期间与视图", "同一 Period，可能查询当期视图或累计视图。", "先从配置和请求判断 View 与 Period，再找所用的聚合实现。", "形成该科目的期间分组与汇总口径。", {
      table: evidenceTable("读代码时检查的三项", ["项", "要核对的内容"], [
        ["Period", "请求选了哪个期间，它会展开到哪些底层期间"],
        ["View", "当期或累计视图，以及期间视图表"],
        ["科目口径", "是期间流量、期末余额，还是该模型的自定义计算"],
      ]),
      check: "在 CubeFactory.create 看 getAutoCalculation 和 View 类型如何影响聚合器。",
      sources: [["cubeFactory", "CubeFactory.create · 期间视图与聚合器"]],
    }),
    walk("计算任务与写回", "任务入口收到脚本与执行条件。", "任务按脚本分支执行；需要写入时核对实际写入路径和批处理。", "可以分别看任务说了什么、小账多了什么。", {
      label: "真实入口和后续观察位置",
      snippet: "POST /mdx/task/execution\n  → MdxScriptCalculationController.execution\n  → mdxScriptCalculationService.execution\n需要写回时对照执行 SQL、目标表与同坐标回读",
      check: "拿到任务成功结果后，先找实际写入分支，再观察事实表与回读值。",
      sources: [["mdxApi", "MdxScriptCalculationController.execution"], ["mdxStage", "MdxStagingBatchExecutor.execute · 批次写入路径"]],
    }),
  ];
}

function readElimination() {
  return [
    walk("把集团数拆出来源", "两家公司个别金额与内部交易。", "先简单相加，再按对账结果记录抵销。", checked("eliminate") ? "本次应用 20 元抵销。" : "本次未应用抵销。", {
      table: evidenceTable("当前对照表", visibleHeaders("consolidated"), visibleRows("consolidated")),
      check: "若买卖两方差 2 元，先对照对手方、期间和凭证。现在切换“内部单据匹配”可看到结果变化。",
    }),
    walk("读分录请求的范围", "已核对的分录与目标 Cube。", "通过分录模板身份和过账模型信息确定本批范围。", "下一步按写入参数执行过账。", {
      label: "当前内财 DTO 中可以核对的字段",
      snippet: "JournalPostingRequestDTO\n  journalName\n  journalFolderId\n  journalPath\n  journalType\n  journalServerName\n  journalPostingCubeInfos",
      check: "查看 journalPostingCubeInfos 如何给某个模型提供本次范围。借贷金额与字段映射还要看模板及本次分录数据。",
      sources: [["memoryApi", "CubeDataController · /cube-data/journal-posting"], ["journalRequest", "JournalPostingRequestDTO"]],
    }),
    walk("追分录如何变成事实", "过账请求和目标合并模型。", "读取分录数据与模型配置，组装候选写入，再看任务如何保存。", "得到过账结果，按同一范围对照合并报表。", {
      check: "从 journalPosting 跟到保存实际数据。要定位自动抵销计算，沿该合并配置和脚本继续查。",
      sources: [["postings", "JournalPostingServiceImpl.journalPosting"], ["memoryQuery", "CubeDataServiceImpl · 存数和查询"]],
    }),
  ];
}

function readMemory() {
  const route = valueOf("route");
  const memory = route === "memory";
  const path = route === "ck"
    ? "CubeDataController.queryCubeData\n  → QueryCubeDataService.query → 聚合器与数据源"
    : route === "mapped"
      ? "CubeDataController.generalQueryCubeData\n  → generalPollingQuery → innerGeneralPollingQuery\n  → innerGeneralPollingQueryFromFinanceModel"
      : "CubeDataController.generalQueryCubeData\n  → generalPollingQuery → innerGeneralPollingQuery\n  → generalQueryCubeData2 → 事实缓存的相关分支";
  return [
    walk("从入口判断落到哪一边", labelOf("route"), "确认目标服务、查数接口和内财的合并配置映射。", "得到本次要追的数据路径。", {
      label: "对应上方选择的入口",
      snippet: path,
      check: "两个服务都可以出现 /cube-data/query。读日志时连服务名、实际请求类型及数据源一起看。",
      sources: route === "ck" ? [["cubeApi", "财务模型 CubeDataController.queryCubeData"], ["cubeQuery", "QueryCubeDataService.query"]]
        : [["memoryApi", "内财 CubeDataController.generalQueryCubeData"], ["memoryQuery", "CubeDataServiceImpl.innerGeneralPollingQuery"]],
    }),
    walk("跟冷加载和索引", memory ? `选择本地索引，教学装载源为 ${labelOf("loader")}。` : "当前选择由财务模型执行查询。", "内财本地分支用空间、应用和实际表名找条目。缺失时装载并构建索引。", "同一进程后续查询可从缓存取候选事实。", {
      table: evidenceTable("会影响内财装载的输入", ["输入", "效果"], [
        ["space · app · actualTableName", "区分不同空间、应用和绑定表的事实缓存"],
        ["dataSync == 1", "CubeDataLoaderProxy 选择 ClickHouse"],
        ["其他 dataSync", "该装载方法选择 MySQL"],
        ["已有缓存条目", "按条件查询现有事实索引"],
      ]),
      check: "在 getOrLoadCubeDataCache 看加载时机。用 updateIndex 看读到的行怎样进入索引。",
      sources: [["memoryCache", "CubeCacheDataServiceImpl.getOrLoadCubeDataCache"], ["memoryLoader", "CubeDataLoaderProxy.loadAllData"], ["memoryIndex", "CubeCacheMetaData.updateIndex"]],
    }),
    walk("验证冷热与写后读取", "上方依次执行查询、写入与再次查询。", "记录命中、加载和返回值，再对照读写节点和实际数据源。", `最近读到 ${visibleText("returned")}。`, {
      table: evidenceTable("本页模拟计数", ["观察点", "当前结果"], [
        ["数据库读", visibleText("db-reads")], ["索引构建", visibleText("index-builds")],
        ["索引命中", visibleText("index-hits")], ["最近操作", byId("memory-trace").firstElementChild?.textContent ?? "未执行"],
      ]),
      check: "先查两次，再写 11 并读回。真实分支要核对 addOrUpdate 是否满足更新已有缓存的条件，以及其他节点何时可见。",
      sources: [["memoryCache", "CubeCacheDataServiceImpl.addOrUpdate"], ["memoryQuery", "CubeDataServiceImpl · 写入路径"]],
    }),
  ];
}

function readPerformance() {
  return [
    walk("选入口记录同一批请求", labelOf("load"), "固定并发、数据量、窗口及读写比例。把业务失败和超时也计入。", "获得可对比的模拟基线。", {
      table: evidenceTable("当前场景的基线", ["指标", "本次观察"], [
        ["吞吐量", visibleText("throughput")], ["失败率", visibleText("error-rate")],
        ["P95", visibleText("p95")], ["P99", visibleText("p99")],
      ]),
      check: "重复实验先对齐接口、数据和负载。压测入口中核对分派、记录和采样方法。",
      sources: [["pressure", "CubeDataQueryPressTestHandler"], ["cubeApi", "CubeDataController.queryCubeData"]],
    }),
    walk("拆开实际代码的计时段", "收入相同的两次请求，响应大小和格子数可能不同。", "把所用的接口路径分成模型准备、解析、SQL、结果提取和传输。", visibleText("bottleneck-note"), {
      label: "底板取数源码中已有的 StopWatch 观察点",
      snippet: "cube合并、单元格表达式拼装\n单元格解析，组装查询入参DTO\n单元格分组合并表达式\n查询/匹配\n返回结果添加单元格维度表达式（按条件）",
      check: "上方代表轨迹只用来找线索。按请求标识连接服务日志和数据库计划，再观察多个慢请求。",
      sources: [["cubeQuery", "QueryCubeDataService.queryTableBaseplateV2"], ["httpGateway", "FinancialModelHttpClient.queryDistrictDataV3 · 编解码计时"]],
    }),
    walk("选一个可验证的优化", "一组口径相同的对照请求与分阶段观测。", "为最耗时的阶段选候选，改变一个变量重新对照。", "得到数据正确性和延迟收益的证据。", {
      table: evidenceTable("观察现象后先去哪里", ["现象", "首先核对"], [
        ["成员准备占比高", "实际成员范围、缓存键与命中率"],
        ["SQL 扫描多", "查询计划和实际扫描行"],
        ["响应体大", "提取、回填行列、序列化和传输"],
        ["读写混合排队", "队列、连接池、写入和热点资源"],
      ]),
      check: "同口径比较开关前后正确性、P95/P99、失败、资源和写后可见时间。",
      sources: [["modelCache", "CacheService · 现有元数据缓存"], ["ckQuery", "CkCubeDatasource.query"]],
    }),
  ];
}

function readCache() {
  return [
    walk("先对上缓存对象和键", "报表元数据、维度成员、事实值或完整查询结果。", "确认值的复用范围，再确定键、容量和失效事件。", "定位能安全复用的内容。", {
      table: evidenceTable("查源码时先确认是哪一层", ["缓存对象", "源码入口", "需核对"], [
        ["模型/元素", "CacheService", "应用、元素身份与路径"],
        ["文件查询结果", "FileCacheServiceImpl", "报表条件和适用范围"],
        ["内财事实索引", "CubeCacheDataServiceImpl", "space、app 与实际表名"],
      ]),
      check: "同名模型、不同用户权限或不同期间时，确认结果是否符合各自作用域。",
      sources: [["modelCache", "CacheService"], ["fileCache", "FileCacheServiceImpl"], ["memoryCache", "CubeCacheDataServiceImpl.getKeyByColum"]],
    }),
    walk("追写后失效与旧回填", `沙盘策略为${labelOf("guard")}。`, "让旧请求停在回填前，等写入及失效完成，再释放旧请求。", "比较数据库、缓存和随后读到的值。", {
      table: evidenceTable("当前竞态观察值", ["观察点", "值"], [
        ["数据库", visibleText("db-value")], ["甲节点缓存", visibleText("cache-value")], ["下一读观测", visibleText("observed-value")],
      ]),
      check: "失效后的代次核对属于本页实验。源码先找实际缓存清除和跨节点通知，再写一次可重复的测试。",
      sources: [["modelCache", "CacheService.clearCacheByElement"], ["dimEvent", "DimensionUpdateConsumer"], ["nodeCache", "FinancialModelAllNodesServiceImpl"]],
    }),
    walk("验证过期、通知和新值时间", `过期沙盘时钟 ${visibleText("ttl-time")}，状态 ${visibleText("ttl-value")}。`, "分开做过期、主动失效、后到的旧回填三个实验。", "记录本节点和其他节点各自首次看见新值的时间。", {
      label: "跨节点测试应记录",
      snippet: "写入完成时点 → 事件到达时点 → 实例甲首次新值\n                              → 实例乙首次新值",
      check: "在上方“试一次缓存过期”先读、推进两秒后再读。实际 TTL 以当前配置为准。",
      sources: [["dimEvent", "DimensionUpdateConsumer · 清理维度本地缓存"], ["nodeCache", "FinancialModelAllNodesServiceImpl · 跨实例协调"]],
    }),
  ];
}

function readIncident() {
  return [
    walk("从最接近接口的证据开始", labelOf("incident"), "固定坐标，把单格、动态区域、底板批量对照在一起。", "先确认底板的哪一层开始缺少值。", {
      label: visibleText("evidence-title"),
      snippet: visibleText("evidence"),
      check: visibleText("incident-note"),
      sources: [["workbookApi", "WorkbookControllerV2.querySheetBaseplateCellData"], ["baseplateQuery", "BaseplateQueryService.queryData4Baseplate"]],
    }),
    walk("上游已经有数时追回填", "同批次财务模型原始响应已有目标数值。", "核对工作簿收集的格子、临时格标识和最终回填坐标。", "找到正常格与异常格开始走散的步骤。", {
      table: evidenceTable("建议对照的四列", ["阶段", "目标格", "对照格"], [
        ["请求", "完整维度表达式", "完整维度表达式"],
        ["财务模型响应", "临时格标识与值", "临时格标识与值"],
        ["工作簿回填", "原始格与查找键", "原始格与查找键"],
      ]),
      check: "上方选“上游有值，底板缺值”，点“看结果键”。把 cell-07 和 cell-70 标在代码链路上。",
      sources: [["workbookQuery", "WorkbookManageServiceImplV2.querySheetBaseplateCellData"], ["httpGateway", "FinancialModelHttpClient.queryData4Baseplate"]],
    }),
    walk("上游缺值时追提取和匹配", "同批次财务模型未返回值。", "对照合并表达式、SQL 范围、原始 SQL 行和提取键，再查原格匹配。", "得到可复现的错位证据。", {
      label: "当前源码的底板取数方向",
      snippet: "preciseQueryCubeDataV2\n  → QueryCubeDataService.queryTableBaseplateV2\n  → StaticReportService.mergeCube / query\n  → 原格与结果匹配",
      check: "先跑目标单格、单格加对照格、原批量。保持授权、目标坐标和模型选项一致。",
      sources: [["cubeApi", "CubeDataController.preciseQueryCubeDataV2"], ["cubeQuery", "QueryCubeDataService.queryTableBaseplateV2"], ["staticReport", "StaticReportService.mergeCube / query"]],
    }),
  ];
}

const readingTracks = [
  ["看一笔业务怎样变成可查询的数据。上面改值，下方会用同一组输入。", readSales],
  ["对照维度名、成员和事实表条件。先看坐标，再核对成员树。", readCoordinate],
  ["先看两个月的小账，再看报表怎么摆这两个数。", readFactLayout],
  ["上方用数据走完整条链路。这里对照真实代码，看每一步可以在哪个方法停下来。", readDistrict],
  ["跟着一个可写格看输入、事实表已写入的值和刷新后的回显。", readSave],
  ["把找数的条件、写好的 SQL 和找到的账摆在一起看。", readSql],
  ["看期间条件怎样改变查询结果，再判断计算任务是否留下写入。", readPeriod],
  ["先对账，再从合并模板、分录请求和过账入口往下查。", readElimination],
  ["用同一格对照执行位置。看内财如何装载事实并复用索引。", readMemory],
  ["把模拟压测的观察值放回真实接口与计时点。", readPerformance],
  ["沿缓存对象、事件与读回验证。上面的时间线改变时，下面的观察值随之更新。", readCache],
  ["用同一目标格从响应追到 SQL 与映射，记录证据和下一步。", readIncident],
];

const plainSteps = [
  ["先记卖了几盒、每盒卖多少钱、每盒花多少钱。三个数各有自己的名字。",
    "收入就是卖出的盒数乘每盒的售价。减掉做这些饼干的钱，就是毛利。",
    "饼干今天卖出去，钱可以下个月才收到。两件事分开记。"],
  ["给数字贴全标签，像写全收件地址。只写“10”还不知道是哪个数。",
    "选“集团”时，把集团下面的店名单摊开。数据库用店的编码去找账。",
    "找到一张写着 0 的账，和找不到那张账，是两种情况。"],
  ["东店 1 月一张销量纸条，2 月又一张。报表把两个数字放到一条横线上。",
    "先按店、月份和渠道去找纸条。每张纸条只写一个科目的值。",
    "把行和列换一下，就像把纸转个方向。同样的数会搬到另一个位置。"],
  ["一张找数的纸条要交给财务模型。看两种运行方式交给了谁。",
    "Java 先记下去哪张表、找什么、要什么条件，再把这些拼成一句给数据库的话。",
    "先问有没有这家店，再问有没有这条账。找到写着 0 的账，格子里才会有 0。"],
  ["要改哪个格子？先把门店、月份和指标写对，再附上要改的新值。",
    "把新数字交给保存服务。系统会检查这个人有没有权改这一格。",
    "保存后再问一次原来的格子。查回 11，就知道这一格看到了新值。"],
  ["先看看小账存在哪张表。模型里有这张表的名字和数据源。",
    "像写找物清单一样写 SQL。先写去哪里，再写挑哪几行，最后写怎么算。",
    "把数据库找到的账按月份加起来。加出来的数可以用明细重新算一遍。"],
  ["一月和二月卖的钱可以加。二月末剩的钱直接看二月末那一格。",
    "问“二月卖了多少”和“到二月一共卖了多少”，是两种问法。",
    "一段计算可能只给答案，也可能把答案写回小账。查小账就能确认有没有写。"],
  ["东店卖给西店的饼干还是在同一家里，要从整家的收入和成本里各减一次。",
    "分录就是一张改账单。先写清是哪张单子，要改哪一本账。",
    "改账单交出去后，再去合并报表查一次，看两家合起来的数。"],
  ["同一个数可以每次去库里拿，内财也可以先把一份拿到手边。",
    "第一次要搬账本，还要做一张目录。下次先看目录，就知道往哪里找。",
    "把旧值改成新值，再分别查几次。看看什么时候能读到新的。"],
  ["先数每秒做完几件事，再看比较慢的那些人等了多久。",
    "给每一步单独计时。先看是在找标签、查数据库，还是把数字搬回表里时变慢。",
    "找到了慢的一步，只改一个地方，然后用同样的题目重新测一次。"],
  ["缓存就是把常用的一份抄本放在手边。记清这份抄本是谁的、写了什么。",
    "原账改成了 11。旧抄本晚回来时，先看看上面写的还是不是最新一版。",
    "有的抄本到点就作废。有的要等别人通知。分别试，然后记下什么时候看到 11。"],
  ["跟着同一格走，沿途都看一眼。找到数字从哪一步开始不见。",
    "上游已经找到了数，就去看它回到了哪个格子。",
    "上游也缺数，就看找数条件和数据库原样回了什么。"],
];

const [readingIntro, getReadingSteps] = readingTracks[lessonIndex];
const readingExcerpts = [
  ["cubeGuard"], [null, "dimensionBatch"], ["cubeIdentity"],
  ["districtCall", "sqlBuild"], [null, "localSave"], ["sqlBranch", "sqlBuild"],
  [null, "viewSelect"], [null, "postingRequest"], [null, "memoryLoad"],
  [null, "pressTimer"], [null, "dimEvict"], [null, null, "pressTimer"],
];
const menu = byId("codewalk-menu");
let currentReadingStep = 0;

function renderReading(steps = getReadingSteps()) {
  const step = steps[currentReadingStep];
  setText("codewalk-title", step.title);
  setText("codewalk-plain", plainSteps[lessonIndex][currentReadingStep]);
  setText("codewalk-input", step.input);
  setText("codewalk-process", step.process);
  setText("codewalk-output", step.output);
  setText("codewalk-check", step.check);
  setText("codewalk-snippet-label", step.label ?? "");
  setText("codewalk-snippet", step.snippet ?? "");
  byId("codewalk-snippet-label").hidden = !step.snippet;
  byId("codewalk-snippet-box").hidden = !step.snippet;
  byId("codewalk-data-container").hidden = !step.table;
  if (step.table) {
    setText("codewalk-data-caption", step.table.caption);
    fillTable("codewalk-data", step.table.headers, step.table.rows);
  }

  showSourceExample("codewalk-excerpt", readingExcerpts[lessonIndex][currentReadingStep]);

  const sources = (step.sources ?? []).map(([key, label]) => {
    const item = document.createElement("li");
    item.append(createSourceLink(key, label));
    return item;
  });
  byId("codewalk-sources").replaceChildren(...sources);
  byId("codewalk-sources").hidden = sources.length === 0;
  for (const [index, button] of [...menu.querySelectorAll("button")].entries()) {
    if (index === currentReadingStep) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  }
}

setText("code-reading-intro", readingIntro);
const initialSteps = getReadingSteps();
initialSteps.forEach((step, index) => {
  const item = document.createElement("li");
  const button = textNode("button", `${index + 1}. ${step.title}`);
  button.type = "button";
  button.addEventListener("click", () => {
    currentReadingStep = index;
    renderReading();
    announce(`代码跟读。${step.title}。`);
  });
  item.append(button);
  menu.append(item);
});
renderReading(initialSteps);

const mainLab = byId("lab-title").closest("section");
for (const event of ["input", "change", "click"]) {
  mainLab.addEventListener(event, () => renderReading());
}
