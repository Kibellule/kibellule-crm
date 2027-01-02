#!/usr/bin/env python3
"""Assemble le plugin Kibellule CRM pour Super Productivity.

    python3 build.py              le plugin
    python3 build.py standalone   Kozider : Canvas en une page web, sans Super Productivity (voir docs/kozider.md)

Le plugin :
- plugin/                          les fichiers du plugin (manifest.json, plugin.js, index.html, i18n/)
- dist/kibellule-crm-<version>.zip le ZIP à charger dans Super Productivity (Paramètres › Plugins)

Sources :
- src/crm/index.html      interface du CRM
- src/canvas/index.html   interface de Canvas (le tutoriel est inséré à la place de /*@@TUTORIAL@@*/)
- src/shell/index.html    page d'accueil qui affiche l'une ou l'autre (remplit __APPS__)
- src/tutorial/           contenu des deux canvas tutoriels, images et documents joints
- src/plugin.js           code exécuté dans la fenêtre principale de Super Productivity
- src/standalone/         ce qui remplace Super Productivity dans Kozider, la version autonome de Canvas (jamais inclus dans le plugin)
"""
import base64, json, os, sys, zipfile

VERSION = '1.7.1'
STANDALONE_VERSION = '0.2.0'
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
MAX_INDEX_HTML = 1024 * 1024  # limite de Super Productivity (MAX_PLUGIN_INDEX_HTML_SIZE)

MANIFEST = {
    'id': 'kibellule-crm',
    'name': 'Kibellule CRM',
    'version': VERSION,
    'manifestVersion': 1,
    'minSupVersion': '20.1.0',
    'description': 'CRM pour indépendants (contacts, entreprises, opportunités, échanges, devis et factures, rentabilité) '
                   'et Canvas (notes, listes, liens, photos, documents et kDrive), reliés aux projets, tâches et tags de Super Productivity.',
    'hooks': ['taskCreated'],
    'permissions': ['deleteProject'],
    'iFrame': True,
    'isSkipMenuEntry': True,
    'dataSharing': [
        {'recipient': 'WordPress.com mShots (capture de site)', 'hosts': ['s0.wp.com'], 'data': [],
         'optionalData': ['userText'], 'privacyPolicyUrl': 'https://automattic.com/privacy/'},
        {'recipient': 'Infomaniak kDrive', 'hosts': ['api.kdrive.infomaniak.com'], 'data': [],
         'optionalData': ['credentials', 'ids']},
    ],
    'i18n': {'languages': ['fr', 'en']},
}


def read(*p):
    with open(os.path.join(SRC, *p), encoding='utf-8') as f:
        return f.read()


def data_url(path, mime):
    with open(os.path.join(SRC, path), 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())


def fill(text, marker, value):
    if text.count(marker) != 1:
        raise SystemExit('Repère %s introuvable ou en double' % marker)
    return text.replace(marker, value)


def build():
    # tutoriels : images et documents joints intégrés en data URL
    imgs = {'logo': data_url('tutorial/logo.jpg', 'image/jpeg'), 'dash': data_url('tutorial/dashboard.jpg', 'image/jpeg')}
    docs = {}
    for lang, name in (('fr', 'Kibellule-CRM-aide-rapide.md'), ('en', 'Kibellule-CRM-quick-help.md')):
        with open(os.path.join(SRC, 'tutorial', 'aide-%s.md' % lang), 'rb') as f:
            raw = f.read()
        docs[lang] = {'name': name, 'size': len(raw), 'dataUrl': 'data:text/markdown;base64,' + base64.b64encode(raw).decode()}
    tuto = read('tutorial', 'tutorial.js')
    tuto = fill(tuto, '__TUTO_IMG__', json.dumps(imgs))
    tuto = fill(tuto, '__TUTO_DOC__', json.dumps(docs, ensure_ascii=False))

    canvas = fill(read('canvas', 'index.html'), '  /*@@TUTORIAL@@*/\n', tuto)
    crm = read('crm', 'index.html')
    # chaque interface devient une chaîne JavaScript dans la page d'accueil
    apps = json.dumps({'crm': crm, 'canvas': canvas}, ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\!--')
    index = fill(read('shell', 'index.html'), '__APPS__', apps)
    size = len(index.encode('utf-8'))
    if size > MAX_INDEX_HTML:
        raise SystemExit('index.html fait %d octets : Super Productivity refuse plus de %d' % (size, MAX_INDEX_HTML))

    i18n = json.dumps({'PLUGIN_NAME': 'Kibellule CRM'}, ensure_ascii=False, indent=2) + '\n'
    files = {
        'manifest.json': json.dumps(MANIFEST, ensure_ascii=False, indent=2) + '\n',
        'plugin.js': read('plugin.js'),
        'index.html': index,
        'i18n/fr.json': i18n,
        'i18n/en.json': i18n,
    }
    for name, text in files.items():
        p = os.path.join(ROOT, 'plugin', name)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    zpath = os.path.join(ROOT, 'dist', 'kibellule-crm-%s.zip' % VERSION)
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for name, text in files.items():
            z.writestr(name, text.encode('utf-8'))
    print('index.html : %d octets (limite : %d)' % (size, MAX_INDEX_HTML))
    print('ZIP : %s (%d octets)' % (os.path.relpath(zpath, ROOT), os.path.getsize(zpath)))


def build_standalone():
    """Kozider : Canvas seul, en une page : dist/kozider-<version>.html"""
    canvas = read('canvas', 'index.html')
    alt = json.loads(read('standalone', 'textes.json'))
    for original, *_ in alt:
        if original not in canvas:
            raise SystemExit('src/standalone/textes.json : texte absent de Canvas : ' + original)

    def js(value):  # valeur insérée dans un <script>
        return json.dumps(value, ensure_ascii=False).replace('</', '<\\/')

    inside = fill(read('standalone', 'inside.js'), '/*@@ALT_TEXTS@@*/', js(alt))
    inside = fill(inside, '/*@@TUTO_LOGO@@*/', js(data_url('tutorial/logo.jpg', 'image/jpeg')))
    inside += read('standalone', 'touch.js')
    # du tutoriel du plugin, on ne garde que les modèles fournis
    start = '  /* ================= Modèles fournis'
    tuto = read('tutorial', 'tutorial.js')
    if tuto.count(start) != 1:
        raise SystemExit('Repère « Modèles fournis » introuvable dans tutorial.js')
    inside += '\n' + tuto[tuto.index(start):]

    page = fill(canvas, '  /*@@TUTORIAL@@*/\n', inside)
    page = fill(page, '<title>Canvas – Kibellule CRM</title>',
                '<title>Kozider</title>\n<meta name="description" content="Kozider : penser, noter, relier.">\n<meta name="generator" content="Kozider %s">\n<script>\n%s</script>'
                % (STANDALONE_VERSION, read('standalone', 'adapter.js')))
    page = fill(page, '</style>\n</head>', read('standalone', 'style.css') + '</style>\n</head>')
    page = fill(page, 'content="width=device-width, initial-scale=1"', 'content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"')
    # les messages restent dans la page, même si elle est affichée dans le cadre d'un autre site
    page = fill(page, 'if (e.source !== window.parent) return;', 'if (e.source !== window) return;')
    page = fill(page, "window.parent.postMessage({ type: 'PLUGIN_MESSAGE', messageId, message }, '*');",
                "window.postMessage({ type: 'PLUGIN_MESSAGE', messageId, message }, '*');")
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    out = os.path.join(ROOT, 'dist', 'kozider-%s.html' % STANDALONE_VERSION)
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    print('Kozider : %s (%d octets)' % (os.path.relpath(out, ROOT), os.path.getsize(out)))


if __name__ == '__main__':
    target = sys.argv[1] if len(sys.argv) > 1 else 'plugin'
    if target == 'plugin':
        build()
    elif target == 'standalone':
        build_standalone()
    else:
        raise SystemExit('Cible inconnue : %s (plugin ou standalone)' % target)
