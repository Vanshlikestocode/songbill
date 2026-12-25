# Downloads needed (asked once, 24 Dec 2026)

Everything goes in a work folder outside this one, one connection at a time. Nothing needs an account or money.
Large zips are read in part, so only the size shown is fetched. **Total: about 2.8 GB at most** (the factory's usual limit is 2 GB; 37 GB is free).

| # | What | Source | Size | Licence |
|---|---|---|---|---|
| 1 | Bird model, the one the product ships: `BirdNET+_V3.0_Global_12K_FP16_pruned.onnx` | zenodo.org/records/24162518 | 72 MB | Apache 2.0 |
| 2 | Full model, only to check the small one: `..._FP32.onnx` | same | 345 MB | Apache 2.0 |
| 3 | Bird names: `..._Labels.csv`, `MODEL_LICENSE.txt` | same | 8 MB | Apache 2.0 |
| 4 | Place and season filter: `BirdNET+_Geomodel_V4.1_Global_17K_INT8.onnx`, its `_Labels.txt`, `LICENSE-MODELS.md` | github.com/birdnet-team/geomodel, release v4.1 | 11 MB | Apache 2.0 |
| 5 | Birds, Pennsylvania: `mp3_Files.zip`, `annotation_Files.zip`, `README.txt` | zenodo.org/records/4656848 | 183 MB | CC0 |
| 6 | Birds, Europe and USA: parts of `BIAL`, `SCHG`, `KAR`, `SLOB`, `MABI` .zip, and `Pooled annotations.csv` | zenodo.org/records/14191524 (WABAD) | up to 515 MB, plus up to 450 MB for the fresh check (approved 25 Dec) | CC BY 4.0 |
| 7 | Speech, about 18 h: 64 kbps MP3s of `alice_in_wonderland_librivox`, `peter_pan_0707_librivox`, `grimm_maerchen_1_librivox`, `fabulas_esopo_01_librivox`, `don_quijote_vol1_0706_librivox` | archive.org (LibriVox) | up to 520 MB | Public domain |
| 8 | Music, about 5 h: some MP3s from `MusopenCollectionAsFlac` and one from `CalmPills` | archive.org | up to 400 MB | Public domain mark, CC0 |
| 9 | Household and traffic clips, no birds: files from the evaluation part of FSD50K, only those marked CC0 or CC BY, with its label and licence lists | huggingface.co/datasets/Fhrozen/FSD50k | up to 360 MB | CC0 or CC BY, per clip |
| 10 | Long household sounds: first part of the washing machine, exhaust fan and canteen recordings | zenodo.org/records/7493820 | 160 MB | CC BY 4.0 |
| 11 | Artwork: up to 45 scanned plates (von Wright, Naumann, Audubon, Fuertes and similar, all published before 1931), one or more per bird, only files marked public domain | commons.wikimedia.org, or biodiversitylibrary.org | up to 90 MB | Public domain |
| 12 | Two typefaces | npm `@fontsource` packages | under 3 MB | SIL Open Font Licence |
| 13 | npm: `three`, `onnxruntime-web`, `esbuild`, `playwright` (most already cached on this Mac) | npmjs.com | up to 70 MB | MIT, Apache 2.0 |
| 14 | Python: `onnxruntime`, `numpy`, `soundfile`, `soxr`, `opencv-python-headless` | pypi.org | up to 110 MB | MIT, BSD, Apache, LGPL (test tools only, not shipped) |

Only 1, 4, 12, parts of 13, a trimmed 3, our own cut-outs from 11 and one short dawn clip from 5 reach the visitor.
