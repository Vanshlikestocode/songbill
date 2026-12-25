#!/bin/zsh
# pack the model files so the whole site stays under 100 MB; the worker unpacks them in the browser
cd "$(dirname $0)/.."; mkdir -p public/ear; W="${WORK:?set WORK to the folder that holds model/}/model"
gzip -9nc "$W/BirdNET+_V3.0_Global_12K_THREE_Q4.onnx" > public/ear/birds.bin
gzip -9nc "$W/BirdNET+_Geomodel_V4.1_Global_17K_INT8.onnx" > public/ear/place.bin
gzip -9nc node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm > public/ear/engine.bin; ls -l public/ear
