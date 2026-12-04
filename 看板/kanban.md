标签库：工单, 迭代, 琐事, 优化, 功能
服务库：平台, 电子表格

## 待办
- [ ] 菜单不同环境导出导入后内部权限失效
  服务：平台
  标签：工单
  优先级：low
  分支：codex/fix-menu-permission-migration
  菜单项内部的自定义授权按用户 ID、用户组 ID 保存和校验，不按 code。A、B 环境即使用户组编码一样，只要 ID 不同，授权就对不上
  长期修复：导出时附带用户名、用户组编码，导入时解析成 B 的 ID；运行时继续用 ID 鉴权
- [ ] deep-planning暴露缓存key-value
  服务：电子表格
  标签：优化
  优先级：low
  主要作用于压测，由电子表格为入口，看走的所有链路的缓存开关是否打开
- [ ] Jmeter压测Web
  标签：功能
  优先级：low
  首版核心功能要实现各个报告的自动化产出
- [ ] 【宝胜】网关小概率丢响应包
  服务：平台
  标签：工单
  优先级：high
  已增加启动参数多打印日志
  web-gateway：
  -Dreactor.netty.http.server.accessLogEnabled=true
  -Dlogging.level.reactor.netty.http.server.AccessLog=INFO
  -Dlogging.level.reactor.netty.http.client.HttpClientOperations=DEBUG
  
  deepfos-platform：
  -Dserver.tomcat.accesslog.enabled=true
  -Dserver.tomcat.accesslog.directory=/tmp/tomcat-access
- [ ] 首次登录支持验证码校验
  服务：平台
  标签：功能
  优先级：medium

## 进行中
- [ ] 替换es中间件
  服务：平台
  标签：优化
  优先级：medium
  截止：2026-12-18
  分支：codex/search-middleware-replacement
- [ ] 学习财务模型
  服务：电子表格
  标签：琐事
  优先级：high
- [ ] 平台缓存升级代次键
  服务：平台
  标签：优化
  优先级：medium
  分支：element-cache-generation
- [ ] 【大疆】oss spi接入
  服务：平台
  标签：功能
  优先级：high
  截止：2026-12-11
  分支：proj_dajiang
- [ ] 【蚂蚁】压测自定义脚本
  服务：平台
  标签：功能
  优先级：high
  截止：2026-12-08
- [ ] 浮动行表分页导出包含列头筛选
  服务：电子表格
  标签：功能
  优先级：high
  截止：2026-12-10
- [ ] 【华宝】Account单独维护漏洞
  服务：平台
  标签：工单
  优先级：medium
  截止：2026-12-07
  分支：proj_huabao

## 等待中
- [ ] 电子表格支持全部下载中心导出
  服务：电子表格
  标签：优化
  优先级：medium
  分支：codex/download-center-enable
- [ ] 浮动行表列字段全量筛选
  服务：电子表格
  标签：功能
  优先级：medium
  分支：codex/floating-column-conditions
  需求：https://proinnova.yuque.com/ys1krd/ah9dqq/ggsiyovvbtit4i13
- [ ] 平台增加op登出接口
  服务：平台
  标签：迭代
  优先级：high
  截止：2026-12-04
  /s/*接口路径
  入参可指定命中user_info表的字段key去匹配用户

## 近期完成
- [x] 平台不存在用户验证码显示漏洞修复
  服务：平台
  标签：优化
  优先级：high
  截止：2026-12-01
- [x] setCookie按后端续期策略走
  服务：平台
  标签：优化
  优先级：high
  截止：2026-12-02
- [x] 【蚂蚁】缓存优化
  服务：平台
  标签：优化
  优先级：high
  截止：2026-12-04

## 已完成
- [x] 徐工企业logo上传限制
  标签：工单
  优先级：low
  限制修改为2M
- [x] 【三一】飞书sso接入
  服务：平台
  标签：工单
  优先级：high
  截止：2026-11-20
  分支：proj_sanyi
  fix：sso构建认证且重定向接口支持传入redirect&标准sso回调忽略ssoCode匹配
- [x] 适配tid
  服务：平台
  标签：优化
  优先级：medium
  截止：2026-11-24
- [x] 【蚂蚁】重复度攻坚
  服务：电子表格
  标签：琐事
  优先级：high
  截止：2026-11-27
- [x] cloud漏洞修复
  服务：平台
  标签：优化
  优先级：high
  截止：2026-12-06
- [x] 东电压测技术支持
  优先级：high
  截止：2026-08-09
  周六日调休压测技术支持
- [x] 多行多列为空问题
  标签：工单
  优先级：low
  多维表行列上多行配置entity字段，只要有一个维度表达式的成员为空，表单整个都显示维度[Entity]查询值为空，其他有成员的维度表达式也不显示
- [x] 【蚂蚁】低权限开表查询子集无权限
  标签：工单
  优先级：medium
  原因：子集需要读写权限才能查询，需要维度侧修复
- [x] 三一重工编译
  优先级：high
- [x] 蚂蚁迁移支持
  优先级：medium
  脚本整理
- [x] 【issue_06281】电子表格2.0导出数据 时候异常
  标签：工单
  优先级：medium
  某表单浮动行表导出报错
- [x] 私有化并行打包优化
  标签：优化
  优先级：medium
  截止：2026-09-17
- [x] 【华润医商】用户组优化
  服务：平台
  标签：优化
  优先级：high
- [x] 平台单库配置
  优先级：medium
  截止：2026-09-03
  手册：平台单库环境配置.md
- [x] 【蚂蚁】代码P1级规范
  优先级：medium
  不含待定
- [x] oppo自定义导出文件名称
  优先级：low
  deep-table-server: proj_oppo
- [x] pg死锁处理
  标签：工单
  优先级：critical
- [x] 私有化打包机支持外网域名访问
  标签：优化
  优先级：medium
  截止：2026-09-20
- [x] 私有化支持oss上传
  标签：功能
  优先级：medium
  截止：2026-09-18
- [x] 平台环境变量
  优先级：high
  分支：feature_env
  状态：待发版
  组件通过平台读取环境变量
- [x] 私有化服务端amd镜像
  标签：功能
  优先级：medium
- [x] 多语言支持
  优先级：high
  分支：feature_language_vi_es
  支持越南语、墨西哥西班牙语
- [x] gateway增加tid
  服务：平台
  标签：优化
  优先级：medium
- [x] 【京东方】元数据源OpenGauss适配
  服务：平台
  标签：优化, 工单
  优先级：medium
  截止：2026-11-05
  原因：mysql兼容模式下无法解开4M传输大小限制
- [x] 平台新增企业审查日志角色
  服务：平台
  标签：迭代, 功能
  优先级：medium
  截止：2026-11-02
  分支：codex/enterprise-log-auditor
  需求文档：https://proinnova.yuque.com/ys1krd/deepfos/iledk2hr3zlw0p4i
- [x] 【三一】网关http客户端优化
  服务：平台
  标签：优化
  优先级：low
  分支：jdk21
- [x] 电子表格按钮默认更改
  服务：电子表格
  标签：优化
  优先级：low
  截止：2026-11-02
  分支：codex/hide-new-workbook-refresh-buttons
  刷新当前/刷新全部/重置 按钮默认隐藏
- [x] 电子表格属性与币种公式
  服务：电子表格
  标签：功能
  优先级：high
  截止：2026-10-30
  分支：feat/filter-ud-currency
  需求文档：https://proinnova.yuque.com/ys1krd/ah9dqq/et4df44r0oru7n2l
- [x] license认证增加人数控制
  服务：平台
  标签：迭代
  优先级：high
  截止：2026-11-06
  分支：codex/license-user-count
  需求文档：https://proinnova.yuque.com/ys1krd/deepfos/bldqus9e6z409zeo
- [x] 作业日志增加权限校验
  服务：平台
  标签：功能, 迭代
  优先级：medium
  截止：2026-11-06
  分支：codex/job-batch-remove-permission
  需求文档：https://proinnova.yuque.com/ys1krd/deepfos/qcoihdnb1z4n3r4g
- [x] 【蚂蚁】center漏洞修复
  服务：电子表格
  标签：琐事
  优先级：high
  截止：2026-11-13
- [x] 电子表格Sheet名、单元格支持多语言
  服务：电子表格
  标签：功能
  优先级：high
  分支：codex/sheet-multilingual
  需求：https://proinnova.yuque.com/ys1krd/ah9dqq/kvcc4ecepsxi7of0#mxXAG
- [x] 电子表格对齐方式+表头自动换行
  服务：电子表格
  标签：功能
  优先级：medium
  分支：codex/table-display-settings
  需求：https://proinnova.yuque.com/ys1krd/ah9dqq/qxg7bwt20e9mf45f
- [x] 【蚂蚁】同步修复筛选器联动层级空洞导致引用未替换
  服务：电子表格
  标签：工单
  优先级：medium
  分支：codex/fix-filter-cascade-level-gaps
- [x] 适配gaussdb-pg/mysql
  服务：平台
  标签：迭代
  优先级：critical
  截止：2026-11-20
- [x] 【蚂蚁】center覆盖率攻坚
  服务：电子表格
  标签：琐事
  优先级：high
- [x] kingbase语句修复
  服务：平台
  标签：优化
  优先级：medium
- [x] 【三一】标准sso新增“授信票据”模式
  服务：平台
  标签：功能
  优先级：critical
  截止：2026-11-24
  平台前后端分支：codex/trusted-ticket-sso
  gateway分支：jdk21
- [x] 禁止多端登录
  优先级：high
  截止：2026-08-25
  分支：feature_not_mult_login
  按现有多端登录配置，不允许多端登录。
- [x] 入职材料补充
  工行银行卡待补
- [x] 启动TabTin
  标签：琐事
- [x] 熟悉TabTin产品
  标签：琐事
- [x] 新mac打包机支持win-x64客户端
  标签：功能
  优先级：high
  截止：2026-09-10
- [x] 私有化客户端部署
  标签：优化
  优先级：medium
  1、已出包状态应该是绿色
  2、日志应该有跟随底部选项，默认勾选
  3、错误提示要更友好一点，现在不友好
  4、现在一刷新页面客户配置要5s才能出来，优化下，一定要快
- [x] porj_*与fix_platform_config合并主分支
  服务：平台
  标签：迭代
  优先级：critical
  截止：2026-10-18
- [x] 操作日志增加ip字段
  服务：平台
  标签：优化
  优先级：medium
  分支：codex/feature-log-job-ip
  需求文档：https://proinnova.yuque.com/ys1krd/deepfos/gq7knxhz4em351ex
- [x] 【华润医商】压测优化
  服务：平台
  标签：优化
  优先级：low
  Account分支：perf_hy_1102
  考虑合并
- [x] 蚂蚁用户user_id更换规则
  服务：平台
  标签：优化
  优先级：medium
  截止：2026-11-10
- [x] 蚂蚁压测覆盖率95%攻坚
  服务：平台
  优先级：high
  截止：2026-11-13
- [x] 普罗米修斯路径gateway拦截
  服务：平台
  标签：优化
  优先级：high
- [x] 平台交接
  优先级：high
  截止：2026-09-03
  1、数据源相关
  2、常见问题
  3、待合并需求
- [x] 私有化客户端部署
  标签：功能
  优先级：high
  1、并行打包
  2、密钥与saas版密钥同步识别（是否可实现，密钥应该存在saas打包机中）
- [x] 【issue_06706】平台环境变量组件查询时被权限控制
  服务：平台
  标签：工单
  优先级：high
  问题链接：https://cloud.deepfos.com/element-ux/1-0-0/?elementName=project_defect_form&folderId=DIR0ab175d73e32&path=%5Cissue%5C&task=f92cd8a7-c923-11f1-a2a1-9e9f8f08d350&issues_code=issue_06706&sign=YXBwSWQ9a2d3d2duMDE0JnNwYWNlPWtnd3dnbg%3D%3D
