"""Synthetic local QA only. Python stdlib oracles, seed 698."""
import random,statistics as s,math,json,itertools
r=random.Random(698)
for i in range(60):
    x=r.sample(range(-50,51),8)
    y=r.sample(range(1,60),8)
    m,c=s.linear_regression(x,y)
    def emit(tool,data,result):
        print(json.dumps(dict(id=f'{tool}-{i}',tool=tool,input=data,expected=result,origin='synthetic/698',review='pending',reference='tests/reference.py')))
    emit('trend',dict(x=x,y=y),dict(slope=m,intercept=c,rmse=math.sqrt(s.mean((b-m*a-c)**2 for a,b in zip(x,y)))))
    emit('spread',dict(values=x),dict(mean=s.mean(x),median=s.median(x),sd=s.stdev(x)))
    emit('budget',dict(cost=y,value=x,capacity=70),dict(maximum=max(sum(a*k for a,k in zip(x,z)) for z in itertools.product(range(2),repeat=8) if sum(a*k for a,k in zip(y,z))<=70)))
    emit('poly',dict(coefficients=x,x=i),dict(value=sum(a*i**k for k,a in enumerate(x[::-1])),derivative=sum(k*a*i**(k-1) for k,a in enumerate(x[::-1]) if k)))
    emit('area',dict(time=sorted(x),value=y),dict(area=sum((b-a)*(u+v)/2 for (a,b),(u,v) in zip(itertools.pairwise(sorted(x)),itertools.pairwise(y)))))
