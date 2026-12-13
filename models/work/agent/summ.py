import json, sys
tag = sys.argv[1]
for i in range(4):
    d = json.load(open(f'models/work/agent/{tag}_{i}.json'))
    hs = [h for h in d['hits'] if h['depth_mm'] >= 0.05]
    print(f'== preset {i}: {len(hs)} pairs >= 0.05 mm (total {len(d["hits"])})')
    for h in hs:
        if len(sys.argv) > 2 and 'Body' in h['a'] + h['b']: continue
        print(f"  {h['depth_mm']:6.2f}  {h['a']}  <->  {h['b']}")
