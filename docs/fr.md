# OpenCarMods en français

[Ouvrir le studio](https://opencarmods.fly.dev) · [Installation](../README.md#self-host) · [GitHub](https://github.com/elreco/opencarmods)

Cliquez sur **EN** pour passer en français. Aucune inscription à OpenCarMods n’est nécessaire.

## Préparer les modifications

Importez une photo ou utilisez la Porsche de démonstration. Les trois versions de la démo sont déjà disponibles. Choisissez une peinture, des jantes et une hauteur de caisse. Chaque choix apparaît immédiatement dans **Modifications**. Cliquez sur une ligne pour l’ajuster ou sur la croix pour la retirer. Utilisez **Ajouter des précisions** pour affiner les choix, par exemple « Garder le toit noir ».

Dans **Pièces**, ajoutez jusqu’à trois photos de référence et sélectionnez les emplacements. Le garage garde vos réglages et références dans ce navigateur. Les fichiers de projet exportés contiennent les versions enregistrées et leurs consignes, sans les sélections en attente ni les photos de référence.

## Essayer un réglage

Cliquez sur **Aperçu IA** sous la photo. Vérifiez le modèle et les photos avant l’envoi. Avec OpenAI, le studio demande une image JPEG de qualité réduite à GPT Image. Avec Gemini ou OpenRouter, il demande un aperçu de 512 px à Gemini 3.1 Flash Image. Codex et les API personnalisées conservent le parcours de rendu classique.

**Aperçu auto** est désactivé par défaut. Si vous l’activez pour cette photo, chaque pause de 1,2 seconde dans vos réglages peut déclencher une nouvelle requête payante. Le studio attend que vous fermiez les précisions avec **Terminer**. Il garde en mémoire les quatre derniers aperçus. Changer de photo, de référence, de masque ou de connexion désactive le mode auto. Arrêter une génération ne garantit pas son remboursement.

Choisissez **Conserver l’aperçu** pour l’enregistrer comme version sans nouvel envoi. Pour un rendu en qualité normale, utilisez **Rendu final**. Le modèle sélectionné repart de la photo de travail et le résultat peut varier.

## Générer un rendu groupé

Ouvrez **Vérifier les choix**. Le studio construit automatiquement les instructions à partir de vos sélections. Vérifiez les images, les instructions et le fournisseur, puis confirmez avec **Envoyer et générer**. Le studio envoie une seule demande de rendu pour l’ensemble des modifications. L’analyse facultative avec Claude demande une confirmation distincte.

Vous pouvez aussi utiliser le **Transfert manuel vers ChatGPT**. Vérifiez séparément les dimensions et la compatibilité des pièces sur le véhicule réel.

Dans **Connecter une IA**, choisissez le fournisseur puis le modèle dans la liste. Une indication précise quel modèle traite les aperçus. Les modèles accessibles dépendent de votre compte.

- **OpenRouter** charge son catalogue en direct et propose une liste de secours si le chargement échoue. La connexion par redirection conserve votre choix. Vous pouvez aussi utiliser une clé personnelle.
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
