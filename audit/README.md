# 灵镜 · 投前核验

在仓库根目录执行 `python build.py`，打开 `dist/灵镜-投前核验.html`。构建过程还会在 `dist/材料` 输出一页融资摘录和三份 CSV，用于人工对照。「显示金额」只改变界面显示。原始输入与导出文件都包含金额。

## 核验过程

在「核验口径与使用说明」中选择「保存当前输入 JSON」获取模板。修改后点击「导入 JSON」。文件需为 UTF-8 编码，大小不超过 4 MB。解析失败会明确提示，并保留旧案例。页面不保存新数据，刷新恢复虚构的[岚序科技示例](demo.json)。

| 字段 | 内容 |
| --- | --- |
| `deck` | `project`、`product`、`signed`、`paid`、`currency`、`asOf`。币种为 CNY，截止日为月末，日期格式为 YYYY-MM-DD。`paid` 为观察期内打过款的客户数。 |
| `contracts` | 截止日有效正式合同及渠道意向。每行含 `id`、`client`、`type`、`date`，类型为 `contract` 或 `intent`。按客户编号去重，排除意向。 |
| `payments` | 最近三个完整月的流水。每行含 `id`、`date`、`client`、`contract`、`kind`、`amount` 和 `original`。类型为 `receipt` 或 `refund`。退款要能关联到期内原收款。 |
| `cashflow` | 按月升序，当月一条。含 `month`、`opening`、`receipts`、`refunds`、`expenses` 和 `closing`。对应月份、期初余额、客户收款、退款、其他经营支出和期末余额。 |

金额单位为人民币元，只支持非负整数。单笔流水限一百亿元，月度金额限一万亿元。每张明细表最多 20,000 行。客户、合同和流水编号允许字母、数字、短横线和下划线。

1. 按合同核对客户与收款日期，退款不超过原收款。只有客户累计净回款为正才算净付费。
2. 每月经营净流出等于其他经营支出加退款再减收款。月末余额应与下月期初衔接。资金支撑期等于期末可用现金除以三个月的平均经营净流出，净流出非正时返回 `null`。
3. 签约数或打款数与材料不符、存在全退客户、现金支撑不足六个月，任一触发则暂缓，否则继续核验。没有有效客户且未触发上述条件时，显示资料不足。

规则只描述简化案例。未考虑新增融资、跨期退款、汇率和受限现金，不读取银行系统，不验证资料真伪。数据不齐时请先核实会计口径。

## 运行与测试

```sh
node audit/test.js
node -e "const {analyze}=require('./audit/audit.js');console.log(analyze(require('./audit/demo.json')))"
```

[分析代码](audit.js)在 Node 和浏览器中共用。[结果快照](result.json)供回归测试核对。`seed.py` 会用虚构数据重写 `demo.json`，运行前先保存自己的修改。
