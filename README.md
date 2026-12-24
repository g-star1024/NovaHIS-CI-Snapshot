# NovaHIS 区域导出回归

此快照只含区域报表的前端查询与下载逻辑。测试使用合成授权、模拟响应和下载计数，覆盖撤权、网络失败、切换身份、异常文件和正常下载。它不连接数据库，不验证真实服务端或整个应用。

在 Node.js 24 下执行 `npm install --ignore-scripts --no-save vue@3.5.47` 和 `node --test verify.cjs`。
