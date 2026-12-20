# Roqya — versets du Coran et invocations authentiques

Application web statique, générée en Python, pour consulter les textes de roqya (ruqyah) :
texte arabe vocalisé (de droite à gauche), translittération, traduction française du sens,
nombre de répétitions, étapes pratiques et **références vérifiables** (lien sunnah.com pour chaque hadith).

> ⚠️ La roqya ne remplace pas un avis ni un suivi médical. En cas de problème de santé, consultez un professionnel de santé.

## Architecture

```
roqya-app/
├── data/
│   └── ruqyah.json        ← la base de données (seul fichier à modifier pour ajouter des textes)
├── templates/
│   └── index.html         ← gabarit HTML de la page
├── static/
│   ├── style.css          ← mise en page responsive, mode sombre automatique
│   └── app.js             ← recherche, filtres, affichage/masquage, copie
├── build.py               ← générateur Python : valide le JSON puis produit docs/
├── docs/                  ← site généré, publié par GitHub Pages (ne pas modifier à la main)
│   ├── index.html
│   ├── data.json
│   └── static/
├── .gitignore
└── README.md
```

**Pourquoi ce choix ?** Un site statique est gratuit à héberger sur GitHub Pages, très rapide et sans serveur à maintenir.
Python sert à *valider* les données (champs obligatoires, catégories, preuves avec lien) et à *générer* la page.
Aucune dépendance à installer : seule la bibliothèque standard de Python 3.9+ est utilisée.

## Structure d'une entrée (`data/ruqyah.json`)

```json
{
  "id": "main-sur-la-douleur",
  "categorie": "guerison",
  "situations": ["douleur", "maladie", "guérison"],
  "type": "hadith",
  "titre_fr": "Poser la main sur l'endroit de la douleur",
  "reference": "Sahih Muslim 2202 (d'après 'Uthmân ibn Abî al-'Âs)",
  "texte_arabe": "بِاسْمِ اللَّهِ (×٣) — أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ (×٧)",
  "translitteration": "Bismillâh (×3) — A'ûdhu billâhi wa qudratihi min charri mâ ajidu wa uhâdhir (×7)",
  "traduction_fr": "Au nom d'Allah (3 fois). Je cherche refuge auprès d'Allah ...",
  "nombre_repetitions": "« Bismillâh » 3 fois, puis la formule 7 fois",
  "etapes_pratiques": ["Poser la main sur l'endroit douloureux.", "..."],
  "preuves": [
    { "recueil": "Sahih Muslim", "numero": "2202", "lien": "https://sunnah.com/muslim:2202",
      "resume_fr": "...", "extrait_arabe": "..." }
  ],
  "note": ""
}
```

Catégories disponibles : `protection`, `guerison`, `mauvais_oeil`, `sorcellerie`, `apaisement`, `sommeil`, `matin_soir`, `waswas`, `fondements`.

Chaque preuve a un champ `degre` (ex. « Sahih (recueil authentique) », « Hasan (Al-Albânî) »). Les hadiths jugés faibles sont exclus.

`build.py` refuse de générer le site si un champ manque, si une catégorie est inconnue,
ou si un hadith n'a pas de preuve avec lien de vérification.

## Écoute audio

Chaque fiche a un bouton **🔊 Écouter** :
- **Versets du Coran** : récitation verset par verset depuis [everyayah.com](https://everyayah.com) (Al-Afasy, Al-Husary ou Abdul Basit, au choix). Les versets à jouer sont déduits automatiquement de la `reference` par `build.py` (champ `audio` dans `docs/data.json`) ; une fiche hadith peut préciser `audio_ayat` (ex. `[[112,1,4]]`).
- **Invocations des hadiths** : fichiers MP3 arabes pré-générés (voix Google via gTTS) dans `static/audio/<id>.mp3`, donc lisibles sur tous les téléphones sans réglage. Pour une nouvelle invocation : `pip install gTTS`, `python tools/generer_audio.py` puis `python build.py`. Sans fichier MP3, le site se rabat sur la voix de synthèse de l'appareil.
- Le menu « Répéter » permet d'écouter 1, 3 ou 7 fois.

## Sources et fiabilité

| Contenu | Source |
|---|---|
| Texte du Coran | Texte uthmani de [Tanzil](https://tanzil.net), via le paquet `quran-json` (CC BY-SA 4.0), copié tel quel |
| Traduction du Coran | Muhammad Hamidullah (via Tanzil) |
| Translittération du Coran | Tanzil, légèrement adaptée pour le français (approximative) |
| Hadiths | Texte arabe et numéro vérifiés un par un sur [sunnah.com](https://sunnah.com) (numérotation sunnah.com) ; traduction du sens rédigée pour ce projet |

Hadiths utilisés (53 fiches au total) :
- Sahih al-Bukhari : 247, 2311, 3276, 3282, 3293, 3371, 5009, 5016, 5017, 5445, 5678, 5736, 5738, 5740, 5742, 5743, 5745, 5749, 6324, 6346, 6369, 6986, 7044
- Sahih Muslim : 780, 804a, 2186, 2188, 2200, 2202, 2203a, 2204, 2262, 2708a, 2709a
- Sunan Abî Dâwûd : 3106, 3896, 5082, 5088, 5090 (degré selon Al-Albânî)
- Jâmi' at-Tirmidhî : 3388, 3505, 3575 ; Sunan Ibn Mâjah : 3509 (degré selon Darussalam)
Les versets couramment lus en roqya (sorcellerie, djinns, mauvais œil, versets de la guérison, etc.) sont signalés comme une pratique de savants,
sans hadith qui en fixe précisément la liste.

**Avant de publier, faites relire le contenu par une personne de science.**

## Utilisation en local

```bash
python build.py            # génère docs/
python build.py --serve    # génère puis ouvre un serveur sur http://localhost:8000
```

Vous pouvez aussi ouvrir directement `docs/index.html` dans le navigateur (les données sont intégrées à la page).

## Ajouter un texte

1. Ajoutez une entrée dans `data/ruqyah.json` (copiez une entrée existante).
2. Lancez `python build.py` : les erreurs éventuelles s'affichent.
3. Committez `data/ruqyah.json` **et** le dossier `docs/` régénéré.

N'ajoutez que des textes dont la référence est vérifiée ; si un doute existe, écrivez-le dans `note`.

## Mise en ligne sur GitHub

1. Créez un dépôt vide sur https://github.com/new (par exemple `roqya`), sans README.
2. Dans le dossier du projet :

```bash
git init
git add .
git commit -m "Première version de l'application Roqya"
git branch -M main
git remote add origin https://github.com/VOTRE-NOM/roqya.git
git push -u origin main
```

3. Activez GitHub Pages : **Settings → Pages → Build and deployment → Source : « Deploy from a branch »**,
   branche **`main`**, dossier **`/docs`**, puis **Save**.
4. Après une à deux minutes, le site est disponible à `https://VOTRE-NOM.github.io/roqya/`.

Pour chaque mise à jour :

```bash
python build.py
git add .
git commit -m "Ajout de nouveaux textes"
git push
```

### Et si je veux une vraie application Python (Flask) ?

Ce n'est pas nécessaire pour ce projet. GitHub Pages n'exécute pas Python : il sert uniquement des fichiers statiques.
Si plus tard vous voulez des comptes utilisateurs ou une base de données, il faudra un hébergeur Python
(Render, PythonAnywhere, Railway…) ; le fichier `data/ruqyah.json` pourra être réutilisé tel quel.

## Licence

Code : libre d'utilisation. Texte et traduction du Coran : selon les conditions de Tanzil (usage non commercial, avec attribution) et CC BY-SA 4.0 pour `quran-json`.

## Application installable (PWA)

Le site est aussi une application : en ouvrant https://tafatkhaled901-cmyk.github.io/Roqya/ sur Android (Chrome), le bouton **📲 Installer l'application** l'ajoute à l'écran d'accueil comme une vraie appli. Sur iPhone : Safari → Partager → « Sur l'écran d'accueil ».

- `templates/manifest.webmanifest` : nom, couleurs et icônes (`static/icons/`).
- `templates/sw.js` : service worker généré par `build.py` (liste des fichiers + version). Une fois installée, l'application fonctionne hors connexion, y compris l'audio des invocations ; les récitations des versets demandent Internet.
