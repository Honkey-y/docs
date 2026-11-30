"use strict";

const planningSource = (path) => ["deepfos-planning", path];
const memorySource = (path) => ["memory-financial-model-server", "src/main/java/com/proinnova/" + path];
const financialSource = (path) => planningSource("financial-model/src/main/java/com/proinnova/financial/" + path);
const tableSource = (path) => planningSource("deep-table/src/main/java/com/proinnova/deeptable/" + path);

const sourceLocations = {
  cubeApi: financialSource("multireport/rest/CubeDataController.java"),
  cubeRequest: financialSource("multireport/query/forout/CubeQueryForOutVo.java"),
  preciseRequest: financialSource("multireport/query/forout/CubePreciseQueryDTO.java"),
  preciseScript: financialSource("multireport/query/forout/CubePreciseQueryScriptDTO.java"),
  cubeQuery: financialSource("multireport/query/forout/QueryCubeDataService.java"),
  staticReport: financialSource("multireport/query/staticreport/StaticReportService.java"),
  districtApi: financialSource("deeptable/rest/DeepTableController.java"),
  districtQuery: financialSource("deeptable/service/impl/DeepTableServiceImpl.java"),
  workbookApi: tableSource("workbookv2/rest/WorkbookControllerV2.java"),
  workbookQuery: tableSource("workbookv2/service/impl/WorkbookManageServiceImplV2.java"),
  baseplateQuery: tableSource("deeptable/service/BaseplateQueryService.java"),
  districtRead: tableSource("deeptable/service/QueryDataService.java"),
  httpGateway: tableSource("financial/client/FinancialModelHttpClient.java"),
  localGateway: planningSource("deep-table-local/financial-local/src/main/java/com/proinnova/integration/financialdeeptable/gateway/LocalFinancialModelGateway.java"),
  gatewayTest: planningSource("deep-table-local/financial-local/src/test/java/com/proinnova/integration/financialdeeptable/gateway/LocalFinancialModelGatewayTest.java"),
  dimensionApi: planningSource("dimension/dimension-web/src/main/java/com/proinnova/dimension/controller/DimensionQueryController.java"),
  dimensionClient: financialSource("dimension/service/DimensionBatchService.java"),
  cubeFactory: financialSource("multireport/cube/CubeFactory.java"),
  ckQuery: financialSource("multireport/cube/aggregation/CkCubeDatasource.java"),
  workbookSave: tableSource("datasave/service/WorkbookDataSaveService.java"),
  modelSave: financialSource("datasave/service/SpreadsheetSaveApplicationService.java"),
  saveErrors: financialSource("datasave/service/impl/ReactSpreadsheetService.java"),
  mdxApi: financialSource("mdx/controller/MdxScriptCalculationController.java"),
  mdxStage: financialSource("mdx/task/MdxStagingBatchExecutor.java"),
  memoryApi: memorySource("cube/rest/CubeDataController.java"),
  memoryQuery: memorySource("cube/service/impl/CubeDataServiceImpl.java"),
  memoryCache: memorySource("cube/service/impl/CubeCacheDataServiceImpl.java"),
  memoryLoader: memorySource("cube/cache/dao/CubeDataLoaderProxy.java"),
  postings: memorySource("cube/service/impl/JournalPostingServiceImpl.java"),
  modelCache: financialSource("cache/CacheService.java"),
  fileCache: financialSource("multireport/filecache/FileCacheServiceImpl.java"),
  nodeCache: financialSource("multireport/filecache/remote/FinancialModelAllNodesServiceImpl.java"),
  dimEvent: financialSource("mq/DimensionUpdateConsumer.java"),
  dimensionService: financialSource("dimension/service/DimensionService.java"),
  dimensionDto: financialSource("multireport/dimension/Dimension.java"),
  regionRequest: tableSource("deeptable/dto/QueryDistrictParamDTO.java"),
  districtResult: financialSource("deeptable/dto/DistrictDataDTO.java"),
  financialGateway: tableSource("financial/gateway/FinancialModelGateway.java"),
  aggs: financialSource("multireport/cube/aggregation/BuCubeAggregation.java"),
  rowSql: financialSource("multireport/cube/aggregation/sqls/bu/BuCkDataOnRowSumSqlGenerateImpl.java"),
  sqlBuilder: financialSource("multireport/cube/aggregation/sqls/SqlGenerateAbstract.java"),
  clickHouse: financialSource("bigdata/service/ClickHouseServiceImpl.java"),
  memoryIndex: memorySource("cube/cache/service/CubeCacheMetaData.java"),
  journalRequest: memorySource("cube/dto/JournalPostingRequestDTO.java"),
  pressure: financialSource("strategy/impl/CubeDataQueryPressTestHandler.java"),
};

const localSourceRoot = "file:///Users/yang/deepfinance_project/";

function createSourceLink(key, label) {
  const [repo, path] = sourceLocations[key];
  const link = document.createElement("a");
  link.href = localSourceRoot + encodeURI(`${repo}/${path}`);
  link.textContent = label ?? path.split("/").at(-1);
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

const sourceExamples = {
  "cubeGuard": {
    "file": "CubeDataController.java",
    "start": 74,
    "end": 85,
    "code": "require(modelName);\nrequire(expression);\n// 页码和每页条数一起填，也可以一起留空。\ncheckPair(pageNumber, pageSize);"
  },
  "dimensionBatch": {
    "file": "DimensionQueryController.java",
    "start": 279,
    "end": 284,
    "code": "// 把接口收到的每张纸条换成内部认识的格式。\nvar memberQueries = adaptRequests(requests);\nreturn dimensionQuerySwitch.lookup(memberQueries);"
  },
  "cubeIdentity": {
    "file": "CubeFactory.java",
    "start": 160,
    "end": 170,
    "code": "// Cube 对象要知道三件事：表在哪、有哪些维度、怎么查。\nvar model = new LessonModel(tableBinding, dimensions, aggregationStrategy);"
  },
  "districtCall": {
    "file": "QueryDataService.java",
    "start": 1869,
    "end": 1872,
    "code": "// DeepTable 把区域参数交给网关。\nvar reply = regionGateway.query(activeMode, districtRequests);"
  },
  "sqlMembers": {
    "file": "SqlGenerateAbstract.java",
    "start": 911,
    "end": 921,
    "code": "for (var dimension : queryDimensions) {\n    var column = findBoundColumn(dimension);\n    var allowedMembers = getMembers(dimension);\n    // 例如 entity_code IN ('E01', 'E02')\n    predicates.add(conditionFor(column, allowedMembers));\n}"
  },
  "sqlBuild": {
    "file": "SqlGenerateAbstract.java",
    "start": 1866,
    "end": 1882,
    "code": "// 在 buildSqlWithWhereItems 找这几个积木。\nvar parts = select(columns).from(factTable);\nif (hasConditions) {\n    parts.where(joinWithAnd(predicates));\n}\nif (hasGroups) {\n    parts.groupBy(groupColumns);\n}\nreturn parts.asText();"
  },
  "sqlBranch": {
    "file": "BuCubeAggregation.java",
    "start": 536,
    "end": 548,
    "code": "// 示例：先看数据源，再看模型结构。\nvar generator = chooseQueryBuilder(dataSource, cubeType, queryOptions);\ngenerator.use(queryDimensions);"
  },
  "localSave": {
    "file": "LocalFinancialModelGateway.java",
    "start": 74,
    "end": 83,
    "code": "// 把请求换成财务模型认识的样子，再交给保存服务。\nvar requestForModel = mapper.toModel(sheetChange);\nvar result = modelSave.apply(requestForModel);\nreturn mapper.toSheet(result);"
  },
  "viewSelect": {
    "file": "CubeFactory.java",
    "start": 137,
    "end": 146,
    "code": "// 查到模型选了自动期间计算时，再检查对应的视图表。\nif (automaticPeriodCalculation) {\n    require(periodViewTable);\n    usePeriodView(viewType);\n}"
  },
  "postingRequest": {
    "file": "JournalPostingRequestDTO.java",
    "start": 9,
    "end": 28,
    "code": "// 一张过账纸条带着分录模板和要写入的小账。\nvar posting = requestFor(journalTemplate, targetModels);"
  },
  "memoryLoad": {
    "file": "CubeCacheDataServiceImpl.java",
    "start": 203,
    "end": 212,
    "code": "// 用空间、应用和表名找到那份数据。\nvar cacheKey = keyOf(space, app, physicalTable);\nvar facts = localIndex.findOrLoad(cacheKey, () -> loadFacts(physicalTable));"
  },
  "pressTimer": {
    "file": "QueryCubeDataService.java",
    "start": 168,
    "end": 183,
    "code": "measure(\"解析并合并格子\", () -> prepareExpressions());\nmeasure(\"查询和匹配\", () -> queryAndMatchCells());"
  },
  "dimEvict": {
    "file": "DimensionUpdateConsumer.java",
    "start": 33,
    "end": 42,
    "code": "// 维度元素发生变化时，用它的身份找到手边的旧副本。\nif (createdOrRemoved(changedDimension)) {\n    clearMemberCache(elementName, folderId, space, app);\n}"
  }
};

function showSourceExample(id, key) {
  const details = document.getElementById(id);
  details.hidden = !key;
  if (!key) return;
  const excerpt = sourceExamples[key];
  details.querySelector("summary").textContent = `Java 跟读示意 · ${excerpt.file} 第 ${excerpt.start}–${excerpt.end} 行`;
  details.querySelector("code").textContent = excerpt.code;
}
