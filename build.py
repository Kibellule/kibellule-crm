#!/usr/bin/env python3
"""Assemble le plugin Kibellule CRM pour Super Productivity.

    python3 build.py

Produit :
- plugin/                          les fichiers du plugin (manifest.json, plugin.js, index.html, i18n/)
- dist/kibellule-crm-<version>.zip le ZIP à charger dans Super Productivity (Paramètres › Plugins)

Sources :
- src/crm/index.html      interface du CRM
- src/canvas/index.html   interface de Canvas (le tutoriel est inséré à la place de /*@@TUTORIAL@@*/)
- src/shell/index.html    page d'accueil qui affiche l'une ou l'autre (remplit __APPS__)
- src/tutorial/           contenu des deux canvas tutoriels, images et documents joints
- src/plugin.js           code exécuté dans la fenêtre principale de Super Productivity
"""
import base64, json, os, zipfile

VERSION = '1.2.0'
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


if __name__ == '__main__':
    build()
