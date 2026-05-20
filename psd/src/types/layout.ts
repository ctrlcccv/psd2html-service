export type LayerType = 'group' | 'text' | 'image' | 'shape' | 'unknown';

export type SemanticRole =
  | 'header'
  | 'hero'
  | 'title'
  | 'subtitle'
  | 'button'
  | 'icon'
  | 'card'
  | 'image'
  | 'background'
  | 'text'
  | 'section'
  | 'unknown';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextStyleInfo {
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  tracking?: number;
  leading?: number;
}

export interface LayoutLayer {
  id: string;
  path: string;
  pathSegments: string[];
  name: string;
  type: LayerType;
  visible: boolean;
  opacity: number;
  x: number;
  y: number;
  width: number;
  height: number;
  bounds: Bounds;
  textContent?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  textStyle?: TextStyleInfo;
  semanticRole: SemanticRole;
  notes?: string[];
  children: LayoutLayer[];
}

export interface TextLayerSummary {
  id: string;
  path: string;
  name: string;
  textContent: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  bounds: Bounds;
  semanticRole: SemanticRole;
}

export interface LayoutJson {
  version: '1.0.0';
  scope?: {
    mode: 'full' | 'selected';
    selectedLayerId?: string;
    selectedLayerPath?: string;
    selectedLayerName?: string;
  };
  source: {
    fileName: string;
    fileSize: number;
    parsedAt: string;
    parser: string;
  };
  document: {
    width: number;
    height: number;
    colorMode?: string;
    bitsPerChannel?: number;
  };
  layers: LayoutLayer[];
  textLayers: TextLayerSummary[];
  stats: {
    totalLayers: number;
    groupLayers: number;
    textLayers: number;
    imageLayers: number;
    shapeLayers: number;
    hiddenLayers: number;
  };
  todos: string[];
}
