"""CPU-only checks for the Megatron study case. Python 3.9+, standard library."""
import argparse
import json
import math


def model_size():
    h, f, layers, kv, dim, vocab = 4096, 14336, 32, 8, 128, 128256
    return layers * (2*h*h + 2*h*kv*dim + 3*h*f + 2*h) + 2*h*vocab + h


def plan(world=64, tp=4, cp=2, pp=2, batch=256, micro=2, seq=4096, rank=37):
    """One conventional layout only. Does not check backend or hardware support."""
    if min(world, tp, cp, pp, batch, micro, seq) < 1:
        raise ValueError("Sizes must be positive.")
    if world % (tp*cp*pp) or not 0 <= rank < world:
        raise ValueError("Check rank range and world divisibility by TP*CP*PP.")
    dp = world // (tp*cp*pp)
    if batch % (micro*dp):
        raise ValueError("Global batch must be divisible by micro*DP in this fixed plan.")
    if 8 % tp or 32 % pp or (cp > 1 and seq % (2*cp)) or seq % (tp*cp):
        raise ValueError("This case requires even KV heads, layers, CP chunks and SP slices.")
    m = batch // (micro*dp)
    t, c, d, p = rank % tp, (rank//tp) % cp, (rank//(tp*cp)) % dp, rank//(tp*cp*dp)

    def at(x=t, y=c, z=d, w=p):
        return x + tp*(y + cp*(z+dp*w))

    groups = {
        "tp": [at(x=i) for i in range(tp)],
        "cp": [at(y=i) for i in range(cp)],
        "dp": [at(z=i) for i in range(dp)],
        "pp": [at(w=i) for i in range(pp)],
        "dp_cp": [at(y=j,z=i) for i in range(dp) for j in range(cp)],
    }
    n = model_size()
    return dict(world=world, tp=tp, cp=cp, pp=pp, dp=dp, rank=rank, groups=groups,
                coords=dict(t=t,c=c,d=d,p=p), batch=batch, micro=micro, microbatches=m,
                positions=batch*seq, params=n, state_gib_mean=n/(tp*pp)*(6+12/(dp*cp))/2**30,
                ideal_bubble_fraction=(pp-1)/(m+pp-1))


def sharded_nll(parts, y):
    """Each list acts as one vocabulary shard. Use global max and global sum."""
    if not parts or any(not v for v in parts) or not 0 <= y < sum(map(len,parts)):
        raise ValueError("Invalid shards or target index.")
    peak = max(max(v) for v in parts)
    denominator = sum(sum(math.exp(x-peak) for x in v) for v in parts)
    offset, picked = 0, 0
    for v in parts:
        if offset <= y < offset+len(v):
            picked += v[y-offset]
        offset += len(v)
    return math.log(denominator) + (peak-picked)


def tp_demo(x):
    """Column-sharded first projection, tanh, row-sharded scalar projection."""
    cols = [(1.0,2.0),(-1.0,0.5),(0.3,0.7),(0.2,-0.4)]
    out = [0.2,-0.5,1.2,0.75]
    def dot(a,b):
        return sum(u*v for u,v in zip(a,b))
    def dense(v):
        return sum(s*math.tanh(dot(v,col)) for s,col in zip(out,cols))
    partials = []
    for shard in ((0,1),(2,3)):
        vals = [math.tanh(dot(x,cols[i])) for i in shard]
        y = dot(vals,[out[i] for i in shard])
        dx = [sum(out[i]*(1-val*val)*cols[i][j] for i,val in zip(shard,vals))
              for j in range(2)]
        partials.append((y,dx))
    total = sum(s[0] for s in partials)
    grad = [sum(s[1][j] for s in partials) for j in range(2)]
    delta = 1e-5
    diffs = []
    for j in range(2):
        xp, xm = list(x), list(x)
        xp[j] += delta
        xm[j] -= delta
        diffs.append((dense(xp)-dense(xm))/(2*delta))
    return {"forward_error":abs(total-dense(x)),
            "max_input_grad_error":max(abs(u-v) for u,v in zip(grad,diffs))}


def self_test():
    s = plan()
    assert s['groups']['dp_cp'] == [33,37,41,45,49,53,57,61]
    assert s['groups']['pp'] == [5,37] and s['params'] == 8030261248
    assert s['positions'] == 1048576 and s['microbatches'] == 32
    for r in range(64):
        for name, members in plan(rank=r)['groups'].items():
            assert r in members and len(set(members)) == len(members)
            assert all(plan(rank=j)['groups'][name] == members for j in members)
    for invalid in (dict(batch=250),dict(rank=64),dict(cp=3),dict(seq=4095)):
        try:
            plan(**invalid)
        except ValueError:
            continue
        raise AssertionError(invalid)
    assert abs(sharded_nll([[0.,0.],[0.,0.]],3)-math.log(4)) < 1e-12
    scores = [1000.,999.,-300.,1001.,998.]
    for y in range(len(scores)):
        ref = math.log(sum(math.exp(v-1001.) for v in scores))+(1001.-scores[y])
        assert abs(sharded_nll([scores[:2],scores[2:]],y)-ref)<1e-10
    test = tp_demo([0.7,-0.2])
    assert test['forward_error']<1e-12 and test['max_input_grad_error']<1e-8
    print(json.dumps(dict(status="PASS", **test),indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    defaults = dict(world=64,tp=4,cp=2,pp=2,batch=256,micro=2,seq=4096,rank=37)
    for k,v in defaults.items():
        parser.add_argument('--'+k,type=int,default=v)
    parser.add_argument('--test',action='store_true')
    opts = vars(parser.parse_args())
    if opts.pop('test'):
        if not __debug__:
            parser.error("Run tests without python -O.")
        self_test()
    else:
        try:
            print(json.dumps(plan(**opts),indent=2))
        except ValueError as exc:
            parser.error(str(exc))
