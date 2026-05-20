import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { writePsdBuffer } from 'ag-psd';

const outputPath = resolve('fixtures/sample.psd');

const psd = {
  width: 900,
  height: 520,
  children: [
    {
      name: 'Header Group',
      children: [
        createTextLayer({
          name: 'Logo Text',
          text: 'PSD JSON',
          left: 48,
          top: 28,
          right: 190,
          bottom: 60,
          fontSize: 26,
          color: { r: 19, g: 42, b: 51 },
        }),
        createPixelLayer({
          name: 'Hidden Old Menu',
          left: 720,
          top: 30,
          width: 120,
          height: 26,
          color: { r: 210, g: 80, b: 80, a: 255 },
          hidden: true,
        }),
      ],
    },
    {
      name: 'Hero Banner',
      children: [
        createPixelLayer({
          name: 'bg_hero_image',
          left: 0,
          top: 96,
          width: 900,
          height: 300,
          color: { r: 36, g: 96, b: 116, a: 255 },
        }),
        createTextLayer({
          name: 'main_title',
          text: 'Build pages from PSD structure',
          left: 70,
          top: 150,
          right: 710,
          bottom: 205,
          fontSize: 42,
          color: { r: 255, g: 255, b: 255 },
        }),
        createTextLayer({
          name: 'hero_subtitle',
          text: 'Upload, inspect layers, and export layout JSON for AI publishing.',
          left: 72,
          top: 220,
          right: 680,
          bottom: 252,
          fontSize: 20,
          color: { r: 229, g: 245, b: 242 },
        }),
        {
          name: 'CTA Button Group',
          children: [
            createShapeLayer({
              name: 'btn_primary_shape',
              left: 72,
              top: 292,
              right: 256,
              bottom: 350,
              color: { r: 255, g: 196, b: 80 },
            }),
            createTextLayer({
              name: 'btn_primary_text',
              text: 'Start Export',
              left: 110,
              top: 310,
              right: 230,
              bottom: 332,
              fontSize: 18,
              color: { r: 25, g: 36, b: 42 },
            }),
          ],
        },
      ],
    },
  ],
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, writePsdBuffer(psd, { invalidateTextLayers: true }));
console.log(`Created ${outputPath}`);

function createTextLayer({ name, text, left, top, right, bottom, fontSize, color }) {
  return {
    name,
    left,
    top,
    right,
    bottom,
    text: {
      text,
      transform: [1, 0, 0, 1, left, top + fontSize],
      style: {
        font: { name: 'ArialMT' },
        fontSize,
        fillColor: color,
      },
      paragraphStyle: {
        justification: 'left',
      },
    },
  };
}

function createShapeLayer({ name, left, top, right, bottom, color }) {
  return {
    name,
    left,
    top,
    right,
    bottom,
    vectorFill: {
      type: 'color',
      color,
    },
    vectorMask: {
      paths: [],
    },
  };
}

function createPixelLayer({ name, left, top, width, height, color, hidden = false }) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = color.r;
    data[index + 1] = color.g;
    data[index + 2] = color.b;
    data[index + 3] = color.a;
  }

  return {
    name,
    left,
    top,
    right: left + width,
    bottom: top + height,
    hidden,
    imageData: {
      width,
      height,
      data,
    },
  };
}
