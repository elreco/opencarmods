<h1 align="center"><img src="apps/web/public/mark.svg" width="42" alt=""> OpenCarMods</h1>

<p align="center">
  <strong>Customize your car inside and out, starting with a photo.</strong><br>
  Try styles with AI, compare versions and see your build from multiple angles.<br>
  Free, open source and self-hostable.
</p>

<p align="center">
  <a href="https://opencarmods.alexandrelecorre-pro.chatgpt.site"><strong>Open the studio</strong></a> ·
  <a href="https://github.com/elreco/opencarmods/releases/latest">Windows</a> ·
  <a href="#self-host">Self-host</a> ·
  <a href="docs/guide.md">Guide</a> ·
  <a href="docs/fr.md">Français</a>
</p>

## Video demo

https://github.com/user-attachments/assets/5d2aa00b-6886-4ffb-9ca5-ca58558f6ed0

## One BMW M4, three angles

[Share your own before/after in the community garage](https://github.com/elreco/opencarmods/discussions/6)

**Try the before/after slider without an API key** · [BMW M4](https://opencarmods.alexandrelecorre-pro.chatgpt.site/try/?from=github) · [Porsche 911 GT3](https://opencarmods.alexandrelecorre-pro.chatgpt.site/?demo=911)

**Before** · Aventurin Red Metallic and black wheels

<p>
  <img src="docs/demo/three-quarter-before.jpg" width="32%" alt="Original red M4 viewed from the front left">
  <img src="docs/demo/front-before.jpg" width="32%" alt="Original red M4 viewed head-on">
  <img src="docs/demo/rear-before.jpg" width="32%" alt="Original red M4 viewed from the rear right">
</p>

**After** · Satin Miami Teal and bronze wheels

<p>
  <img src="docs/demo/three-quarter-after.jpg" width="32%" alt="Teal M4 with bronze wheels viewed from the front left">
  <img src="docs/demo/front-after.jpg" width="32%" alt="Satin teal paint on the hood and front bumper">
  <img src="docs/demo/rear-after.jpg" width="32%" alt="Bronze wheels and satin teal body viewed from the rear right">
</p>

BMW photos by Damian B Oh · [Video and gallery credits · CC BY-SA 4.0](docs/assets.md#bmw-m4-competition)

## Try it on your car

1. **Add photos** of the exterior or cabin. Keep up to 12 views in one project.
2. **Pick a style** or try a wrap, wheels, body kit or upholstery from a reference photo.
3. **Compare versions**, apply your favorite look to other angles and export a before-and-after image.

[![Compare silver and orange paint on the studio’s demo Porsche using the split slider](docs/studio.jpg)](https://opencarmods.alexandrelecorre-pro.chatgpt.site)

No OpenCarMods account required. Projects stay on your device. AI renders send photos to [your chosen provider](docs/guide.md#bring-your-own-ai) and may cost credits.

<a id="for-wrap-shops"></a>

## For automotive shops

[View a sample client sheet](docs/demo/workshop.png) · [Try the three-angle BMW demo](https://opencarmods.alexandrelecorre-pro.chatgpt.site/try/?from=github)

Save a version, then choose **Export → Client presentation** to export a white-label PNG with your logo, shop name and contact details. Use a physical film sample for final color approval.

## Self-host

From a clone with Node.js 22.16 or later, run `npm ci`, `npm run build` and `npm start`. Open [localhost:8080](http://localhost:8080).

[Docker setup](docs/guide.md#self-host) · [Hosted build](docs/hosting.md) · [Contribute](CONTRIBUTING.md) · [Discussions](https://github.com/elreco/opencarmods/discussions) · [Changelog](CHANGELOG.md) · [Apache 2.0](LICENSE)
