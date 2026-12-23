"""Robi czysty szablon (bez danych osobowych) z wypełnionej ewidencji i zapisuje go jako src/template.json.
Użycie: python tools/make_template.py <plik.xlsx>"""
import json, pathlib, re, sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
SKIP = {'xl/metadata', 'docProps/core.xml'}  # autor pliku i metadane Google
p = {n: z.read(n).decode('utf8') for n in z.namelist() if n not in SKIP}
def sub(name, pat, rep):
    p[name], n = re.subn(pat, rep, p[name], flags=re.S)
    assert n, (name, pat)
sub('xl/workbook.xml', r'<extLst>.*?</extLst>', '')
sub('xl/_rels/workbook.xml.rels', r'<Relationship [^>]*Target="metadata"/>', '')
sub('_rels/.rels', r'<Relationship [^>]*Target="docProps/core.xml"/>', '')
sub('[Content_Types].xml', r'<Override [^>]*PartName="/(?:xl/metadata|docProps/core.xml)"/>', '')
S = 'xl/worksheets/sheet1.xml'
for r in range(5, 36):
    for c in 'BCDEFGHI':
        sub(S, rf'<c r="{c}{r}"( s="\d+")[^>]*?(?:/>|>.*?</c>)', rf'<c r="{c}{r}"\1/>')
for c in 'BCDEFH':
    sub(S, rf'(<c r="{c}37"[^>]*>)<v>.*?</v>', r'\1<v>0</v>')  # stawki wpisuje się w aplikacji
for c in 'BCDEFGHIJ':
    for r in (36, 38, 39):
        p[S] = re.sub(rf'(<c r="{c}{r}"(?![^>]*t="s")[^>]*>(?:<f[^>]*/>|<f[^>]*>[^<]*</f>)?)<v>[^<]*</v>', r'\1<v>0</v>', p[S])
# w oryginale SUM(G5:G34) pomijało 31. dzień miesiąca
sub(S, r'SUM\(G5:G34\)', 'SUM(G5:G35)')
# teksty wpisów: zostają tylko nagłówki; miesiąc i nazwisko wstawia aplikacja
items = re.findall(r'<si>.*?</si>', p['xl/sharedStrings.xml'], re.S)
used = {int(i) for i in re.findall(r't="s"><v>(\d+)</v>', p[S])}
month = int(re.search(r'r="B2"[^>]*><v>(\d+)', p[S])[1]); name = int(re.search(r'r="B3"[^>]*><v>(\d+)', p[S])[1])
items = ['<si><t>%s</t></si>' % ('@@MONTH@@' if i == month else '@@NAME@@' if i == name else '') if i in (month, name) or i not in used else s for i, s in enumerate(items)]
p['xl/sharedStrings.xml'] = re.sub(r'<si>.*</si>', lambda m: ''.join(items), p['xl/sharedStrings.xml'], flags=re.S)
sub('xl/workbook.xml', r'(<sheet [^>]*name=")[^"]*', r'\1@@SHEET@@')
out = pathlib.Path(__file__).parent.parent / 'src/template.json'
out.write_text(json.dumps(p, ensure_ascii=False) + '\n', encoding='utf8')
print(out, len(items), 'tekstów')
