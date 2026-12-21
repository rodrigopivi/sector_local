import json,sys
M=0xffffffff
def fnv(b):
    h=0x811c9dc5
    for x in b: h=((h^x)*0x01000193)&M
    return h
assert fnv(b'a')==0xe40c292c and fnv(b'')==0x811c9dc5   # published FNV-1a 32 values
def fmix(h):
    h^=h>>16; h=(h*0x85ebca6b)&M; h^=h>>13; h=(h*0xc2b2ae35)&M; h^=h>>16; return h
def h32(t): return fmix(fnv(t.encode()))
def sm(seed):
    s=seed
    while True:
        s=(s+0x9e3779b9)&M; z=s
        z=((z^(z>>16))*0x85ebca6b)&M; z=((z^(z>>13))*0xc2b2ae35)&M
        yield z^(z>>16)
def sfc(seed):
    g=sm(seed); a,b,c,d=next(g),next(g),next(g),next(g)
    def nxt():
        nonlocal a,b,c,d
        t=(a+b+d)&M; d=(d+1)&M; a=b^(b>>9); b=(c+(c<<3))&M
        c=((c<<21)|(c>>11))&M; c=(c+t)&M; return t
    for _ in range(12): nxt()
    return nxt
d=json.load(open('content/fixtures/gen04/vectors.json'))
for k,v in d['hash32'].items(): assert h32(k)==v,k
for v in d['vectors']:
    k=v['key']; text='\0'.join(['aqp-stream/1',str(k['generatorVersion']),str(k['worldSeed']),k['packId'],k['recordId'],k['feature'],str(k['seed']) if 'seed' in k else '-'])
    assert h32(text)==v['seed'],k
    n=sfc(v['seed']); assert [n(),n(),n(),n()]==v['next'],k
    assert sfc(v['seed'])()/4294967296==v['float']
print('python cross-check: %d vectors, %d hashes match'%(len(d['vectors']),len(d['hash32'])))
