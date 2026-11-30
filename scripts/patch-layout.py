import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

LISTING_PAGES = {
    'algerien',
    'salads',
    'diet',
    'traditional-desserts',
    'modern-desserts',
    'favorites',
    'seasonal',
}

ADS = {
    'home-fluid': {
        'kind': 'in-feed',
        'format': 'fluid',
        'layout_key': '-fr+56+4k-d4+74',
        'slot': '7867079394',
    },
    'home-display': {
        'kind': 'display',
        'format': 'auto',
        'responsive': True,
        'slot': '3143411927',
    },
    'listing-fluid': {
        'kind': 'in-feed',
        'format': 'fluid',
        'layout_key': '-h9-h+8-jr+r8',
        'slot': '8546947691',
    },
    'listing-display': {
        'kind': 'display',
        'format': 'auto',
        'responsive': True,
        'slot': '1760836049',
    },
    'info-fluid': {
        'kind': 'in-feed',
        'format': 'fluid',
        'layout_key': '-h6-l+d-jc+qd',
        'slot': '6152718642',
    },
    'recipe-display': {
        'kind': 'display',
        'format': 'auto',
        'responsive': True,
        'slot': '5508509362',
    },
    'article-primary': {
        'kind': 'in-article',
        'format': 'fluid',
        'layout': 'in-article',
        'slot': '6118497380',
    },
    'article-secondary': {
        'kind': 'in-article',
        'format': 'fluid',
        'layout': 'in-article',
        'slot': '7319898418',
    },
    'multiplex': {
        'kind': 'multiplex',
        'format': 'autorelaxed',
        'slot': '6528123169',
    },
}


def page_type(path: Path) -> str:
    if path == ROOT / 'index.html':
        return 'home'
    if path.parent.name == 'recipes':
        return 'recipe'
    if path.parent.name == 'pages' and path.stem in LISTING_PAGES:
        return 'listing'
    return 'info'


def prefix_for(path: Path) -> str:
    return '../' if path.parent.name in {'pages', 'recipes'} else ''


def ad_markup(name: str) -> str:
    config = ADS[name]
    attrs = [
        f'class="ad-slot ad-slot--{config["kind"]}"',
        f'data-kozina-ad="{name}"',
        f'data-ad-kind="{config["kind"]}"',
        f'data-ad-slot="{config["slot"]}"',
        'aria-label="إعلان"',
    ]
    ad_attrs = [
        'class="adsbygoogle"',
        'style="display:block"',
        'data-ad-client="ca-pub-5656416032906373"',
        f'data-ad-slot="{config["slot"]}"',
        f'data-ad-format="{config["format"]}"',
    ]
    if config.get('layout_key'):
        ad_attrs.append(f'data-ad-layout-key="{config["layout_key"]}"')
    if config.get('layout'):
        ad_attrs.append(f'data-ad-layout="{config["layout"]}"')
    if config.get('responsive'):
        ad_attrs.append('data-full-width-responsive="true"')
    if config['kind'] == 'in-article':
        ad_attrs[1] = 'style="display:block; text-align:center;"'
    return f'<section {" ".join(attrs)}>\n  <ins {" ".join(ad_attrs)}></ins>\n</section>'


def remove_legacy_tags(text: str) -> str:
    patterns = [
        r'\s*<!-- Google Tag Manager -->.*?<!-- End Google Tag Manager -->',
        r'\s*<!-- AMP Analytics -->.*?<\/script>',
        r'\s*<amp-analytics\b[^>]*>.*?<\/amp-analytics>',
        r'\s*<!-- Google tag \(gtag\.js\) -->.*?<script[^>]+googletagmanager/gtag/js[^>]*><\/script>.*?<script>.*?gtag\([\'\"]config[\'\"].*?<\/script>',
        r'\s*<script[^>]*src=["\'][^"\']*googletagmanager/gtag/js[^"\']*["\'][^>]*>\s*</script>',
        r'\s*<script>\s*window\.dataLayer\s*=.*?gtag\([\'\"]config[\'\"].*?<\/script>',
        r'\s*<!-- Google AdSense -->.*?<meta\s+name="google-adsense-account"[^>]*>',
        r'\s*<script[^>]+pagead\.googlesyndication\.com[^>]*><\/script>',
        r'\s*<meta\s+name="google-adsense-account"[^>]*>',
        r'\s*<script[^>]+(?:javascript/)?ads\.js[^>]*><\/script>',
        r'\s*<div\s+class="ad-container[^>]*>.*?<\/div>',
        r'\s*<section\s+class="ad-slot[^>]*data-kozina-ad="[^"]+"[^>]*>.*?<\/section>',
    ]
    for pattern in patterns:
        text = re.sub(pattern, '', text, flags=re.IGNORECASE | re.DOTALL)
    return text


def add_body_metadata(text: str, kind: str) -> str:
    def replace(match: re.Match[str]) -> str:
        attrs = re.sub(r'\sdata-ads-page=(?:"[^"]*"|\'[^\']*\')', '', match.group('attrs'))
        return f'<body{attrs} data-ads-page="{kind}">'

    return re.sub(r'<body(?P<attrs>[^>]*)>', replace, text, count=1, flags=re.IGNORECASE)


def add_shared_assets(text: str, path: Path) -> str:
    prefix = prefix_for(path)
    css = f'{prefix}style/ads.css'
    loader = f'{prefix}javascript/site-tags.js'
    if css not in text:
        text = text.replace('</head>', f'  <link rel="stylesheet" href="{css}">\n</head>', 1)
    phase_css = f'{prefix}style/phase5-ux.css'
    if phase_css not in text:
        text = text.replace('</head>', f'  <link rel="stylesheet" href="{phase_css}">\n</head>', 1)
    if loader not in text:
        text = text.replace('</head>', f'  <script src="{loader}" defer></script>\n</head>', 1)
    for hint in ('<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'):
        if hint not in text:
            text = text.replace('</head>', f'  {hint}\n</head>', 1)
    for script in ('analytics.js', 'favorites.js'):
        src = f'{prefix}javascript/{script}'
        if src not in text:
            text = text.replace('</head>', f'  <script src="{src}" defer></script>\n</head>', 1)
    return text



def add_growth_navigation(text: str, path: Path) -> str:
    if 'data-growth-favorites-link' in text:
        return text
    if path.parent.name == 'recipes':
        favorites_href = '../pages/favorites.html'
        seasonal_href = '../pages/seasonal.html'
    elif path.parent.name == 'pages':
        favorites_href = 'favorites.html'
        seasonal_href = 'seasonal.html'
    else:
        favorites_href = 'pages/favorites.html'
        seasonal_href = 'pages/seasonal.html'
    nav = re.search(r'<ul class="nav-links"[^>]*>', text, flags=re.IGNORECASE)
    if not nav:
        return text
    links = (
        f'<li><a href="{favorites_href}" data-growth-favorites-link><i class="fas fa-heart" aria-hidden="true"></i> المفضلة</a></li>'
        f'<li><a href="{seasonal_href}" data-seasonal-link="all">وصفات الموسم</a></li>'
    )
    return text[:nav.end()] + '\n                ' + links + text[nav.end():]


def insert_before_footer(text: str, blocks: list[str]) -> str:
    footer = re.search(r'<footer\b', text, flags=re.IGNORECASE)
    if not footer:
        return text
    content = '\n'.join(blocks) + '\n'
    return text[:footer.start()] + content + text[footer.start():]


def insert_after_first_section(text: str, block: str) -> str:
    main = re.search(r'<main\b[^>]*>', text, flags=re.IGNORECASE)
    if not main:
        return text
    cursor = main.end()
    while True:
        section = re.search(r'<section\b[^>]*>', text[cursor:], flags=re.IGNORECASE)
        if not section:
            return text
        start = cursor + section.start()
        opening = section.group(0)
        end = text.find('</section>', cursor + section.end())
        if end == -1:
            return text
        if 'seasonal-section' not in opening:
            insert_at = end + len('</section>')
            return text[:insert_at] + '\n' + block + text[insert_at:]
        cursor = end + len('</section>')


def insert_after_cards_grid(text: str, block: str) -> str:
    match = re.search(r'<div\b[^>]*class="[^"]*cards-grid[^"]*"[^>]*>\s*</div>', text, flags=re.IGNORECASE)
    if not match:
        return text
    return text[:match.end()] + '\n' + block + text[match.end():]


def insert_after_class_section(text: str, class_name: str, block: str) -> str:
    match = re.search(rf'<section\b[^>]*class="[^"]*{re.escape(class_name)}[^"]*"[^>]*>.*?</section>', text, flags=re.IGNORECASE | re.DOTALL)
    if not match:
        return text
    return text[:match.end()] + '\n' + block + text[match.end():]


def add_ad_layout(text: str, kind: str) -> str:
    if kind == 'home':
        text = insert_after_first_section(text, ad_markup('home-fluid'))
        text = text.replace('</main>', ad_markup('home-display') + '\n</main>', 1)
        return insert_before_footer(text, [ad_markup('multiplex')])
    if kind == 'listing':
        text = insert_after_cards_grid(text, ad_markup('listing-fluid'))
        return insert_before_footer(text, [ad_markup('listing-display'), ad_markup('multiplex')])
    if kind == 'recipe':
        text = insert_after_class_section(text, 'recipe-description', ad_markup('article-primary'))
        text = insert_after_class_section(text, 'recipe-method', ad_markup('article-secondary'))
        return insert_before_footer(text, [ad_markup('recipe-display')])
    return insert_before_footer(text, [ad_markup('info-fluid'), ad_markup('multiplex')])


def add_recipe_engagement(text: str, path: Path) -> str:
    slug = path.stem
    article = re.search(r'<article class="recipe"([^>]*)>', text, flags=re.IGNORECASE)
    if article and 'data-recipe-slug=' not in article.group(1):
        attrs = article.group(1) + f' data-recipe-slug="{slug}"'
        text = text[:article.start()] + '<article class="recipe"' + attrs + '>' + text[article.end():]
    if 'data-recipe-rating' not in text:
        ingredients = re.search(r'<section class="recipe-ingredients"[^>]*>.*?</section>', text, flags=re.IGNORECASE | re.DOTALL)
        if ingredients:
            stars = ''.join(
                f'<button type="button" class="rating-star" data-rating="{value}" aria-label="تقييم {value} من 5" aria-pressed="false">★</button>'
                for value in range(1, 6)
            )
            panel = (
                '<section class="recipe-rating" aria-labelledby="rating-title" data-recipe-rating>'
                '<h2 id="rating-title">قيّم هذه الوصفة</h2>'
                '<p>رأيك يساعدنا على تحسين الوصفات. يُحفظ تقييمك على هذا الجهاز فقط.</p>'
                f'<div class="rating-stars" role="group" aria-label="اختر تقييماً من نجمة إلى خمس نجوم">{stars}</div>'
                '<p class="rating-feedback" aria-live="polite">لم تقيّم هذه الوصفة بعد.</p></section>'
            )
            text = text[:ingredients.end()] + '\n          ' + panel + text[ingredients.end():]
    text = re.sub(r'(<figure class="recipe-media">\s*<img\b)(?![^>]*fetchpriority=)', r'\1 fetchpriority="high" decoding="async"', text, count=1, flags=re.IGNORECASE)
    if 'data-favorite' not in text:
        recipe_header = re.search(r'<header class="recipe-header">', text, flags=re.IGNORECASE)
        if recipe_header:
            button = f'<button type="button" class="favorite-toggle recipe-favorite-toggle" data-favorite data-recipe-slug="{slug}" data-recipe-title="الوصفة" aria-pressed="false" aria-label="أضف الوصفة إلى المفضلة">♡</button>'
            text = text[:recipe_header.end()] + button + text[recipe_header.end():]
    if 'data-share="x"' not in text or 'data-share="pinterest"' not in text:
        text = text.replace(
            '<button type="button" data-share="copy">نسخ الرابط</button>',
            '<button type="button" data-share="copy">نسخ الرابط</button><button type="button" data-share="x">X</button><button type="button" data-share="pinterest">Pinterest</button>',
            1,
        )
    if 'data-share="print"' not in text:
        text = text.replace(
            '<button type="button" data-share="copy">نسخ الرابط</button>',
            '<button type="button" data-share="copy">نسخ الرابط</button><button type="button" data-share="print"><i class="fas fa-print" aria-hidden="true"></i> طباعة الوصفة</button>',
            1,
        )
    return text


def patch(path: Path) -> None:
    text = path.read_text(encoding='utf-8')
    kind = page_type(path)
    text = remove_legacy_tags(text)
    text = add_body_metadata(text, kind)
    text = add_shared_assets(text, path)
    text = add_growth_navigation(text, path)
    text = add_ad_layout(text, kind)
    if kind == 'recipe':
        text = add_recipe_engagement(text, path)
        engagement = f'{prefix_for(path)}javascript/recipe-engagement.js'
        if engagement not in text:
            text = text.replace('</body>', f'  <script src="{engagement}" defer></script>\n</body>', 1)
    path.write_text(text, encoding='utf-8')


pages = [ROOT / 'index.html', *sorted((ROOT / 'pages').glob('*.html')), *sorted((ROOT / 'recipes').glob('*.html'))]
for page in pages:
    patch(page)
print(f'Centralized tags and ad layout in {len(pages)} HTML pages.')
