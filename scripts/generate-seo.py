from __future__ import annotations
import html, json, re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
BASE='https://imadtbn.github.io/kozina.dz'
SITE='كوزينة DZ'
DEFAULT_IMAGE=f'{BASE}/images/team-cooks.jpg'
LABELS={'index.html':'الرئيسية','algerien':'الطبخ الجزائري','salads':'السلطات','diet':'الحميات الغذائية','traditional-desserts':'الحلويات التقليدية','modern-desserts':'الحلويات العصرية','about':'من نحن','contact':'اتصل بنا','privacy':'سياسة الخصوصية','seasonal':'وصفات الموسم والمناسبات','favorites':'المفضلة'}
DATA={'algerien':'data/algerien.json','salads':'data/salads.json','diet':'data/diet.json','traditional-desserts':'data/traditional-desserts.json','modern-desserts':'data/modern-desserts.json'}
COLLECTION={k:k for k in DATA}
COLLECTION['traditional']='algerien'

def esc(v): return html.escape(str(v or ''),quote=True)
def absolute(v): return v if v.startswith(('https://','http://')) else f'{BASE}/{v.lstrip("./")}'
def canonical(rel): return BASE+'/' if rel=='index.html' else f'{BASE}/{rel}'
def load_data():
    recipes={}; groups={k:[] for k in DATA}
    for key,path in DATA.items():
        for r in json.loads((ROOT/path).read_text(encoding='utf-8')):
            recipes[r['slug']]=r; groups[key].append(r)
    return recipes,groups

def meta_value(head,key,value):
    p=re.compile(rf'<meta\b(?=[^>]*\b{key}\s*=\s*["\']{re.escape(value)}["\'])[^>]*>',re.I)
    m=p.search(head)
    if not m:return ''
    c=re.search(r'\bcontent\s*=\s*["\']([^"\']*)["\']',m.group(0),re.I)
    return html.unescape(c.group(1)) if c else ''

def normalize_head(text,rel,recipe):
    m=re.search(r'<head\b[^>]*>([\s\S]*?)</head>',text,re.I)
    if not m:return text
    head=m.group(1)
    tm=re.search(r'<title\b[^>]*>([\s\S]*?)</title>',head,re.I)
    title=html.unescape(re.sub(r'<[^>]+>','',tm.group(1)).strip()) if tm else SITE
    desc=meta_value(head,'name','description') or f'اكتشف وصفات المطبخ الجزائري على {SITE}.'
    url=canonical(rel); img=absolute(recipe['image']) if recipe and recipe.get('image') else DEFAULT_IMAGE
    if img.lower().endswith('.svg'): img=DEFAULT_IMAGE
    typ='article' if recipe else 'website'
    for pattern in [
        r'<meta\b(?=[^>]*\bproperty\s*=\s*["\']og:[^"\']+["\'])[^>]*>',
        r'<meta\b(?=[^>]*\bname\s*=\s*["\']twitter:[^"\']+["\'])[^>]*>',
        r'<meta\b(?=[^>]*\bname\s*=\s*["\']description["\'])[^>]*>',
        r'<meta\b(?=[^>]*\bname\s*=\s*["\']robots["\'])[^>]*>',
        r'<link\b(?=[^>]*\brel\s*=\s*["\']canonical["\'])[^>]*>',
    ]: head=re.sub(pattern,'',head,flags=re.I)
    robots_value='noindex, follow' if rel=='pages/favorites.html' else 'index, follow'\n    tags=f'''
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="{robots_value}">
<link rel="canonical" href="{esc(url)}">
<meta property="og:type" content="{typ}">
<meta property="og:locale" content="ar_DZ">
<meta property="og:site_name" content="{SITE}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:image" content="{esc(img)}">
<meta property="og:image:alt" content="{esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{esc(img)}">'''
    if tm: head=re.sub(r'(<title\b[^>]*>[\s\S]*?</title>)',lambda x:x.group(1)+tags,head,count=1,flags=re.I)
    else: head=tags+head
    prefix='../' if rel.startswith(('pages/','recipes/')) else ''
    css=f'<link rel="stylesheet" href="{prefix}style/commun-recipes-pages.css">'
    if css not in head: head=head.replace('</head>',css+'\n</head>',1)
    return text[:m.start(1)]+head+text[m.end(1):]

def collection_for(recipe):
    c=recipe.get('collection') or ''
    if c in COLLECTION:return COLLECTION[c]
    c=recipe.get('category') or ''
    return c if c in DATA else 'algerien'

def crumb_items(rel,recipe):
    if rel=='index.html':return []
    items=[{'name':'الرئيسية','url':BASE+'/'}]
    if rel.startswith('recipes/'):
        k=collection_for(recipe or {})
        items.extend([{'name':LABELS[k],'url':f'{BASE}/pages/{k}.html'},{'name':(recipe or {}).get('title',Path(rel).stem),'url':canonical(rel)}])
    elif rel.startswith('pages/'):items.append({'name':LABELS.get(Path(rel).stem,Path(rel).stem),'url':canonical(rel)})
    return items

def crumb_script(items):
    data={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i,'name':x['name'],'item':x['url']} for i,x in enumerate(items,1)]}
    return '<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'</script>'

def add_breadcrumbs(text,rel,recipe):
    items=crumb_items(rel,recipe)
    if not items:return text
    text=re.sub(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',lambda m: '' if 'BreadcrumbList' in m.group(1) else m.group(0),text,flags=re.I|re.S)
    text=text.replace('</head>',crumb_script(items)+'\n</head>',1)
    if 'class="breadcrumb"' not in text:
        prefix='../' if rel.startswith(('pages/','recipes/')) else ''
        li=[]
        for i,x in enumerate(items):
            if i==len(items)-1:li.append(f'<li aria-current="page">{esc(x["name"])}</li>')
            else:
                href=prefix+('index.html' if i==0 else f'pages/{Path(x["url"]).stem}.html')
                li.append(f'<li><a href="{href}">{esc(x["name"])}</a></li>')
        nav='<nav class="breadcrumb" aria-label="مسار التنقل"><ol>'+''.join(li)+'</ol></nav>'
        text=re.sub(r'</header>', '</header>\n'+nav,text,count=1,flags=re.I)
    return text

def add_category_links(text,rel,groups):
    if not rel.startswith('pages/') or Path(rel).stem not in DATA or 'class="seo-recipe-directory"' in text:return text
    key=Path(rel).stem
    links=''.join(f'<li><a href="../recipes/{esc(r["slug"])}.html">{esc(r["title"])}</a></li>' for r in groups[key])
    block='<section class="seo-recipe-directory" aria-labelledby="seo-recipe-directory-title"><h2 id="seo-recipe-directory-title">روابط وصفات هذا القسم</h2><ul class="seo-recipe-directory-list">'+links+'</ul></section>'
    return re.sub(r'</main>',block+'\n</main>',text,count=1,flags=re.I)

def add_sitemap_footer(text,rel):
    if 'class="footer-sitemap"' in text:return text
    href='../sitemap.html' if rel.startswith(('pages/','recipes/')) else 'sitemap.html'
    return re.sub(r'</footer>',f'<p class="footer-sitemap"><a href="{href}">خريطة الموقع</a></p>\n</footer>',text,count=1,flags=re.I)

def make_html_sitemap(groups):
    static=[('index.html','الرئيسية'),('pages/algerien.html','الطبخ الجزائري'),('pages/salads.html','السلطات'),('pages/diet.html','الحميات الغذائية'),('pages/traditional-desserts.html','الحلويات التقليدية'),('pages/modern-desserts.html','الحلويات العصرية'),('pages/seasonal.html','وصفات الموسم والمناسبات'),('pages/about.html','من نحن'),('pages/contact.html','اتصل بنا'),('pages/privacy.html','سياسة الخصوصية')]
    static_html=''.join(f'<li><a href="{p}">{n}</a></li>' for p,n in static)
    sections=[]
    for k,rows in groups.items():
        links=''.join(f'<li><a href="recipes/{esc(r["slug"])}.html">{esc(r["title"])}</a></li>' for r in rows)
        sections.append(f'<section><h2>{LABELS[k]}</h2><ul>{links}</ul></section>')
    return f'''<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>خريطة الموقع | {SITE}</title><meta name="description" content="خريطة صفحات وأقسام ووصفات كوزينة DZ لتسهيل الوصول إلى محتوى المطبخ الجزائري."><meta name="robots" content="index, follow">
<link rel="canonical" href="{BASE}/sitemap.html"><meta property="og:type" content="website"><meta property="og:locale" content="ar_DZ"><meta property="og:site_name" content="{SITE}"><meta property="og:title" content="خريطة الموقع | {SITE}"><meta property="og:description" content="تصفح جميع أقسام ووصفات كوزينة DZ."><meta property="og:url" content="{BASE}/sitemap.html"><meta property="og:image" content="{DEFAULT_IMAGE}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="خريطة الموقع | {SITE}"><meta name="twitter:description" content="تصفح جميع أقسام ووصفات كوزينة DZ."><meta name="twitter:image" content="{DEFAULT_IMAGE}">
<link rel="stylesheet" href="style/style-main.css"><link rel="stylesheet" href="style/commun-recipes-pages.css"><script src="javascript/site-tags.js" defer></script>
{crumb_script([{'name':'الرئيسية','url':BASE+'/'},{'name':'خريطة الموقع','url':BASE+'/sitemap.html'}])}
<style>.sitemap-page{{max-width:1100px;margin:2rem auto;padding:1rem}}.sitemap-page section{{margin:1.5rem 0;padding:1rem;border:1px solid #ead7bf;border-radius:14px;background:#fff}}.sitemap-page ul{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.65rem;list-style:none;padding:0}}.sitemap-page a{{color:#8a4b16;text-decoration:none}}.sitemap-page a:hover{{text-decoration:underline}}</style></head>
<body><header class="sub-header"><div class="page-title"><h1>خريطة الموقع</h1><p>جميع أقسام ووصفات كوزينة DZ</p></div></header><nav class="breadcrumb" aria-label="مسار التنقل"><ol><li><a href="index.html">الرئيسية</a></li><li aria-current="page">خريطة الموقع</li></ol></nav>
<main class="sitemap-page"><section><h2>الصفحات والأقسام</h2><ul>{static_html}</ul></section>{''.join(sections)}</main><footer class="site-footer"><p>© 2026 كوزينة DZ</p><a href="index.html">العودة إلى الرئيسية</a></footer></body></html>'''

def make_xml(paths):
    root=ET.Element('urlset',{'xmlns':'http://www.sitemaps.org/schemas/sitemap/0.9'})
    for rel in paths:ET.SubElement(ET.SubElement(root,'url'),'loc').text=canonical(rel)
    return '<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(root,encoding='unicode')

def main():
    by_slug,groups=load_data()
    paths=['index.html']+[f'pages/{p.name}' for p in sorted((ROOT/'pages').glob('*.html'))]+[f'recipes/{p.name}' for p in sorted((ROOT/'recipes').glob('*.html')) if p.name!='recipe.html']
    for rel in paths:
        p=ROOT/rel; text=p.read_text(encoding='utf-8')
        recipe=by_slug.get(Path(rel).stem) if rel.startswith('recipes/') else None
        text=normalize_head(text,rel,recipe)
        text=add_breadcrumbs(text,rel,recipe)
        text=add_category_links(text,rel,groups)
        text=add_sitemap_footer(text,rel)
        p.write_text(text,encoding='utf-8')
    (ROOT/'sitemap.html').write_text(make_html_sitemap(groups),encoding='utf-8')
    sitemap_paths=['index.html']+[f'pages/{p.name}' for p in sorted((ROOT/'pages').glob('*.html')) if p.name!='favorites.html']+[f'recipes/{p.name}' for p in sorted((ROOT/'recipes').glob('*.html')) if p.name!='recipe.html']+['sitemap.html']
    (ROOT/'sitemap.xml').write_text(make_xml(sitemap_paths),encoding='utf-8')
    print(f'SEO generated: {len(paths)} pages normalized, {len(sitemap_paths)} sitemap URLs, {len(by_slug)} recipes.')

if __name__=='__main__':main()
