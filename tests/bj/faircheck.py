from fractions import Fraction as F
from functools import lru_cache
import json
def score(hand):
 raw=sum(hand)
 return raw+10 if 1 in hand and raw<12 else raw
def count(hand):
 cards=[4]*9+[16]
 for value in hand:cards[value-1]-=1
 return tuple(cards)
def options(left):
 for i,n in enumerate(left):
  if n:yield i+1,F(n,sum(left))
def analyze(hand,dealer):
 @lru_cache(None)
 def explore(player,d):
  p,v=score(player),score(d)
  if v<17:
   out=[0,0,0]
   for r,frac in options(count(player+d)):
    result=explore(player,tuple(sorted(d+(r,))))
    for j in range(3):out[j]+=frac*result[j]
   return out
  pval=22 if p==21 and len(player)==2 else p
  dval=22 if v==21 and len(d)==2 else v
  winner=2 if p>21 else 0 if v>21 or pval>dval else 2 if dval>pval else 1
  return [F(int(winner==i)) for i in range(3)]
 stand=explore(hand,(dealer,))
 if score(hand)>=21:return stand,None
 hit=[0,0,0]
 for hidden,f in options(count(hand+(dealer,))):
  d=(dealer,hidden)
  for card,g in options(count(hand+d)):
   new=tuple(sorted(hand+(card,)))
   if score(new)>21:hit[2]+=f*g
   else:
    arr=explore(new,tuple(sorted(d)))
    for i in range(3):hit[i]+=f*g*arr[i]
 return stand,hit
cases=json.load(open('tests/bj/cases.json','r',encoding='utf-8-sig'))
for obj in cases:
 hand=tuple(min(c%13+1,10) for c in obj['hand'])
 dealer=min(obj['up']%13+1,10)
 ref=analyze(hand,dealer);a=obj['a']
 for x,y in zip(ref,[a['stand'],a['hit']]):
  if x is None: assert y is None
  else:assert all(abs(float(i)-j)<1e-9 for i,j in zip(x,y)),(x,y)
 print('PASS',hand,dealer)

