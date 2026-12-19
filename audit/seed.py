"""只在需要复原虚构材料时运行。金额均为人民币元。"""
import json
from pathlib import Path
HERE=Path(__file__).resolve().parent
deck=dict(project='岚序科技',product='面向零售门店的智能盘点 SaaS',signed=100,paid=3,currency='CNY',asOf='2026-09-30')
contracts=[dict(id=f'HT-{i:03d}',client=f'KH-{i:03d}',type='contract',date=f'2026-{7+(i-1)//28:02d}-{(i-1)%28+1:02d}') for i in range(1,81)]
contracts.extend(dict(id=f'QD-{i:03d}',client=f'KH-{i+60:03d}',type='intent',date=f'2026-07-{i:02d}') for i in range(1,21))
payments=[
 dict(id='SK-001',date='2026-07-15',client='KH-003',contract='HT-003',kind='receipt',amount=12000,original=''),
 dict(id='SK-002',date='2026-08-08',client='KH-024',contract='HT-024',kind='receipt',amount=12000,original=''),
 dict(id='SK-003',date='2026-08-16',client='KH-037',contract='HT-037',kind='receipt',amount=12000,original=''),
 dict(id='TK-001',date='2026-09-13',client='KH-037',contract='HT-037',kind='refund',amount=12000,original='SK-003')]
cashflow=[dict(month='2026-07', opening=1800000,receipts=12000,refunds=0,expenses=292000,closing=1520000),
          dict(month='2026-08', opening=1520000,receipts=24000,refunds=0,expenses=324000,closing=1220000),
          dict(month='2026-09', opening=1220000,receipts=0,refunds=12000,expenses=308000,closing=900000)]
sample=dict(deck=deck,contracts=contracts,payments=payments,cashflow=cashflow)
(HERE/'demo.json').write_text(json.dumps(sample,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
