# Songbill

**Try it: [songbill-theatre.vercel.app](https://songbill-theatre.vercel.app)**

A little paper theatre for your windowsill. When a bird sings outside, it comes on stage, and its beak moves with the sound your microphone hears.

![The paper theatre with five birds on a blossoming branch](public/share.jpg)

It runs in the browser on a computer, tablet or phone. There is no account and nothing to install. The bird model runs on your own device, and no sound is sent anywhere or kept.

## How often it is right

We played it 125 recordings it had never been scored on, and judged the result once, with the rule and the targets written down first.

| | Result | Our target |
|---|---|---|
| **Birds shown that were really there** | **94.5%** (274 of 290) | 95%, **missed** |
| Europe | 91.1% (102 of 112) | 90% |
| North America | 96.6% (172 of 178) | 90% |
| Clearly audible birds it found | 64.2% (138 of 215) | 60% |
| Birds shown in 24.6 hours of sound without birds | 0 | at most 1 in 24 hours |

These were recordings, not live microphones, so your window may do worse. Outside Europe and North America it is untested. The missed target has not been changed. An earlier look at another set gave 95.6%, but that set had been used to correct the rule, so it counts for less. The full log is in [PRD.md](PRD.md), and the exact files are in [fresh-files.txt](fresh-files.txt).

If a bird is wrong, press **Not this bird**. It leaves the stage, the day's programme, the playbill and the replay.

## What else to know

- The first time you listen, it fetches about 90 MB. After that it works offline.
- 30 birds have portraits. Others come on as a plain paper shape with their name.
- Checked in Chrome with recordings fed in as the microphone, and in Safari with the sample recordings. It has not been tried with a real microphone at a real window, on an old tablet, or on an iPhone.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5959
npm test           # the listening rule, the diary, sound conversion, hosting headers
npm run build      # the finished site, in dist/
```

Browser checks, on the finished site:

```bash
npx playwright install chromium
ROOT=dist PORT=5960 node dev.mjs &
mkdir -p review
node test/site.mjs plain review                  # keyboard, contrast, no 3D, reduced motion, six screen sizes
node test/site.mjs refuse review                 # microphone blocked, missing, busy; broken download; retry
node test/site.mjs listen review recording.wav   # the whole path, with a recording as the microphone
```

`test/hearing` holds the scripts behind the numbers. They need the recordings, which are not in this repository; [DOWNLOADS.md](DOWNLOADS.md) says where they come from.

## Host it

`dist/` is a static site of about 93 MB. The host must send these two headers on every file, or listening gets slower and may not keep up in Safari. `vercel.json` sets them, and the build puts a copy in `dist/`.

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

## Credits

- **Bird model:** BirdNET+ V3.0 (Mario Lasseck, Maximilian Eibl, Holger Klinck, Stefan Kahl) and BirdNET Geomodel V4.1, from the BirdNET team at the K. Lisa Yang Center for Conservation Bioacoustics, Cornell Lab of Ornithology, and Chemnitz University of Technology. Apache 2.0. The files were changed: extra outputs removed, and the bird model's weights stored in 4 bits. Songbill is not made or endorsed by them.
- **Recordings, Europe and USA:** [WABAD: A World Annotated Bird Acoustic Dataset](https://doi.org/10.5281/zenodo.14191524) by Cristian Pérez-Granados, Esther Sebastián-González and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Used in the tests. The Polish sample dawn is cut from it to 50 seconds, evened out in volume, faded and compressed.
- **Recordings, Pennsylvania:** [annotated recordings of Eastern North American birds](https://doi.org/10.5281/zenodo.4656848) by Lauren M. Chronister, Tessa A. Rhinehart, Aidan Place and Justin Kitzes, CC0. Used in the tests and for the American sample dawn.
- **Sound without birds:** LibriVox and Musopen (public domain), FSD50K clips (CC0 and CC BY) and [household recordings](https://doi.org/10.5281/zenodo.7493820) (CC BY 4.0). Used in the tests only; none of it is in this repository.
- **Portraits:** cut and jointed from plates by J. G. Keulemans, J. J. Audubon and others, all public domain or CC0. Each source is in [credits.json](public/birds/credits.json).
- **Type:** Elsie Swash Caps and Alegreya Sans, SIL Open Font Licence. **Code:** three.js and ONNX Runtime Web, MIT.
- **Inspiration:** [Fugleramme](https://github.com/arnegiacomo/fugleramme). None of its art, layout or text is used.

Songbill's own code is under the MIT licence. Licences of the other parts: [licences.txt](public/licences.txt).
