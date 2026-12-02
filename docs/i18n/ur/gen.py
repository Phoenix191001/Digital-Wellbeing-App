import json, re, sys
import os
H = os.path.dirname(os.path.abspath(__file__))
# Builds ur.js from the Urdu dictionary in part*.py. Usage: python3 docs/i18n/ur/gen.py
exec(open(H + '/part1.py').read()); exec(open(H + '/part2.py').read()); exec(open(H + '/part3.py').read()); exec(open(H + '/part4.py').read())
K = json.load(open(H + '/../keys.json'))
norm = lambda s: re.sub(r'\d+', '{n}', s)
DD = {norm(k): v for k, v in D.items()}
miss = [k for k in K['strings'] if norm(k) not in DD]
bmiss = [i for i, b in enumerate(K['blocks']) if norm(b) not in B]
print('dict', len(DD), 'missing', len(miss), file=sys.stderr)
for m in miss: print('  S', repr(m), file=sys.stderr)
for i in bmiss: print('  B', i, repr(K['blocks'][i][:140]), file=sys.stderr)
open(H + '/../../../ur.js', 'w').write(
 '// Urdu dictionary for the DOM translation layer in i18n.js. Keys: English text with numbers as {n}, no trailing punctuation.\n'
 'export const UR = ' + json.dumps(DD, ensure_ascii=False, indent=0) + ';\n'
 'export const UR_BLOCKS = ' + json.dumps({norm(k): v for k, v in B.items()}, ensure_ascii=False, indent=0) + ';\n')
