# Rival check, 24 Dec 2026

Question: does anything already give the whole promise (open a page, nothing to install, real birds outside appear and sing along)?
**No.** Found by search and by opening the pages or READMEs; an unlisted product could still exist.

| Product | What it does | What is missing |
|---|---|---|
| [Fugleramme](https://github.com/arnegiacomo/fugleramme) 1.1.0 (15 Dec 2026), 4,229 stars | Still collage of hand-cut plates, 1,038 species, any screen | Needs BirdNET-Go (or a public BirdWeather station) and a server; still pictures, no singing |
| [Art of Birding](https://artofbirding.com/) | AI paintings of birds heard, **$29 or $39 a month** | Account, subscription, microphone set-up; 1 to 4 pictures a day, not live |
| [Bird-Spot](https://bird-spot.com/identify/), [BirdNET Live](https://birdnet-team.github.io/real-time-pwa/about) | Live identification in the browser, free | Lists and spectrograms, no scene |
| Merlin | Free, excellent identification | Phone app, no ambient display |
| belkins-birdnet, birdsong (dopeytree), HABirdDashboard | Live collages | Need a BirdNET station; still pictures |
| [birddraw](https://github.com/Jmat50/birddraw) | Line-drawn birds whose beak follows a synthesised call | Invented birds, no microphone |

Our fair test against them: from a cold link to a real bird singing along on screen, with no install. If Fugleramme adds
in-browser listening, what is left is the live performance (flight, perch, beak in time) and the replay. That is a real
risk: its author ships fast and has the audience.

## Model: better than the brief assumed
BirdNET+ V3.0 Global 12K, released 13 Nov 2026, has weights under **Apache 2.0**
([Zenodo 24162518](https://zenodo.org/records/24162518), MODEL_LICENSE.txt read at source). 9,788 birds plus 16 non-animal
sounds. The pruned FP16 ONNX is 71.9 MB, against 105 MB for Perch v2 int8. The older v2.4 is still non-commercial: not used.
Place and season: BirdNET Geomodel 4.1, code MIT, weights Apache 2.0, int8 ONNX 9.9 MB
([release](https://github.com/birdnet-team/geomodel/releases)). Trained on GBIF records; eBird data only used by its authors to evaluate.
Conditions: don't use the BirdNET name as our brand; publish no exact location of sensitive species; no covert surveillance.
