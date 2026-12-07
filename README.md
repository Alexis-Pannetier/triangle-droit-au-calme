# Triangle Droit au Calme — Logo

<p align="center">
  <img src="logo_triangle.png" alt="Logo Triangle Droit au Calme" width="300">
  <img src="logo_house.png" alt="Logo Triangle Droit au Calme maison" width="300">
</p>

Sources SVG du logo et export automatique en PNG.

| Fichier | Description |
|---|---|
| `logo_triangle.svg` / `.png` / `.ico` | Triangle dégradé, colombe en blanc |
| `logo_house.svg` / `.png` / `.ico` | Triangle vert uni avec toit et cheminée, colombe en blanc |
| `logo_house2.svg` / `.png` / `.ico` | `logo_house` avec le texte « Droit au calme » souligné |

## Installation

```bash
npm install
```

## Générer les PNG

```bash
npm run png          # taille d'origine (740×645)
npm run png:2x       # double résolution (1480×1290)
node svg-to-png.mjs 4  # facteur d'échelle libre
npm run png:watch    # régénère à chaque enregistrement d'un SVG
```

Chaque `.svg` du dossier est converti en `.png` et en `.ico` du même nom (transparence conservée).
L'icône est carrée, logo centré, et contient les tailles 16, 24, 32, 48, 64, 128 et 256 px.
Un nouveau SVG ajouté au dossier est pris en compte sans configuration.

## Automatique dans VS Code

La tâche `.vscode/tasks.json` lance `png:watch` à l'ouverture du dossier.
À la première ouverture, autoriser les tâches automatiques :
`Ctrl+Shift+P` → *Tasks: Manage Automatic Tasks* → *Allow*.
