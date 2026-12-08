# Desktop Moebius
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-yes-brightgreen.svg)](https://github.com/MoebiuS451/claude-desktop-moebius)
[![Claude Code mod](https://img.shields.io/badge/Claude%20Code-mod-d97757.svg)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-0.1.8-blue.svg)](.claude-plugin/plugin.json)
[![Claude desktop](https://img.shields.io/badge/app-Claude%20desktop-555.svg)](#installation)
[![Clair + sombre](https://img.shields.io/badge/th%C3%A8me-clair%20%2B%20sombre-8a6d3b.svg)](#clair-et-sombre)

*Un ruban à une seule face, étalé en signe infini derrière l'app Claude desktop, sa demi-torsion qui voyage le long de la boucle.* Un mod Claude Code.

[English](README.md) | Français

![Le mod derrière une conversation : à gauche en mode sombre (Nacre), à droite en mode clair (Porcelain) ; le ruban se croise au centre, MoebiuS sur le lobe gauche, un chat sur le lobe droit](docs/preview.png)

![Le ruban en mouvement : la demi-torsion fait le tour de l'infini pendant que la caméra se balance (12 s jouées en ×3)](docs/moebius.gif)

Meilleure qualité, même vue (5,6 Mo) : [docs/moebius-hq.gif](docs/moebius-hq.gif)

**L'essayer dans un navigateur** : [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-moebius/main/web-version/index.html) joue la scène en direct dans une page et suit le mode clair ou sombre du système ; le pointeur est une seconde lumière, un clic envoie une impulsion autour de la boucle.

## Ce qu'il fait

- **Un vrai ruban de Möbius.** Une face, un bord : un ruban pâle tracé sur la lemniscate de Bernoulli, avec une seule demi-torsion concentrée en un point, qui fait le tour de la boucle (un tour en 24 s environ). Au croisement, un brin passe sur l'autre et y porte son ombre.
- **Un ruban qui répond à la caméra.** La caméra se balance comme un pendule et le ruban change avec elle : le lobe côté caméra enfle (`lobe`), une houle de largeur le parcourt (`swell`), ou les lobes se replient (`fold`).
- **Des textures mouvantes.** Un film irisé glisse le long du ruban (`film`), ou des bandes de couleur douces, ou une gravure fine. Sous le mot et sous le chat ondulent des caustiques teintées.
- **Un mot et un chat.** *MoebiuS* sur le lobe gauche, en lettrage géométrique gras, et le chat d'[usage-cadence](https://github.com/MoebiuS451/claude-usage-cadence) sur le droit, qui rebondit, remue une oreille et frémit des moustaches. Tous deux sont retournés pour ne jamais se lire en miroir ni à l'envers, quelle que soit la face tournée vers vous. Le mot se change (`text`), ou affiche une valeur en direct : le contexte, le modèle, le projet, l'heure ou la date (`word`, voir [Réglages](#réglages)).
- **Un fond vivant.** Les ovales de Cassini, la famille de courbes de l'infini, s'écoulent derrière le ruban ; ou une brume colorée lente, une poussière qui dérive, un dégradé uni.
- **La jauge de contexte.** Les deux bords du ruban luisent sur toute sa longueur, et leur couleur suit le contexte du fil rapporté au seuil de relance (Opus ~250K, Sonnet ~200K jetons, Haiku 70 % de la fenêtre) : la couleur d'accent d'abord, chaude vers 70 %, rouge au seuil, où elle respire. Elle se lit partout où le ruban se voit. `/desktop-moebius` sans argument donne le contexte réel, en milliers de jetons.
- **Cache froid.** Après une heure sans requête (la durée de vie du cache de prompt), le ruban se désature et se givre, ses bords glacés, presque immobile ; le chat s'endort et trois Z montent. La requête suivante le ranime.
- **Le pointeur.** C'est une seconde lumière sur le ruban, son reflet vous suit. Un clic envoie une impulsion autour de l'infini.
- **Claude au travail.** Quand Claude réfléchit, écrit ou appelle des outils, la torsion accélère, le film coule plus vite et une impulsion pareille à celle du clic parcourt le ruban, tour après tour, relancée à chaque appel d'outil. Quand le travail est livré, une vague rapide en fait une fois le tour.
- **Le mode clair ou sombre de l'app, suivi** : porcelaine sur papier chaud en mode clair, encre sombre pour le mot et le chat.

## La conversation sur le ruban

Chaque fond nu, puis sous un fil de maquette avec le verre `transparent` (la mise en page de l'app diffère dans le détail) : sombre (Nacre) sur les deux premières rangées, clair (Porcelain) sur les deux dernières ; de gauche à droite ovales de Cassini, brume, poussière, uni.

![Les quatre fonds, cassini, mist, dust et plain, sur quatre rangées : nus en mode sombre, sous une conversation de maquette en mode sombre, nus en mode clair, sous une conversation de maquette en mode clair](docs/mockup-backgrounds.png)

Les six chartes, trois sombres et trois claires, chacune sur son propre rendu du ruban :

![Les chartes : Nacre, Copper et Prism en mode sombre, Porcelain, Linen et Opaline en mode clair](docs/mockup-palettes.png)

## Les variantes du ruban

Déformations, textures et caméra, sans l'app :

![Huit rendus du ruban : déformation none, lobe, swell et fold ; texture film, bands et engraving ; caméra drift](docs/rings.png)

Le mot sur le ruban, réglé par `text` (un mot long est composé plus petit pour rester sur son lobe) :

![Le ruban avec, sur le lobe gauche, MoebiuS, Claude Code et Noël à Paris, puis les valeurs en direct : contexte 142K, modèle Opus 5.5, heure 14:32](docs/texts.png)

## Installation

Prérequis : Claude Code 2.1.335 ou plus récent (la version sur laquelle il a été construit et vérifié), par l'app Claude desktop ou la CLI, et un GPU qui joue les shaders de thème. Le dépôt est public : aucun compte GitHub n'est nécessaire. Le plugin s'appelle `desktop-moebius` ; il figure, avec les autres thèmes Desktop, dans le marketplace `moebius451`, `MoebiuS451/claude-plugins`.

Déjà installé depuis le marketplace propre à ce dépôt (`desktop-moebius@desktop-moebius`) ? Il continue de marcher et de se mettre à jour ; pour passer à `moebius451`, le désinstaller, puis l'installer comme ci-dessous (les réglages suivent le nom du plugin).

### Dans l'app Claude desktop (onglet Code)

`/plugin` ne s'exécute pas dans la zone de saisie de l'app : installer par les menus.

1. Cliquer sur **+** à côté de la zone de saisie, puis **Plugins**.
2. Choisir **Add marketplace** et saisir `MoebiuS451/claude-plugins`.
3. Choisir **Add plugin**, puis **desktop-moebius**, et accepter la portée utilisateur.
4. Quitter complètement l'app (y compris son icône de la zone de notification) et la rouvrir : chaque fil garde la version du plugin avec laquelle il a démarré.

### Dans un terminal (PowerShell, ou un shell sous macOS ou Linux)

1. Ajouter le marketplace :

```
claude plugin marketplace add MoebiuS451/claude-plugins
```

2. Installer le plugin (portée utilisateur) :

```
claude plugin install desktop-moebius@moebius451
```

3. Vérifier :

```
claude plugin list
```

Attendu : `desktop-moebius@moebius451`, `Scope: user`, `Status: enabled`.

4. Quitter complètement l'app Claude et la rouvrir, ou ouvrir une nouvelle session de terminal.

Installé en portée utilisateur depuis un terminal, le mod se charge aussi dans les fils de l'app desktop.

**Dans une session Claude Code en terminal**, la même chose en une ligne : `/plugin install desktop-moebius --marketplace MoebiuS451/claude-plugins`. Avec les deux commandes `/plugin` (`/plugin marketplace add …`, puis `/plugin install …`), les envoyer **une par une** : attendre la fin de la première (répondre `y` à *Add marketplace?*) ; collées ensemble, la seconde ligne n'est pas exécutée.

Un seul mod de fond à la fois : désactiver tout autre thème de fond.

### Mise à jour

```
claude plugin marketplace update moebius451
```

```
claude plugin update desktop-moebius@moebius451
```

Puis redémarrer l'app. Le bouton **Update** de la page du plugin dans l'app desktop compare avec la copie locale du marketplace, pas avec GitHub : il reste grisé tant que la première commande ci-dessus n'a pas tourné.

### Désinstallation

```
claude plugin uninstall desktop-moebius@moebius451
```

## Réglages

Deux façons de les changer :

1. **La fenêtre de réglages.** App desktop : cliquer sur **+** à côté de la zone de saisie, **Plugins**, puis **desktop-moebius** et ses réglages ; enregistrer, puis ouvrir un nouveau fil. Session en terminal : `/plugin`, **Installed**, **desktop-moebius**, **Configure**. Depuis un shell : `claude plugin configure desktop-moebius@moebius451`. Claude Code les conserve et les applique à chaque nouveau fil.
2. **La commande, en direct.** Dans n'importe quel fil, `/desktop-moebius` liste les réglages, leurs valeurs et le contexte du fil ; `/desktop-moebius <réglage> <valeur>` en change un aussitôt, par exemple `/desktop-moebius night copper`, `/desktop-moebius background mist`, `/desktop-moebius text Claude Code`. Le mod garde le changement d'un fil à l'autre ; le dernier changement l'emporte : enregistrer une autre valeur de ce réglage dans la fenêtre de réglages reprend la main, et `/desktop-moebius reset` efface tous les changements faits par la commande. Aperçus valables pour le fil seulement : `/desktop-moebius cold on` (le cache froid), `/desktop-moebius fill 1.2` (la jauge au-delà du seuil), `/desktop-moebius think done` (la vague de livraison), `/desktop-moebius think demo` (un tour de 32 s : réflexion, appels d'outils à 6, 10 et 16 s, écriture) ; `auto` revient au direct.

| Réglage (nom dans la commande) | Valeurs (défaut en gras) | Effet |
| :-- | :-- | :-- |
| Clair ou sombre (`mode`) | **auto**, dark, light | auto suit l'app. dark ou light en impose un, avec un verre teinté à sa charte. |
| Charte sombre (`night`) | **nacre**, copper, prism | nacre : bleu-noir, texte nacré, le cyan du ruban pour les actions. copper : graphite, actions cuivre. prism : indigo profond, un lilas tiré du film. |
| Charte claire (`day`) | **porcelain**, linen, opaline | porcelain : blanc chaud, encre bleu pétrole. linen : toile gris-beige, terre cuite. opaline : verre laiteux froid, encre violette. |
| Verre (`veil`) | transparent, **clear**, normal, frosted | Combien le verre masque la scène derrière la conversation : 0,30, 0,45, 0,62, 0,78. |
| Déformation (`deform`) | none, **lobe**, swell, fold | Comment le ruban change avec le point de vue (voir les rendus ci-dessus). |
| Caméra (`camera`) | **pendulum**, drift | pendulum : un balancement lent qui garde l'infini en vue. drift : une vue errante qui s'approche et s'éloigne. |
| Fond (`background`) | **cassini**, mist, dust, plain | Ovales de Cassini qui s'écoulent, brume colorée, poussière sur trois plans, dégradé. |
| Texture (`texture`) | **film**, bands, engraving | Film irisé, bandes de couleur douces, gravure fine le long du ruban. |
| Taille (`size`) | **large**, medium | large : les lobes débordent la colonne de la conversation, au-delà du verre du texte. medium : un infini plus petit, surtout derrière la colonne. |
| Vitesse (`speed`) | slow, **normal**, fast, still | La vitesse de la torsion et du balancement ; still les fige. |
| Qualité (`quality`) | **high**, low | low : sans ombres, pour un GPU plus lent. |
| Présence (`presence`) | **100**, 70, 50, 30 | Part du ruban visible sur son fond, en pour cent. |
| Jauge de contexte (`gauge`) | **on**, off | La couleur qui luit sur les bords du ruban. |
| Lumière du pointeur (`pointer`) | **on**, off | Le pointeur en seconde lumière, l'impulsion au clic. |
| Claude au travail (`thinking`) | **on**, off | Torsion et film plus rapides pendant que Claude travaille, l'impulsion en boucle, la vague à la livraison. |
| Lettrage (`lettering`) | **on**, off | Le mot et le chat sur le ruban. |
| Texte (`text`) | **MoebiuS** | Le mot du lobe gauche : 1 à 16 caractères parmi les lettres, les chiffres, l'espace, `- _ . , ! ? ' : ( ) / +` et les accents `é è ê ë à â ç î ï ô ù û ü É È Ê À Ç` ; casse conservée, guillemets autour retirés. Au-delà de neuf lettres environ, il est composé plus petit. `/desktop-moebius text default` revient à MoebiuS. |
| Taille du texte (`textsize`) | **small**, medium, full | Le mot du lobe gauche : small vaut 55 % de full, medium 75 %. |
| Mot affiché (`word`) | **text**, context, model, project, time, date | Ce que montre le lobe gauche : le réglage `text`, ou une valeur en direct : le contexte du fil en milliers de jetons (`142K`), le modèle (`Opus 5.5`), le nom du dossier du projet, l'heure (`14:32`), la date (`07/12/2026`). Les caractères absents de la police sont omis, 16 au plus. |

Dans la fenêtre de réglages, les quatre interrupteurs sont des cases à cocher ; dans la commande, ils prennent `on` ou `off`.

### Clair et sombre

Avec `mode` sur **auto** (le défaut), le mod suit le mode clair ou sombre choisi dans l'app et n'en impose aucun : le mode sombre montre un ruban nacré sur bleu-noir, le mode clair un ruban de porcelaine sur papier chaud, le mot et le chat à l'encre sombre. Changer le mode de l'app change la scène aussitôt, sans redémarrage. Chaque paire de chartes a sa moitié sombre et sa moitié claire ; en auto, le verre est celui de l'app. `dark` ou `light` impose un mode quel que soit celui de l'app, avec un verre teinté à la charte.

## Fonctionnement

`hooks/moebius-shader.ts` est écrit dans le langage de shader de l'app et vérifié par `claude plugin validate`. À chaque image, un petit buffer pose les 257 sections du ruban (les deux bords et la normale), avec la demi-torsion et la déformation du moment ; le ruban est ensuite rastérisé en 256 segments de triangles, le brin du dessous d'abord, celui qui passe dessus en dernier, avec des ombres douces au sol et sur le brin inférieur. Le lettrage est une police de traits (93 caractères, les accents tracés par le shader au-dessus de leur lettre de base) convertie en champ de distance dans un buffer, recalculé seulement quand le texte change ; le chat est redessiné à chaque image pour pouvoir bouger. Le validateur le classe *runs on any GPU* ; son pire cas est d'environ 9 ms par image sur un GPU rapide, et le prototype a mesuré 1,4 ms par image en 1440p sur un GPU réel. Les GPU faibles montrent à la place une image vectorielle fixe (`hooks/scene.ts`), de même que Réduire les animations. Le shader connaît le mode clair ou sombre de l'app en lisant un coin de cette image, dont le fond suit le mode.

L'app ne transmet à un shader de thème que huit nombres, tous déjà utilisés ; un texte personnalisé passe donc par l'image fixe, sous forme d'une rangée de petites cases colorées sous la zone de saisie que le shader relit (d'abord cinq cases grises, pour que le shader lise les niveaux tels que l'app lui transmet l'image, puis un code par caractère, cinq niveaux de rouge, de vert et de bleu). Ces cases ne se voient que là où l'image fixe s'affiche, sous le verre. Le texte par défaut n'en envoie aucune. Les apps mobiles Claude n'installent pas de plugins.

`hooks/register.tsx` construit le thème avec `makeColors`, mesure le contexte face au seuil de relance, répond à `/desktop-moebius`, et garde l'heure de la dernière requête par session, ainsi que les réglages de la commande, dans le stockage propre au mod (`$.store`). Il lit la date de modification du transcript de session (jamais son contenu), et ne fait aucun appel réseau, ne lance aucun processus, n'écrit aucun fichier.

`tools/moebius-preview.html` est une copie WebGL2 du shader pour les rendus hors de l'app (`?text=`, `?bg=`, `?def=`, `?tex=`, `?light=1`…) : `moebius-shoot.ps1` capture une image dans Edge sans tête, `make-docs.ps1` et `mockups.ps1` rendent les images ci-dessus via `mockup.html` et `tile.py`, `make-gif.ps1` l'animation, `make-web.ps1` construit `web-version/index.html`. `gen-font.mjs` écrit les tables du lettrage dans le shader et dans l'aperçu ; `gen-tables.mjs` la longueur d'arc du ruban.

## Crédits et licence

- Auteur : **Olivier BERTHIER Msc** ([MoebiuS451](https://github.com/MoebiuS451)).
- Code : MIT, © Olivier BERTHIER Msc 2026. Voir [LICENSE](LICENSE).
- Géométrie : le ruban de Möbius (August Ferdinand Möbius et Johann Benedict Listing, 1858), la lemniscate de Bernoulli (Jacques Bernoulli, 1694) et les ovales de Cassini (Jean-Dominique Cassini, 1680). Aucune donnée, image, police ni code tiers n'est embarqué.
- `hooks/make-colors.js` : outil de couleurs de la skill plugin-authoring de Claude Code.

## Liens

- Dépôt : [MoebiuS451/claude-desktop-moebius](https://github.com/MoebiuS451/claude-desktop-moebius)
- Version web en direct : [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-moebius/main/web-version/index.html)
- Autres thèmes Claude desktop du même auteur : [claude-desktop-event-horizon](https://github.com/MoebiuS451/claude-desktop-event-horizon), [claude-desktop-fourfiveone](https://github.com/MoebiuS451/claude-desktop-fourfiveone), [claude-desktop-blue-marble](https://github.com/MoebiuS451/claude-desktop-blue-marble), [claude-desktop-matrix-rain](https://github.com/MoebiuS451/claude-desktop-matrix-rain)
- Claude Code : [plugins](https://code.claude.com/docs/en/plugins), [marketplaces de plugins](https://code.claude.com/docs/en/plugin-marketplaces), [découvrir des plugins](https://code.claude.com/docs/en/discover-plugins)
