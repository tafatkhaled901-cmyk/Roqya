"""Génère un MP3 arabe pour chaque invocation (entrées de type « hadith »).

Les versets du Coran sont lus par de vrais récitateurs (everyayah.com) ; les
invocations tirées des hadiths n'ont pas d'enregistrement de référence, on
pré-génère donc un fichier audio avec une voix arabe (Google, via gTTS) et on
l'héberge dans le dépôt : l'écoute marche sur tous les téléphones sans voix
arabe installée.

Usage : pip install gTTS ; python tools/generer_audio.py [--force] [id ...]
Puis : python build.py
"""
import json
import re
import sys
from pathlib import Path

from gtts import gTTS

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "ruqyah.json"
OUT = ROOT / "static" / "audio"


def texte_a_lire(arabe: str) -> str:
    t = re.sub(r"\([^)]*\)", "", arabe)  # retire les précisions entre parenthèses
    t = t.replace("—", "،").replace("…", "،")
    return re.sub(r"\s+", " ", t).strip()


def main() -> None:
    force = "--force" in sys.argv
    ids = [a for a in sys.argv[1:] if not a.startswith("--")]
    OUT.mkdir(parents=True, exist_ok=True)
    doc = json.loads(DATA.read_text(encoding="utf-8"))
    for e in doc["entrees"]:
        if e["type"] != "hadith" or e.get("audio_ayat") or (ids and e["id"] not in ids):
            continue
        cible = OUT / f"{e['id']}.mp3"
        if cible.exists() and not force:
            continue
        gTTS(texte_a_lire(e["texte_arabe"]), lang="ar", slow=False).save(cible)
        print("ok", cible.name)


if __name__ == "__main__":
    main()
