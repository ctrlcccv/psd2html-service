import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { readPsd } from 'ag-psd';

const samplePath = 'fixtures/sample.psd';

if (!existsSync(samplePath)) {
  const result = spawnSync('npm', ['run', 'create-sample'], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const psd = readPsd(readFileSync(samplePath), {
  skipLayerImageData: true,
  skipCompositeImageData: true,
  skipThumbnail: true,
});

const layers = flatten(psd.children ?? []);
const textLayers = layers.filter((layer) => layer.text?.text);
const hiddenLayers = layers.filter((layer) => layer.hidden);

assert(psd.width === 900, `Expected width 900, received ${psd.width}`);
assert(psd.height === 520, `Expected height 520, received ${psd.height}`);
assert(layers.length >= 9, `Expected at least 9 layers, received ${layers.length}`);
assert(textLayers.some((layer) => layer.text?.text === 'Build pages from PSD structure'), 'Missing hero title text layer');
assert(textLayers.some((layer) => layer.text?.text === 'Start Export'), 'Missing button text layer');
assert(hiddenLayers.length === 1, `Expected 1 hidden layer, received ${hiddenLayers.length}`);
assert(layers.every((layer) => hasBounds(layer)), 'Every layer should expose bounds');

console.log(
  JSON.stringify(
    {
      file: samplePath,
      document: { width: psd.width, height: psd.height },
      totalLayers: layers.length,
      textLayers: textLayers.map((layer) => layer.text?.text),
      hiddenLayers: hiddenLayers.map((layer) => layer.name),
    },
    null,
    2,
  ),
);

function flatten(layers) {
  return layers.flatMap((layer) => [layer, ...flatten(layer.children ?? [])]);
}

function hasBounds(layer) {
  return [layer.left, layer.top, layer.right, layer.bottom].every((value) => Number.isFinite(value));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}
