# OpenCarMods en français

[Ouvrir le studio](https://opencarmods.alexandrelecorre-pro.chatgpt.site) · [Démo vidéo · 52 s](https://github.com/elreco/opencarmods#readme) · [Installation](#auto-hébergement) · [GitHub](https://github.com/elreco/opencarmods)

Cliquez sur **EN** pour passer en français. Aucune inscription à OpenCarMods n’est nécessaire.

## Une voiture, plusieurs vues

Dans **Nouveau projet**, ajoutez jusqu’à 12 photos ensemble ou en plusieurs fois. Le sélecteur, le glisser-déposer et Ctrl/⌘ + V fonctionnent aussi dans **Vues** pour compléter le projet ouvert. Dans **Vues**, ajoutez des angles, suivez le guide de prise de vue ou réorganisez les photos. Une vidéo lisible de 2 à 120 secondes (250 Mo maximum) permet d’extraire jusqu’à huit vues sur votre appareil. Chaque vue garde son original, son brouillon, son historique et son avant/après.

- Combinez vitres, étriers, baguettes, échappement, rétroviseurs et toit avec des couleurs indépendantes. Les pneus et disques rejoignent les jantes. Le capot et la calandre rejoignent le kit carrosserie.
- Les modifications concernent la vue active. Choisissez **Enregistrer et appliquer aux vues** après un rendu automatique ou **Appliquer aux autres vues** depuis une version enregistrée. Sur un angle intact, **Reprendre le style d’une vue** vous permet de choisir un rendu enregistré et présélectionne l’angle courant. Le formulaire distingue les pièces et réglages enregistrés des changements en attente. Sélectionnez les angles du même type (intérieur ou extérieur) et vérifiez les références et le nombre de rendus. Chaque nouvel angle peut coûter une génération. Le studio réutilise les résultats déjà liés et joint la photo validée si le modèle le permet. Chaque angle reprend le décor préparé de sa branche ou, à défaut, sa photo originale. Certains détails peuvent varier.
- Dans **Vues → Showroom**, basculez entre **Avant** et **Après** pour chaque angle ou exportez un diaporama sans son en MP4 ou WebM selon le navigateur. L’étude 3D expérimentale estime un volume brut sans texture à partir d’une vue de face et d’un profil strict. Jugez les finitions sur les photos.

Enregistrez les préparations avant d’exporter le projet. L’archive inclut les originaux de toutes les vues.

## Habitacle

Les nouvelles photos sont classées **Extérieur** par défaut. Pour une photo de l’habitacle, sélectionnez sa vignette, puis choisissez **Intérieur** dans le menu sous la photo. Seule cette vue change de type. Dans le studio, **Extérieur** et **Intérieur** changent de vue. Si aucune photo ne correspond, ajoutez une photo du type demandé ou corrigez le classement dans **Vues → Organiser**. Les photos ajoutées depuis cet écran prennent le type demandé. Les deux types de vues peuvent cohabiter dans le même projet. Les styles, l’inspiration et les rendus groupés tiennent compte de ce choix.

Essayez une sellerie, des surpiqûres, un autre volant, des inserts ou un éclairage d’ambiance. Les réglages couvrent également la planche de bord, les portières, le pavillon, les tapis, les pédales et la console. Le modèle reçoit la consigne de préserver la vue par les vitres. Lors de la création du décor, l’IA reçoit la consigne de l’intégrer à travers les vitres et les portes ouvertes. Pour limiter précisément la retouche, utilisez **Zone à modifier**.

## Styles et inspiration

Dans **Studio de styles**, un clic applique une des neuf préparations au brouillon. Tous les réglages restent modifiables. Sauvegardez le brouillon actuel dans le garage avant de le remplacer.

- **Inspiration** reprend des éléments d’une deuxième voiture. Choisissez la peinture, la livrée, les jantes, le kit, la hauteur ou le style global. Les réglages correspondants sont remplacés. Vérifiez les deux photos avant le rendu. Vous pouvez ajouter deux photos de pièces en complément.
- **Explorer** permet de comparer trois ou quatre styles ou de varier les réglages actuels. Chaque image correspond à une génération distincte, potentiellement payante. Deux requêtes au maximum partent en parallèle, une avec Codex. Arrêter interrompt les envois restants. Les frais déjà engagés peuvent rester dus. Les résultats obtenus restent dans les versions. Les temps moyens sont calculés localement pour chaque modèle et qualité sur les dix derniers succès.
- **Fiche du véhicule** ouvre la fiche de la vue extérieure sélectionnée sans lancer l’analyse. Après confirmation, vous revenez aux photos avant de créer le projet. Après l’envoi facultatif, vérifiez l’identité de la voiture, sa couleur et ses modifications. Le studio suggère des styles avec des règles locales. Les plaques et les logos repérés apparaissent dans des cadres verts. Touchez un cadre pour le retirer avant de confirmer. Ces zones sont conservées en protection automatique sur la photo analysée. Le repérage reste approximatif.
- **Garage → Versions · Préparations** permet d’enregistrer et de dupliquer des configurations, de comparer jusqu’à quatre versions, de choisir des favoris et de télécharger une fiche PNG. **Repartir de l’original** reprend les réglages enregistrés au fil des versions. Les anciens rendus sans réglages, les décors et les tracés manuels ne peuvent pas être reconstitués. Vérifiez le contenu de l’original avant tout partage.
- **Studio de styles → Communauté** permet d’importer des styles JSON ou de partager ses réglages et sa miniature. Les [contributions GitHub](../apps/web/src/community/README.md) sont examinées avant intégration.

## Importer et changer le décor

Sur mobile, choisissez la caméra arrière ou la galerie. Sur ordinateur, glissez la photo dans le studio, collez-la avec Ctrl/⌘ + V ou ouvrez le sélecteur. Vérifiez l’orientation et le nom du projet.

**Garage privé** est présélectionné. Vérifiez le type de chaque photo. **Créer et générer** lance une requête potentiellement payante par photo, habitacle compris. Le fournisseur reçoit les photos entières, une par une. Le garage demande un sol mat et des ombres sous la voiture. L’IA adapte les reflets et l’éclairage sur une seule image. Chaque rendu terminé est sélectionné automatiquement. L’original reste dans **Versions**. Le cadrage et certains détails peuvent changer. Pour créer le projet sans envoi à l’IA, sélectionnez **Décor d’origine · Sans IA**, puis **Créer le projet**. Pour les angles ajoutés ensuite, utilisez le bouton du décor dans **Vues**.

Lors d’un changement de zone, **Enregistrer la version et continuer** conserve le rendu dans la frise. Vous continuez sur la même photo de départ avec vos réglages. Le changement de mode seul ne lance aucun rendu.

Pour conserver les pixels de la voiture lors d’une retouche individuelle, ouvrez **Versions → Changer le décor**. Le studio repère la voiture dans le navigateur. **Le vert conserve les pixels de la voiture.** Une transition progressive sur le contour limite les traces de l’ancien décor. Le détourage est automatique. **Ajuster** permet de le corriger. Si la détection échoue, réessayez gratuitement sur votre appareil. Le changement de décor exige un contour valide. Après confirmation, le studio envoie la photo entière au modèle, replace la partie protégée sur le résultat et garde l’original dans les versions. Un contour imprécis peut laisser un raccord visible.

Pour changer le décor plus tard, sélectionnez une version et ouvrez **⋯ → Changer le décor**. Le même menu permet de télécharger le PNG et de supprimer une version après confirmation. Sur ordinateur, le clic droit ouvre aussi le menu. L’original est protégé.

## Préparer les modifications

Importez une photo ou utilisez la Porsche de démonstration. Les trois versions de la démo sont déjà disponibles. Choisissez une peinture, des jantes et une hauteur de caisse. Chaque choix apparaît immédiatement dans **Modifications**. Cliquez sur une ligne pour l’ajuster ou sur la croix pour la retirer. Utilisez **Ajouter des précisions** pour affiner les choix, par exemple « Garder le toit noir ».

Dans **Pièces**, ajoutez jusqu’à trois photos de référence et sélectionnez les emplacements. Le garage garde vos réglages et références dans ce navigateur. Les fichiers de projet exportés contiennent les versions enregistrées et leurs consignes, avec les références enregistrées dans les configurations, sans les sélections en attente.

## Pièces et budget

Ouvrez **Achats** dans la barre supérieure ou choisissez **Catalogue** dans les outils Jantes, Covering, Kit carrosserie ou Pièces. Le catalogue indépendant contient 65 références, dont 21 jantes OZ Racing et Enkei, 42 films 3M et ORACAL et deux lames Maxton Design. Les teintes à l’écran sont indicatives.

- **Catalogue → Boutiques en ligne** interroge cinq boutiques via l’API publique de WooCommerce. Recherchez une pièce par son nom ou utilisez le raccourci marque et modèle. Ce dernier ne garantit pas la compatibilité. La boutique reçoit la recherche, sans la photo de la voiture. La fiche récupère la photo, la référence et le prix disponibles. Vérifiez la variante, le tarif et la compatibilité auprès du vendeur.
- **Importer** récupère les informations disponibles sur les fiches compatibles OZ Racing, Enkei et Maxton Design via le relais. Vous pouvez aussi coller ou déposer une photo. Les variantes et les tarifs doivent être vérifiés. Pour les autres sites, conservez le lien HTTPS, ajoutez une photo et complétez la fiche. Vous pouvez aussi charger un [catalogue JSON](catalog.md).
- **Véhicule** permet une saisie manuelle ou une reconnaissance facultative. L’analyse transmet la photo entière au modèle affiché après confirmation et peut coûter des crédits. Corrigez la génération, la phase, l’année et la finition avant de valider. Seules les deux lames pour Golf 8 ont des règles de correspondance. Vérifiez le montage avec un professionnel.
- **Essayer sur ma voiture** ajoute le produit au brouillon sans lancer de génération. Le contrôle générique correspondant peut remplacer cette sélection.
- **Liste d’achat** permet de reprendre les pièces du brouillon ou du rendu courant. Renseignez les prix et les quantités, puis exportez le CSV. Chaque devise a son propre total, hors pose, livraison et prix manquants.

## Retrouver une version

Le bouton **Versions 2/3** indique que la deuxième image est active sur les trois disponibles pour cet angle. L’original compte comme première image. Touchez une vignette pour changer de base. Ouvrez **Versions** pour retrouver les choix enregistrés, changer le décor, télécharger la fiche ou supprimer une version. **Sur cette version** donne directement accès au récapitulatif après un rendu.

Le **+** de la chronologie permet de partir de la version active ou de l’original, et de reprendre les réglages enregistrés sur l’original lorsqu’ils existent. La sélection d’une version restaure ses choix dans le formulaire. Seuls les nouveaux changements apparaissent dans le brouillon. **Comparer les versions** présélectionne la photo de départ et identifie la version active.

## Essayer un réglage

Pour essayer un kit sur un covering, enregistrez le covering comme version avant de choisir la pièce. Les choix en attente sont régénérés ensemble.

**Protection auto** s’active dès le premier choix. Peinture, covering, jantes, carrosserie, hauteur, éclairage, détails et pièces importées peuvent se combiner. Le navigateur repère la silhouette puis estime les zones nécessaires aux changements demandés. Il réutilise le résultat pour la photo en cours. Aucun envoi de photo ni crédit IA pour cette étape.

Dans **Zone à modifier**, le cercle montre le diamètre du pinceau au zoom actuel. Utilisez **B** pour peindre, **E** pour gommer, **R** pour le rectangle et **Ctrl/⌘ + Z** pour annuler un tracé. Réglez la taille avec **[** et **]**, **Alt + molette** sur la photo ou le curseur. La taille indiquée correspond aux pixels de la photo de départ. Sur écran tactile, déplacez le curseur pour prévisualiser le diamètre. Les mêmes commandes de pinceau et de gomme fonctionnent sur la zone verte de protection du décor.

**Seule la zone bleue est modifiable.** Elle apparaît brièvement sur la photo, puis dans le récapitulatif. Vous pouvez confirmer directement. Pour corriger une estimation, ouvrez **Ajuster** ou le cadenas sur la photo. **Inverser** change de côté pour les pièces concernées, **Zone à modifier** permet de retoucher la sélection et **Image entière** désactive la protection. Hors du bleu, le studio reprend les pixels de la version de départ. Le modèle reçoit la photo complète.

La zone bleue est une estimation. Une peinture ou une modification de hauteur nécessite une zone plus large qu’une lame avant. Une sélection manuelle reste prioritaire. Si le repérage échoue, le rendu reste en attente. Relancez la détection ou choisissez explicitement **Image entière** pour désactiver la protection.

La vignette **Original** reste à gauche de la frise. Faites défiler les autres versions et utilisez **Comparer** pour afficher les deux images côte à côte ou avec le curseur.

**Auto** est actif par défaut. Avec un modèle connecté, une modification peut envoyer la photo complète et ses références après une pause de 1,2 seconde. Chaque rendu peut coûter des crédits. Le mode Auto concerne également les styles et l’inspiration. Désactivez-le avant de faire vos choix pour vérifier chaque envoi. Le studio mémorise ce réglage. Changer de version ou rouvrir le projet ne lance aucun envoi.

Le studio conserve le dernier résultat visible pendant la génération suivante. OpenAI peut fournir jusqu’à deux images intermédiaires dans la même requête. Le chronomètre affiche le temps écoulé. Le rendu terminé est conservé comme brouillon local. Il devient une version après 15 secondes d’inactivité dans le studio. **Enregistrer la version** le fait immédiatement, sans nouvel envoi. Le panneau d’export permet de vérifier le montage avant/après avant le téléchargement.

Le modèle choisi est le même en mode auto et pour un rendu unique. Chez OpenAI, Sunburst privilégie les détails et Flare la rapidité. Avec Gemini, le prix indicatif correspond à une sortie 1K hors entrées. Les prix peuvent changer. Si un ancien modèle a quitté la sélection, choisissez son remplaçant dans **Connexions IA**. Votre clé reste enregistrée.

## Générer un rendu groupé

Désactivez **Auto** puis ouvrez **Vérifier les choix**. Le studio construit automatiquement les instructions à partir de vos sélections. Vérifiez les images, les instructions et le fournisseur, puis confirmez avec **Envoyer et générer**. Le studio envoie une seule demande de rendu pour l’ensemble des modifications. L’analyse facultative avec Claude demande une confirmation distincte.

Vous pouvez aussi utiliser le **Transfert manuel vers ChatGPT**. Vérifiez séparément les dimensions et la compatibilité des pièces sur le véhicule réel.

Dans la barre du haut, choisissez le fournisseur et le modèle d’image pour les rendus, les variantes, les décors et les autres angles. Sur mobile, touchez **IA**. Les modèles accessibles dépendent de votre compte.

- **OpenRouter** charge son catalogue en direct et propose une liste de secours si le chargement échoue. La connexion par redirection conserve votre choix. Vous pouvez aussi utiliser une clé personnelle.
- **OpenAI et Gemini** utilisent une clé API personnelle. Le relais du site transmet la clé et les images sans les conserver.
- **Claude**, avec une clé Anthropic ou via OpenRouter, aide à préciser les instructions. Le rendu nécessite un fournisseur d’images.
- **ChatGPT** fonctionne par transfert manuel sur le site et via Codex dans la version Windows facultative.

Les clés et les modèles sont enregistrés automatiquement dans ce navigateur. Les clés chiffrées dans IndexedDB sont exclues des exports. Toute personne utilisant ce profil peut se servir des connexions. Sur un appareil partagé, utilisez **Oublier** puis fermez les autres onglets du studio. Les fournisseurs peuvent facturer les requêtes. La sélection ne cache pas la photo envoyée. Pour masquer une plaque avant envoi, utilisez **Zone à modifier → Masquer…**. Vérifiez l’aperçu noir avant de créer la copie. **Reprendre avant masquage** revient à la sélection sur la photo précédente.

## Connecter ChatGPT

Sur le site, ouvrez **Transfert manuel vers ChatGPT** dans le récapitulatif. Copiez la consigne et téléchargez la source. Joignez la photo et vos références dans ChatGPT puis réimportez le résultat.

Sur le web, après vos modifications, ouvrez **ChatGPT → Préparer le transfert**. Copiez la consigne et joignez les images dans ChatGPT. Réimportez ensuite le résultat. Cette méthode ne demande aucune clé API. La facturation de l’API OpenAI est distincte.

Sous Windows, téléchargez le [ZIP x64 non signé](https://github.com/elreco/opencarmods/releases/latest), comparez son empreinte SHA-256 avec `SHA256SUMS.txt` via `Get-FileHash` dans PowerShell, décompressez tout le dossier et lancez `OpenCarMods.exe`.

Le studio facultatif détecte la session ChatGPT de Codex sur le PC. Installez Codex et connectez-vous. Pour compiler le studio avec Node.js 22.16 ou supérieur, lancez `npm ci` puis `npm run desktop:build`. Ouvrez ensuite **OpenCarMods.cmd**. Aucun jumelage à faire. La génération dépend des droits du compte. Codex peut conserver les images. Les autres fournisseurs utilisent le relais public OpenCarMods, sauf OpenRouter qui reçoit les requêtes directement.

Chaque version conserve son garage et ses clés séparément. Utilisez un fichier .opencarmods pour transférer un projet. Les clés restent sur l’appareil.

## Sauvegarde et partage

La signature OpenCarMods est activée par défaut pour les images, les comparatifs, le partage et les vidéos du Showroom. Désactivez-la dans les options d’export pour une copie sans logo. Les fiches de préparation affichent le logo et l’adresse du studio. Les fichiers de projet et les photos de travail restent intacts.

Le garage est enregistré dans ce navigateur. Exportez régulièrement un fichier **.opencarmods** puis réimportez-le avec **Nouveau projet → Ouvrir un projet sauvegardé**. Il contient les anciennes versions, la photo d’origine, les configurations enregistrées et leurs références visuelles, les consignes, le profil du véhicule, les produits et les liens de la liste d’achat. Pour partager uniquement le résultat, choisissez une image PNG, JPEG ou WebP.

## Auto-hébergement

Depuis un clone du dépôt, exécutez `npm ci`, `npm run build` puis `npm start`. Ouvrez [localhost:8080](http://localhost:8080). Utilisez HTTPS pour un accès distant. Pour contribuer, consultez le [guide](../CONTRIBUTING.md).
