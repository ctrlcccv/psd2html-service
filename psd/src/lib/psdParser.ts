import { readPsd } from 'ag-psd';
import type { Color, Layer, Psd, TextStyle } from 'ag-psd';
import { inferSemanticRole } from './semanticRole';
import type { Bounds, LayoutJson, LayoutLayer, LayerType, TextLayerSummary, TextStyleInfo } from '../types/layout';

interface ParseSource {
  fileName: string;
  fileSize: number;
}

export function parsePsdLayout(buffer: ArrayBuffer, source: ParseSource): LayoutJson {
  const psd = readPsd(buffer, {
    skipLayerImageData: true,
    skipCompositeImageData: true,
    skipThumbnail: true,
  });

  return createLayoutJson(psd, source);
}

export function createLayoutJson(psd: Psd, source: ParseSource): LayoutJson {
  let layerIndex = 0;
  const todos = new Set<string>();

  const layers = (psd.children ?? []).map((layer) =>
    convertLayer(layer, {
      ancestors: [],
      documentWidth: psd.width,
      documentHeight: psd.height,
      nextIndex: () => {
        layerIndex += 1;
        return layerIndex;
      },
      todos,
    }),
  );

  const flattened = flattenLayers(layers);
  const textLayers = flattened
    .filter((layer): layer is LayoutLayer & { textContent: string } => layer.type === 'text' && Boolean(layer.textContent))
    .map(toTextLayerSummary);

  return {
    version: '1.0.0',
    source: {
      fileName: source.fileName,
      fileSize: source.fileSize,
      parsedAt: new Date().toISOString(),
      parser: 'ag-psd',
    },
    document: {
      width: psd.width,
      height: psd.height,
      colorMode: formatColorMode(psd.colorMode),
      bitsPerChannel: psd.bitsPerChannel,
    },
    layers,
    textLayers,
    stats: {
      totalLayers: flattened.length,
      groupLayers: flattened.filter((layer) => layer.type === 'group').length,
      textLayers: flattened.filter((layer) => layer.type === 'text').length,
      imageLayers: flattened.filter((layer) => layer.type === 'image').length,
      shapeLayers: flattened.filter((layer) => layer.type === 'shape').length,
      hiddenLayers: flattened.filter((layer) => !layer.visible).length,
    },
    todos: [
      ...todos,
      'PSD layer effects, complex masks, clipping groups, blend modes, and advanced typography should be verified manually before publishing.',
      'Generated JSON is for AI-assisted web publishing reference only. It intentionally does not generate HTML/CSS.',
    ],
  };
}

interface ConvertContext {
  ancestors: string[];
  documentWidth: number;
  documentHeight: number;
  nextIndex: () => number;
  todos: Set<string>;
}

function convertLayer(layer: Layer, context: ConvertContext): LayoutLayer {
  const index = context.nextIndex();
  const name = layer.name?.trim() || `Layer ${index}`;
  const children = layer.children ?? [];
  const pathSegments = [...context.ancestors, name];
  const path = pathSegments.join(' / ');
  const bounds = extractBounds(layer);
  const type = inferLayerType(layer);
  const textStyle = extractTextStyle(layer.text?.style, layer.text?.styleRuns?.[0]?.style);
  const textContent = layer.text?.text?.trim();
  const notes = extractNotes(layer);
  notes.forEach((note) => context.todos.add(`${path}: ${note}`));

  const convertedChildren = children.map((child) =>
    convertLayer(child, {
      ...context,
      ancestors: pathSegments,
    }),
  );

  const semanticRole = inferSemanticRole({
    name,
    type,
    bounds,
    documentWidth: context.documentWidth,
    documentHeight: context.documentHeight,
    textContent,
    childCount: convertedChildren.length,
  });

  return {
    id: `layer-${index}`,
    path,
    pathSegments,
    name,
    type,
    visible: !layer.hidden,
    opacity: normalizeOpacity(layer.opacity),
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    bounds,
    textContent,
    fontSize: textStyle.fontSize,
    fontFamily: textStyle.fontFamily,
    color: textStyle.color,
    textStyle: hasTextStyle(textStyle) ? textStyle : undefined,
    semanticRole,
    notes: notes.length > 0 ? notes : undefined,
    children: convertedChildren,
  };
}

function inferLayerType(layer: Layer): LayerType {
  if (layer.children?.length) return 'group';
  if (layer.text?.text) return 'text';
  if (layer.vectorFill || layer.vectorStroke || layer.vectorMask) return 'shape';
  if (layer.canvas || layer.imageData || layer.placedLayer) return 'image';
  if (hasDrawableBounds(layer)) return 'image';
  return 'unknown';
}

function hasDrawableBounds(layer: Layer) {
  const width = safeNumber(layer.right, safeNumber(layer.left)) - safeNumber(layer.left);
  const height = safeNumber(layer.bottom, safeNumber(layer.top)) - safeNumber(layer.top);
  return width > 0 && height > 0;
}

function extractBounds(layer: Layer): Bounds {
  const left = safeNumber(layer.left);
  const top = safeNumber(layer.top);
  const right = safeNumber(layer.right, left);
  const bottom = safeNumber(layer.bottom, top);

  return {
    x: left,
    y: top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function extractTextStyle(...styles: Array<TextStyle | undefined>): TextStyleInfo {
  const style = styles.find(Boolean);
  if (!style) return {};

  return {
    fontSize: numberOrUndefined(style.fontSize),
    fontFamily: style.font?.name,
    color: colorToHex(style.fillColor),
    bold: style.fauxBold,
    italic: style.fauxItalic,
    tracking: numberOrUndefined(style.tracking),
    leading: numberOrUndefined(style.leading),
  };
}

function colorToHex(color?: Color): string | undefined {
  if (!color) return undefined;
  if ('r' in color && 'g' in color && 'b' in color) {
    return rgbToHex(color.r, color.g, color.b);
  }
  if ('fr' in color && 'fg' in color && 'fb' in color) {
    return rgbToHex(color.fr * 255, color.fg * 255, color.fb * 255);
  }
  if ('k' in color) {
    const value = 255 - color.k;
    return rgbToHex(value, value, value);
  }
  return undefined;
}

function rgbToHex(red: number, green: number, blue: number) {
  return `#${[red, green, blue]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
    .join('')}`;
}

function extractNotes(layer: Layer) {
  const notes: string[] = [];
  if (layer.mask || layer.realMask) notes.push('Mask data detected; export fidelity should be checked manually.');
  if (layer.effects) notes.push('Layer effects detected; effects are not converted to web CSS in this JSON.');
  if (layer.blendMode && layer.blendMode !== 'normal' && layer.blendMode !== 'pass through') {
    notes.push(`Blend mode "${layer.blendMode}" detected; visual result may need manual interpretation.`);
  }
  if (layer.clipping) notes.push('Clipping layer detected; relationship should be checked manually.');
  return notes;
}

function normalizeOpacity(opacity?: number) {
  if (opacity === undefined) return 1;
  return Number(opacity.toFixed(3));
}

function hasTextStyle(style: TextStyleInfo) {
  return Object.values(style).some((value) => value !== undefined);
}

function safeNumber(value: number | undefined, fallback = 0) {
  return Number.isFinite(value) ? Number(value) : fallback;
}

function numberOrUndefined(value: number | undefined) {
  return Number.isFinite(value) ? Number(value) : undefined;
}

function flattenLayers(layers: LayoutLayer[]): LayoutLayer[] {
  return layers.flatMap((layer) => [layer, ...flattenLayers(layer.children)]);
}

function toTextLayerSummary(layer: LayoutLayer & { textContent: string }): TextLayerSummary {
  return {
    id: layer.id,
    path: layer.path,
    name: layer.name,
    textContent: layer.textContent,
    fontSize: layer.fontSize,
    fontFamily: layer.fontFamily,
    color: layer.color,
    bounds: layer.bounds,
    semanticRole: layer.semanticRole,
  };
}

export function flattenLayoutLayers(layers: LayoutLayer[]): LayoutLayer[] {
  return flattenLayers(layers);
}

function formatColorMode(colorMode: number | undefined) {
  const colorModes: Record<number, string> = {
    0: 'Bitmap',
    1: 'Grayscale',
    2: 'Indexed',
    3: 'RGB',
    4: 'CMYK',
    7: 'Multichannel',
    8: 'Duotone',
    9: 'Lab',
  };

  if (colorMode === undefined) return undefined;
  return colorModes[colorMode] ?? String(colorMode);
}
