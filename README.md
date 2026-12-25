# NovaHIS 区域导出回归

此快照只含区域报表的前端查询与下载逻辑。测试使用合成授权、模拟响应和下载计数，覆盖撤权、网络失败、切换身份、异常文件和正常下载。它不连接数据库，不验证真实服务端或整个应用。

在 Node.js 24 下执行 `npm install --ignore-scripts --no-save vue@3.5.47` 和 `node --test verify.cjs`。

## 导出上限守卫

`export-guard/src/com/novahis/report/ExportRowLimit.java` 是项目销售排行、客户项目明细、未消耗项目、客户收款明细、产品销售明细、客户消费明细、职员工作明细/记录、职员工作汇总（按 GROUP BY 汇总组计数）、职员业绩排行（按“职员×岗位×姓名”GROUP BY 汇总组计数）、业务单据（按“单据×项目”LEFT JOIN 连接行计数）十个报表/视图共用的无第三方依赖生产类，并提供通用 `checkRows(rows,maxRows)` 支撑来电咨询明细的 20000 行上限（其 Repository 以 `LIMIT 20001` 探测、Service 在生成 CSV 前拒绝，前端在 total>20000 时禁用按钮）。CI 使用 JDK 17 编译该类并验证：0 和 50000 行允许、50001 行返回明确中文错误，以及自定义 20000 边界（20000 允许、20001 拒绝）。完整 SQL、Repository、Vue 页面和真实 PostgreSQL 边界测试（含 QI57 合成 20001 行集成测试与 Chromium 下载 QA）仍在私有开发树执行；本公开仓不包含客户数据、密钥、旧客户端二进制或完整私仓应用。

## 完整应用的其他本地守卫

业务单据活动表与归档表的头/明细关联键编辑保护均已在完整私有开发树通过隔离 PostgreSQL、后端集成测试和 Chromium 工作流验证，覆盖 `bill_pidno`、`crm_ctmzpt_d`、`bill_pidno_archive`、`crm_ctmzpt_d_archive` 的键字段编辑拒绝、同键普通字段保存和新建态填写。该写接口保护依赖 Spring/JPA、完整表结构和登录权限，不属于本脱敏快照的无数据库回归范围；本仓 CI 继续只验证区域前端合成逻辑与共享导出行数守卫，不声称覆盖业务单据或归档改键、权限矩阵或整卡验收。

## 打印快照状态机（仅私仓验证）

报表打印组件 `ReportPrint.vue` 的过期快照/afterprint 丢失旁路（QI58，私仓提交 `050861a`）同样只在完整私有开发树验证：组件以一次性 `printArmed` 标记区分应用内点击触发的 paired `beforeprint` 与无新点击的后续原生打印，确保残留 `.print-sheets`/`report-printing` 会被清理，同时首次打印快照不被误清空。回归用 `@vue/compiler-sfc` 编译真实 SFC 并由 Playwright headless Chromium 驱动（丢失 afterprint、命名报表重建、正常清理三场景）。该测试依赖完整 Vue SFC、组件样式与浏览器打印事件，不在本脱敏快照镜像范围内；真实打印对话框、PDF/纸质输出、分页与桌面 WebView 差异仍需人工确认，公开 CI 不覆盖该行为。

客户档案主列表 `CustomerListView.vue` 的旧响应覆盖新筛选竞态（QI59，私仓提交 `8879f62`）也只在完整私有开发树验证：`load()` 以实例级递增 revision 丢弃过期关键词/页码的迟到响应，并仅由最新请求复位 loading；回归同样编译真实 SFC + Playwright（可控 Promise 复现响应乱序、最新请求失败后旧响应回填两场景，完整前端 `node --test tests/*.cjs` 33/33）。它依赖完整客户视图、路由、权限 store 与子组件，不在本脱敏快照镜像范围内；预约/逆向列表同型竞态、真实弱网与 HTTP 取消仍未覆盖，公开 CI 不声称覆盖该行为。

预约挂号列表 `AppointmentListView.vue` 的查询与「业务全景」抽屉详情竞态（QI60，私仓提交 `0c3f547`）同样只在完整私有开发树验证：`load()` 与 `openHistory()` 各以实例级递增 revision 丢弃旧筛选响应和先点客户的迟到详情，仅最新请求复位 loading/historyLoadingId；回归编译真实 SFC + Playwright（列表乱序覆盖、最新请求失败后旧响应回填、抽屉迟到详情覆盖三场景，完整前端 `node --test tests/*.cjs` 36/36）。它依赖完整预约视图、客户 API、权限 store、表单弹窗与客户全景抽屉，不在本脱敏快照镜像范围内；删除重复提交、弹窗在途关闭迟到回调、逆向生成列表同型竞态与真实弱网仍未覆盖，公开 CI 不声称覆盖该行为。

客户/预约两个表单弹窗在途保存被取消并重开后旧成功回调关闭新弹窗（QI61，私仓提交 `90a1275`）也只在完整私有开发树验证：`CustomerFormModal.vue` 与 `AppointmentFormModal.vue` 各以 `openSession` 会话号守卫关闭动作，旧会话成功仍触发 `saved` 列表刷新但不再关闭重开后的新弹窗；回归编译两个真实 SFC + Playwright（在途保存→取消→重开→旧成功后弹窗保持，及正常成功仍恰好关闭一次，共 4 场景，完整前端 `node --test tests/*.cjs` 40/40）。它依赖完整表单、客户/预约 API、ChoicePicker 与权限 store，不在本脱敏快照镜像范围内；在途取消后旧请求已落库导致的重复提交、删除重复 DELETE/重复审计、编辑并发覆盖与真实弱网仍未覆盖，公开 CI 不声称覆盖该行为。

客户/预约删除确认在途重复提交守卫（QI62，私仓提交 `38c20ad`）同样只在完整私有开发树验证：两个列表新增 `deletePending`，请求在途时确认/取消按钮与遮罩关闭全部锁定、确认按钮显示“删除中…”，失败后恢复可重试；回归编译真实列表 SFC + Playwright（旧代码重复激活各发出 2 次 DELETE 的 RED，修复后在途仅 1 次、失败可恢复，共 3 测试，完整前端 `node --test tests/*.cjs` 43/43）。绕过 UI 的并发/多标签删除在后端可能产生重复 `APPOINTMENT_DELETE` 审计，属独立后端卡，公开仓不镜像 Vue 列表也不覆盖该并发语义。

预约删除的后端并发幂等与审计唯一（QI63，私仓提交 `ab2ccdf`）只在完整私有开发树的 Spring Boot 3/JPA/PG15 环境验证，本脱敏快照不镜像该服务与数据库迁移。隔离 PG15 确定性线程交错测试先在旧实现复现负者提交时 `StaleObjectStateException` 被转成 HTTP 500（`[500,200]` RED；同时修正了 QI62 时“可能重复审计”的初步假设——软删 CAS 与同事务审计回滚下未出现重复审计），修复为条件原生软删 `update ... set deleted=true where id=? and deleted=false`，影响 0 行的并发负者幂等返回且不写审计；完整 `ScopedReportsIntegrationTest` 278/278。独立 QA 库 + 真实 jar + Chromium 登录态内 8 并发 DELETE 实测 `6×200 + 2×404`、无 5xx、`APPOINTMENT_DELETE` 审计恰 1 条，串行重复为 `200→404`，PENDING 单仍被 400 保护。公开仓的合成 TypeScript/Java 守卫不包含 JPA 软删、行锁与 PG 事务，故公开 CI 不声称覆盖该并发删除语义。

库存/采购列表分页 size 上限钳制（QI64，私仓提交 `e8abf72`）同样只在完整私有 Spring Boot/JPA/PG15 开发树验证：新增 `PageLimits`（上限 200、小于 1 收敛为 1，与报表侧既有约定一致），库存台账/库存不足/库存超量与采购入库明细/表头 5 个查询统一应用；旧实现 `size=100000` 原样透传到 `PageRequest`（集成测试 RED：回显 100000），修复后完整 `ScopedReportsIntegrationTest` 279/279。独立 QA 库 + 真实 jar + Chromium 登录态内 5 端点 `size=100000` 均回显 200，`0/-5→1`、`50/200` 保留、`201→200`、缺省 20，库存复刻页默认“每页 20 条”正常渲染。该资源加固依赖真实 `PageRequest`/PG 分页与完整库存模块，本脱敏快照不镜像这些服务，公开 CI 不声称覆盖超大分页取数放大；inventory 包其余 9 处分页钳制仍在私仓后续卡范围。

inventory 包剩余 9 个列表端点（QI65，私仓提交 `324776e`）已完成同型收口：库存台账明细、供应商、盘点表头/明细、领料移动表头/明细、退库表头/明细、仓库全部接入同一个 `PageLimits`（200/1），至此该包 14 处分页查询无一裸透传 size。新增 Scoped 遍历 9 路径的集成测试（先用 `git stash` 暂存修复在旧代码复现 `expected 200 but was 100000` 的 RED，再恢复转绿），完整 `ScopedReportsIntegrationTest` 280/280；独立 QA 库 + 真实 jar + Chromium 登录态内 9 端点 `size=100000` 均回显 200，供应商 `0/999999/缺省` 边界正确，仓库复刻页真实迁移种子（药房/库房 2 行）与“每页 20 条”分页条正常。公开快照不镜像库存 JPA 服务与 PG 分页，公开 CI 不声称覆盖这些端点。

逆向复刻目录的生成列表竞态先以库存台账 `StockListView.vue` 为代表收口（QI66，私仓提交 `03cde5a`）：该目录 218 个 `*ListView.vue` 中 217 个原本没有请求会话守卫，且不存在共享 composable/表格组件/代码生成器，本卡只在库存台账 `load()` 加实例级递增 `loadRevision`，丢弃迟到的旧筛选/旧分页响应并仅由最新请求复位 loading。新增 `tests/reverse_list_race.cjs` 编译真实 SFC + Playwright（可控 Promise 复现乱序覆盖与“最新失败后旧成功回填”，旧码 2/2 RED、修复后 2/2 GREEN，完整前端 `node --test tests/*.cjs` 45/45，vue-tsc 与 vite build 通过），隔离 Chromium file:// 夹具三场景 QA allPass。其余约 216 个同构 reverse 列表、库存流水 `loadTrace()` 抽屉竞态仍未覆盖，需按业务风险分批另卡；公开快照不镜像这些完整 SFC 与库存 API，公开 CI 不声称覆盖逆向生成列表竞态。

客户（患者档案）删除审计留痕在私仓收口（QI67，提交 `6882904`）：`CustomerService.delete` 原先仅软删、无审计，现注入 `OperationAuditService`，在同一事务写入恰好一条 `CUSTOMER_DELETE`（target=`crm_customer`，detail 仅含 `customerNo`/`status`，不含姓名、手机、备注）；软删行被 `@SoftDelete` 过滤，重复 DELETE 返回 404 且不追加审计。`ScopedReportsIntegrationTest` 新增审计计数/详情/重复删除用例（旧码 RED `expected: 1 but was: 0`，修复后 GREEN，完整 Scoped 281/281，package 通过），并在隔离 PG15 + 真实 jar 18081 + Vite 5175 + Chromium 登录态端到端核验（首次 200、GET/再删 404、`sys_audit_log` 恰 1 条且 `deleted=t`）。公开快照不镜像客户 JPA 服务/审计表与 PG 迁移，公开 CI 不声称覆盖该审计链路；客户新增/编辑/导出审计、`@Version` 乐观锁仍为私仓后续候选。

客户档案列表分页 `size` 在私仓接入共享 `PageLimits` 钳制（QI68，提交 `63cdc72`）：`CustomerService.search` 原先把客户端 `size` 原样传入 `PageRequest.of`（`size=100000` 透传、`size=0` 触发非法分页参数），现入口统一 `clampSize` 到 1..200（与 inventory 14 处及报表约定一致），深页 offset 溢出分支也基于钳制值。新增 Scoped 用例（旧码 RED `expected: 200 but was: 100000`，修复后 GREEN，完整 Scoped 282/282，package 通过），隔离 PG + 真实 jar + Chromium 登录态实测 `100000→200`、`0→1`、`50` 保留、超大 page 安全返回空页。其他业务包的用户可控 `size` 仍需逐包甄别（仓内 313 处 `PageRequest.of` 文本命中多数为 `of(0,1,sort)` 计数探针，不可机械替换），公开快照不镜像客户分页 JPA/PG 行为，公开 CI 不声称覆盖该钳制。

逆向复刻目录的库存流水列表 `StockDtListView.vue` 继续按同型模式收口（QI69，私仓提交 `21eab3b`）：该视图调用 `listStockDts`（`GET /inv-stock-dts`），旧 `load()` 同样无请求版本守卫，迟到的旧筛选响应可覆盖新结果，最新请求失败后更早请求成功也可能回填旧行。修复仅在该 SFC 的 `load()` 增加实例级递增 `loadRevision`：await 后过期响应直接丢弃，`finally` 仅由最新请求复位 loading。新增 `tests/reverse_stockdt_list_race.cjs` 编译真实 SFC + Playwright，旧码 2/2 RED（旧响应覆盖 NEW-CODE-B、过期成功响应回填 OLD-CODE-A），修复后 2/2 GREEN，完整前端 `node --test tests/*.cjs` 47/47，vue-tsc 与 vite build 通过；隔离 Chromium file:// 夹具三场景 QA allPass。该卡只覆盖库存流水列表，reverse 目录其余约 215 个同构 ListView、编辑/CRUD 与抽屉竞态仍需分批另卡；公开快照不镜像完整 SFC 与库存 API，公开 CI 不声称覆盖该逆向列表竞态。

库存不足与库存积压两个只读预警列表 `LackStockListView.vue` / `OverStockListView.vue` 作为同构小批次继续收口（QI70，私仓提交 `27bc523`）：两视图分别调用 `listLackStocks`（`GET /inv-stocks/lack`）与 `listOverStocks`（`GET /inv-stocks/over`），共用 `StockLimit` 投影，旧 `load()` 均无请求版本守卫。修复在两个 SFC 的 `load()` 各加入实例级递增 `loadRevision`：await 后过期响应直接丢弃，`finally` 仅由最新请求复位 loading。新增 `tests/reverse_stock_limit_list_race.cjs` 分别编译两个真实 SFC + Playwright（每视图覆盖旧响应覆盖新筛选、最新失败后旧成功回填两场景），旧码 4/4 RED，修复后聚焦 4/4 GREEN，完整前端 `node --test tests/*.cjs` 51/51，vue-tsc 与 vite build 通过；隔离 Chromium file:// 夹具对两视图各执行三场景 QA 并留存 8 张截图。该卡只覆盖这两个预警主列表，reverse 目录其余约 213 个主 ListView、编辑/CRUD 与抽屉竞态仍需分批另卡；公开快照不镜像完整 SFC 与库存 API，公开 CI 不声称覆盖该逆向列表竞态。

退库/盘点/项目调拨三个库存单据明细列表 `TgstockDetListView.vue` / `StcheckDetListView.vue` / `PdumoveDetListView.vue` 作为同构三件套继续收口（QI71，私仓提交 `62b6a67`）：三视图分别调用 `listTgstockDets`（`GET /inv-tgstock-dets`）、`listStcheckDets`（`GET /inv-stcheck-dets`）、`listPdumoveDets`（`GET /inv-pdumove-dets`），均为含全字段 CRUD 弹窗的明细复刻，旧主 `load()` 均无请求版本守卫。修复在三个 SFC 的 `load()` 各加入实例级递增 `loadRevision`：await 后过期响应在写 `rows/total/page` 前直接丢弃，过期请求的 `finally` 不复位 loading，仅最新请求复位。新增 `tests/reverse_stock_doc_det_list_race.cjs` 参数化编译三个真实 SFC + Playwright（每视图覆盖慢首次响应覆盖新筛选、最新失败后旧成功回填两场景，FormChoice/auth/toast 与 create/update/delete 打桩），旧码 6/6 RED（失败均为旧行真实回填的 DOM 断言），修复后聚焦 6/6 GREEN，完整前端 `node --test tests/*.cjs` 57/57，vue-tsc 与 vite build 通过；隔离 Chromium file:// 夹具对三视图各执行 A/B/C 三场景 QA（allPass、pageErrors=[]）并留存 12 张截图。该卡只覆盖三个明细主列表的查询竞态，不覆盖写弹窗状态机与表头三件套，reverse 目录其余约 210 个主 ListView、`@Version` 乐观锁与迁移、在途取消重复落库幂等、客户增改/导出审计仍需独立卡；公开快照不镜像完整 SFC 与库存 API，公开 CI 不声称覆盖该逆向列表竞态。
