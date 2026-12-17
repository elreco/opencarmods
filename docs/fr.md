# OpenCarMods en français

[Ouvrir le studio](https://opencarmods.fly.dev) · [Installation](../README.md#self-host) · [GitHub](https://github.com/elreco/opencarmods)

Cliquez sur **EN** pour passer en français. Aucune inscription à OpenCarMods n’est nécessaire.

## Premier essai gratuit

Choisissez une couleur sur la Porsche orange puis **Appliquer**. Le curseur **Comparer** permet de voir le changement. Les trois versions de démonstration sont des images préexistantes générées par IA.

Sur votre propre voiture, utilisez **Importer** puis **Masque**. Peignez les panneaux de carrosserie, corrigez avec la gomme et validez avec la coche. Choisissez une couleur et une finition. Le calcul se fait dans le navigateur. Les reflets et les finitions sont approximatifs.

## Rendu IA

Choisissez une catégorie, joignez éventuellement une à trois photos de référence puis décrivez le résultat voulu. Exemple de consigne pour des jantes.

> Utilise les jantes de la deuxième photo sur les deux roues visibles. Conserve les pneus, les disques de frein, les étriers jaunes et la hauteur d’origine.

Avant l’envoi, vérifiez les photos, le fournisseur et le texte. Les dimensions et la compatibilité des pièces restent à vérifier sur le véhicule réel.

- **OpenRouter** propose une connexion directe ou une clé personnelle, puis le choix du modèle.
- **OpenAI et Gemini** utilisent une clé API personnelle. Le relais du site transmet la clé et les images sans les conserver.
- **Claude** aide à préciser les instructions. Le rendu nécessite un fournisseur d’images.
- **ChatGPT via Codex** utilise un connecteur facultatif sur le même ordinateur. La génération dépend des droits du compte. Le transfert manuel reste possible.

Les clés sont oubliées au rechargement. Les fournisseurs peuvent facturer les requêtes. Le masque limite les pixels remplacés au retour du rendu. Il ne cache pas la photo envoyée. Pour masquer une plaque avant envoi, utilisez le bouclier dans **Masque** puis vérifiez la nouvelle version.

## Connecter ChatGPT

Installez Node.js 22.16 ou supérieur et la CLI Codex, puis ouvrez un terminal à la racine du dépôt.

```sh
npm ci
codex login
npm run connector
```

Si Codex est déjà connecté à ChatGPT, ignorez la deuxième commande. Sous Windows, pour conserver les rendus sur le disque D, lancez plutôt `./apps/connector/start.ps1` dans PowerShell à la place de la dernière commande.

Dans **Connecter une IA → ChatGPT · Codex**, saisissez le code à usage unique du terminal. Autorisez l’accès au réseau local. Utilisez Ctrl+C pour arrêter le connecteur. Pour une autre adresse du studio, définissez la variable d’environnement `OCM_ORIGIN` avant le démarrage.

## Sauvegarde et partage

Le garage est enregistré dans ce navigateur. Exportez régulièrement un fichier **.opencarmods** puis réimportez-le avec **Importer**. Il contient les anciennes versions, la photo d’origine et les consignes. Pour partager uniquement le résultat, choisissez une image PNG, JPEG ou WebP.

## Auto-hébergement

Depuis un clone du dépôt, exécutez `npm ci`, `npm run build` puis `npm start`. Ouvrez [localhost:8080](http://localhost:8080). Utilisez HTTPS pour un accès distant. Pour contribuer, consultez le [guide](../CONTRIBUTING.md).
