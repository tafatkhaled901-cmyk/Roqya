#!/usr/bin/env python3
"""Générateur du site statique Roqya.

Lit data/ruqyah.json, vérifie la structure de chaque entrée, puis produit le
site dans docs/ (dossier servi par GitHub Pages).

Utilisation :
    python build.py            # génère docs/
    python build.py --serve    # génère puis sert le site sur http://localhost:8000
"""
from __future__ import annotations

import argparse
import functools
import hashlib
import html
import http.server
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data" / "ruqyah.json"
TEMPLATE = ROOT / "templates" / "index.html"
STATIC = ROOT / "static"
OUT = ROOT / "docs"

REQUIRED = {
    "id": str,
    "categorie": str,
    "type": str,
    "titre_fr": str,
    "reference": str,
    "texte_arabe": str,
    "translitteration": str,
    "traduction_fr": str,
    "nombre_repetitions": str,
    "etapes_pratiques": list,
}
TYPES = {"coran", "hadith"}


def validate(doc: dict) -> list[str]:
    """Retourne la liste des erreurs trouvées (vide si tout est correct)."""
    errors: list[str] = []
    cats = {c["id"] for c in doc.get("categories", [])}
    seen: set[str] = set()
    for i, e in enumerate(doc.get("entrees", [])):
        label = e.get("id", f"#{i}")
        for key, typ in REQUIRED.items():
            if key not in e:
                errors.append(f"{label}: champ manquant « {key} »")
            elif not isinstance(e[key], typ):
                errors.append(f"{label}: « {key} » doit être de type {typ.__name__}")
            elif typ is str and not e[key].strip():
                errors.append(f"{label}: « {key} » est vide")
        if e.get("id") in seen:
            errors.append(f"{label}: identifiant en double")
        seen.add(e.get("id"))
        if e.get("categorie") not in cats:
            errors.append(f"{label}: catégorie inconnue « {e.get('categorie')} »")
        if e.get("type") not in TYPES:
            errors.append(f"{label}: type doit être 'coran' ou 'hadith'")
        if e.get("type") == "hadith" and not e.get("preuves"):
            errors.append(f"{label}: un hadith doit avoir au moins une preuve référencée")
        for p in e.get("preuves", []):
            if not p.get("lien", "").startswith("https://"):
                errors.append(f"{label}: preuve sans lien de vérification")
    return errors


AYAH_COUNTS = {112: 4, 113: 5, 114: 6}  # sourates complètes utilisées hors du Coran (fiche hadith)
REF_RE = re.compile(r"(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?")


def audio_ayat(entry: dict) -> list[list[int]]:
    """Liste [sourate, verset] à jouer pour une fiche, déduite de la référence coranique."""
    if entry.get("audio_ayat"):
        refs = entry["audio_ayat"]
    elif entry.get("type") == "coran":
        refs = [[int(a), int(b), int(c or b)] for a, b, c in REF_RE.findall(entry["reference"])]
    else:
        return []
    out: list[list[int]] = []
    for sura, start, end in refs:
        # basmala (1:1) avant une sourate lue depuis son début, sauf Al-Fâtiha et At-Tawba
        if start == 1 and sura not in (1, 9):
            out.append([1, 1])
        out.extend([sura, n] for n in range(start, end + 1))
    return out


def build() -> None:
    doc = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    errors = validate(doc)
    if errors:
        print("Erreurs dans data/ruqyah.json :", *errors, sep="\n  - ")
        sys.exit(1)

    for e in doc["entrees"]:
        e["audio"] = audio_ayat(e)
        # Fichier MP3 pré-généré pour les invocations (voir tools/generer_audio.py)
        mp3 = STATIC / "audio" / f"{e['id']}.mp3"
        e["audio_fichier"] = f"static/audio/{e['id']}.mp3" if mp3.exists() else None

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(STATIC, OUT / "static")

    # Les données sont intégrées dans la page (fonctionne aussi en ouvrant le
    # fichier directement) et publiées à part pour qui veut les réutiliser.
    payload = json.dumps(doc, ensure_ascii=False)
    (OUT / "data.json").write_text(payload, encoding="utf-8")
    page = TEMPLATE.read_text(encoding="utf-8")
    page = page.replace("{{TITLE}}", html.escape(doc["meta"]["titre"]))
    page = page.replace("{{DATA}}", payload.replace("</", "<\\/"))
    page = page.replace("{{COUNT}}", str(len(doc["entrees"])))
    (OUT / "index.html").write_text(page, encoding="utf-8")
    (OUT / ".nojekyll").write_text("", encoding="utf-8")

    # Application installable (PWA) : manifeste + service worker hors connexion.
    shutil.copy(ROOT / "templates" / "manifest.webmanifest", OUT / "manifest.webmanifest")
    files = ["./"] + sorted(
        f.relative_to(OUT).as_posix() for f in OUT.rglob("*")
        if f.is_file() and f.name not in (".nojekyll", "index.html")
    )
    version = hashlib.sha256(
        b"".join((OUT / f).read_bytes() for f in ["index.html"] + files[1:])
    ).hexdigest()[:12]
    sw = (ROOT / "templates" / "sw.js").read_text(encoding="utf-8")
    sw = sw.replace("{{VERSION}}", version).replace("{{FILES}}", json.dumps(files))
    (OUT / "sw.js").write_text(sw, encoding="utf-8")
    print(f"Site généré dans {OUT.relative_to(ROOT)}/ ({len(doc['entrees'])} entrées).")


def serve(port: int) -> None:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(OUT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as srv:
        print(f"Ouvrez http://localhost:{port}  (Ctrl+C pour arrêter)")
        srv.serve_forever()


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--serve", action="store_true", help="servir le site après génération")
    ap.add_argument("--port", type=int, default=8000)
    args = ap.parse_args()
    build()
    if args.serve:
        serve(args.port)
