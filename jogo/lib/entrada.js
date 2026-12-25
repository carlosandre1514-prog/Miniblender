// O que o jogo usa do three.js, num arquivo só: npx rolldown jogo/lib/entrada.js --format esm --minify -o jogo/lib/tres.js
export * from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
export { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
