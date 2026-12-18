# OpenCarMods en français

[Ouvrir le studio](https://opencarmods.fly.dev) · [Installation](../README.md#self-host) · [GitHub](https://github.com/elreco/opencarmods)

Cliquez sur **EN** pour passer en français. Aucune inscription à OpenCarMods n’est nécessaire.

## Importer et changer le décor

Sur mobile, choisissez la caméra arrière ou la galerie. Sur ordinateur, glissez la photo dans le studio, collez-la avec Ctrl/⌘ + V ou ouvrez le sélecteur. Vérifiez l’orientation et le nom du projet.

Gardez le décor d’origine ou choisissez le garage, le studio, la ville ou la montagne. Le studio repère la voiture dans le navigateur. **Le vert conserve les pixels de la voiture.** Vérifiez surtout les roues, les vitres, les rétros et l’aileron. Complétez au pinceau si nécessaire. Après confirmation, le studio envoie la photo entière au modèle, replace la partie protégée sur le résultat et garde l’original dans les versions. Un contour imprécis peut laisser un raccord visible.

Pour changer le décor plus tard, sélectionnez une version et ouvrez **⋯ → Changer le décor**. Le même menu permet de télécharger le PNG et de supprimer une version après confirmation. Sur ordinateur, le clic droit ouvre aussi le menu. L’original est protégé.

## Préparer les modifications

Importez une photo ou utilisez la Porsche de démonstration. Les trois versions de la démo sont déjà disponibles. Choisissez une peinture, des jantes et une hauteur de caisse. Chaque choix apparaît immédiatement dans **Modifications**. Cliquez sur une ligne pour l’ajuster ou sur la croix pour la retirer. Utilisez **Ajouter des précisions** pour affiner les choix, par exemple « Garder le toit noir ».

Dans **Pièces**, ajoutez jusqu’à trois photos de référence et sélectionnez les emplacements. Le garage garde vos réglages et références dans ce navigateur. Les fichiers de projet exportés contiennent les versions enregistrées et leurs consignes, sans les sélections en attente ni les photos de référence.

## Pièces et budget

Ouvrez le sac à côté de **Versions** ou choisissez **Catalogue** dans les outils Jantes, Covering, Kit carrosserie ou Pièces. Le catalogue indépendant contient quatre jantes OZ Racing, huit teintes 3M et deux lames Maxton Design. Les teintes à l’écran sont indicatives.

- **Importer** récupère les informations disponibles sur les fiches compatibles OZ Racing et Maxton Design via le relais. Les variantes et les tarifs doivent être vérifiés. Pour les autres sites, conservez le lien HTTPS, ajoutez une photo et complétez la fiche. Vous pouvez aussi charger un [catalogue JSON](catalog.md).
- **Véhicule** permet une saisie manuelle ou une reconnaissance facultative. L’analyse transmet la photo entière au modèle affiché après confirmation et peut coûter des crédits. Corrigez la génération, la phase, l’année et la finition avant de valider. Seules les deux lames pour Golf 8 ont des règles de correspondance. Vérifiez le montage avec un professionnel.
- **Essayer sur ma voiture** ajoute le produit au brouillon sans lancer de génération. Le contrôle générique correspondant peut remplacer cette sélection.
- **Liste d’achat** permet de reprendre les pièces du brouillon ou du rendu courant. Renseignez les prix et les quantités, puis exportez le CSV. Chaque devise a son propre total, hors pose, livraison et prix manquants.

## Essayer un réglage

Pour essayer un kit sur un covering, enregistrez le covering comme rendu ou utilisez **Figer comme base** avant de choisir la pièce. Les choix en attente sont régénérés ensemble.

**Protection auto** s’active sans tracé quand le brouillon contient uniquement des jantes, des éléments de kit ou des références compatibles (jantes, pare-chocs, aileron, bas de caisse, diffuseur, échappement). Le navigateur repère la silhouette puis estime une zone d’après la pièce. Cette étape utilise le processeur ou le GPU de votre appareil, sans requête d’image payante. Le même détourage sert pour les autres pièces de la photo en cours.

**Seule la zone bleue est modifiable.** Vérifiez sa position sur la miniature. **Inverser** change de côté si le studio a confondu l’avant et l’arrière. **Ajuster** permet une retouche facultative au pinceau. **Image entière** désactive la protection. Hors du bleu, le studio reprend les pixels de la version de départ. Le modèle reçoit la photo complète.

Si la voiture est mal détectée ou si le brouillon mélange un kit avec une modification globale comme une peinture, le rendu peut concerner la photo entière. Le studio ne détermine pas les contours exacts de chaque pièce. Une sélection manuelle reste prioritaire.

Le balayage et le chronomètre indiquent que la génération est en cours. Les aperçus OpenAI peuvent afficher jusqu’à deux images intermédiaires pendant le même appel.

Cliquez sur **Aperçu IA** sous la photo. Vérifiez le modèle et les photos avant l’envoi. Avec OpenAI, le studio demande une image JPEG de qualité réduite à GPT Image. Avec Gemini ou OpenRouter, il demande un aperçu de 512 px à Gemini 3.1 Flash Image. Codex et les API personnalisées conservent le parcours de rendu classique.

**Aperçu auto** est désactivé par défaut. Si vous l’activez pour cette photo, chaque pause de 1,2 seconde dans vos réglages peut déclencher une nouvelle requête payante. Le studio attend que vous fermiez les précisions avec **Terminer**. Il garde en mémoire les quatre derniers aperçus. Changer de photo, de référence, de masque ou de connexion désactive le mode auto. Arrêter une génération ne garantit pas son remboursement.

Choisissez **Figer comme base** pour l’enregistrer comme version sans nouvel envoi. Pour un rendu en qualité normale, utilisez **Rendu final**. Le modèle sélectionné repart de la photo de travail et le résultat peut varier.

## Générer un rendu groupé

Ouvrez **Vérifier les choix**. Le studio construit automatiquement les instructions à partir de vos sélections. Vérifiez les images, les instructions et le fournisseur, puis confirmez avec **Envoyer et générer**. Le studio envoie une seule demande de rendu pour l’ensemble des modifications. L’analyse facultative avec Claude demande une confirmation distincte.

Vous pouvez aussi utiliser le **Transfert manuel vers ChatGPT**. Vérifiez séparément les dimensions et la compatibilité des pièces sur le véhicule réel.

Dans **Connecter une IA**, choisissez le fournisseur puis le modèle dans la liste. Une indication précise quel modèle traite les aperçus. Les modèles accessibles dépendent de votre compte.

- **OpenRouter** charge son catalogue en direct et propose une liste de secours si le chargement échoue. La connexion par redirection conserve votre choix. Vous pouvez aussi utiliser une clé personnelle.
- **OpenAI et Gemini** utilisent une clé API personnelle. Le relais du site transmet la clé et les images sans les conserver.
- **Claude**, avec une clé Anthropic ou via OpenRouter, aide à préciser les instructions. Le rendu nécessite un fournisseur d’images.
- **ChatGPT via Codex** utilise un connecteur facultatif sur le même ordinateur. La génération dépend des droits du compte. Le transfert manuel reste possible.

Les clés et les modèles sont enregistrés automatiquement dans ce navigateur. Les clés chiffrées dans IndexedDB sont exclues des exports. Toute personne utilisant ce profil peut se servir des connexions. Sur un appareil partagé, utilisez **Oublier** puis fermez les autres onglets du studio. Les fournisseurs peuvent facturer les requêtes. La sélection ne cache pas la photo envoyée. Pour masquer une plaque avant envoi, utilisez **Zone à modifier → Occulter** puis vérifiez la nouvelle version.

## Connecter ChatGPT

Installez Node.js 22.16 ou supérieur et connectez-vous à ChatGPT dans Codex. [Téléchargez le connecteur](https://opencarmods.fly.dev/OpenCarMods-Connector.zip), décompressez-le puis ouvrez **OpenCarMods.cmd** sous Windows ou lancez `sh OpenCarMods.command` sous macOS ou Linux. Le studio s’ouvre automatiquement. Autorisez l’accès au réseau local si le navigateur le demande et gardez le connecteur ouvert. Le même navigateur peut se reconnecter après actualisation.

Pour un jumelage manuel avec la CLI Codex, ouvrez un terminal à la racine du dépôt.

```sh
npm ci
codex login
npm run connector
```

Si Codex est déjà connecté à ChatGPT, ignorez la deuxième commande. Sous Windows, pour conserver les rendus sur le disque D, lancez plutôt `./apps/connector/start.ps1` dans PowerShell à la place de la dernière commande.

Dans **Connecter une IA → ChatGPT · Codex**, saisissez le code à usage unique du terminal. Autorisez l’accès au réseau local. Utilisez Ctrl+C pour arrêter le connecteur. Pour une autre adresse du studio, définissez la variable d’environnement `OCM_ORIGIN` avant le démarrage.

## Sauvegarde et partage

Le garage est enregistré dans ce navigateur. Exportez régulièrement un fichier **.opencarmods** puis réimportez-le avec **Importer**. Il contient les anciennes versions, la photo d’origine, les consignes, le profil du véhicule, les produits et les liens de la liste d’achat. Pour partager uniquement le résultat, choisissez une image PNG, JPEG ou WebP.

## Auto-hébergement

Depuis un clone du dépôt, exécutez `npm ci`, `npm run build` puis `npm start`. Ouvrez [localhost:8080](http://localhost:8080). Utilisez HTTPS pour un accès distant. Pour contribuer, consultez le [guide](../CONTRIBUTING.md).
