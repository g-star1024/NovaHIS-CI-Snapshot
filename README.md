# NovaHIS 区域导出回归

此快照只含区域报表的前端查询与下载逻辑。测试使用合成授权、模拟响应和下载计数，覆盖撤权、网络失败、切换身份、异常文件和正常下载。它不连接数据库，不验证真实服务端或整个应用。

在 Node.js 24 下执行 `npm install --ignore-scripts --no-save vue@3.5.47` 和 `node --test verify.cjs`。

## 导出上限守卫

`export-guard/src/com/novahis/report/ExportRowLimit.java` 是项目销售排行、客户项目明细、未消耗项目、客户收款明细、产品销售明细、客户消费明细、职员工作明细/记录、职员工作汇总（按 GROUP BY 汇总组计数）、职员业绩排行（按“职员×岗位×姓名”GROUP BY 汇总组计数）、业务单据（按“单据×项目”LEFT JOIN 连接行计数）十个报表/视图共用的无第三方依赖生产类。CI 使用 JDK 17 编译该类并验证：0 和 50000 行允许，50001 行返回明确中文错误。完整 SQL、Repository、Vue 页面和真实 PostgreSQL 边界测试仍在私有开发树执行；本公开仓不包含客户数据、密钥、旧客户端二进制或完整私仓应用。
