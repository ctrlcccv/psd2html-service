import { useMemo, useRef, useState } from 'react';
import { Download, FileJson, FlaskConical, Layers3, Play } from 'lucide-react';
import { LayerDetails } from './components/LayerDetails';
import { LayerTree } from './components/LayerTree';
import { TextLayerList } from './components/TextLayerList';
import { UploadPanel } from './components/UploadPanel';
import { mockLayout } from './data/mockLayout';
import { flattenLayoutLayers, parsePsdLayout } from './lib/psdParser';
import type { LayoutJson, LayoutLayer, TextLayerSummary } from './types/layout';

type JsonScopeMode = 'full' | 'selected';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [layout, setLayout] = useState<LayoutJson | null>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [jsonScopeMode, setJsonScopeMode] = useState<JsonScopeMode>('full');
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const jsonRef = useRef<HTMLPreElement>(null);

  const layers = useMemo(() => (layout ? flattenLayoutLayers(layout.layers) : []), [layout]);
  const selectedLayer = useMemo(
    () => layers.find((layer) => layer.id === selectedLayerId) ?? layers[0] ?? null,
    [layers, selectedLayerId],
  );
  const jsonPayload = useMemo(
    () => (layout ? createJsonPayload(layout, jsonScopeMode, selectedLayer) : null),
    [layout, jsonScopeMode, selectedLayer],
  );
  const jsonPreview = useMemo(() => (jsonPayload ? JSON.stringify(jsonPayload, null, 2) : ''), [jsonPayload]);

  async function analyzeFile() {
    if (!file) {
      setError('PSD 또는 PSB 파일을 먼저 선택해주세요.');
      return;
    }

    setIsParsing(true);
    setError(null);

    try {
      const buffer = await file.arrayBuffer();
      const parsed = parsePsdLayout(buffer, {
        fileName: file.name,
        fileSize: file.size,
      });
      setLayout(parsed);
      setSelectedLayerId(parsed.layers[0]?.id ?? null);
      setJsonScopeMode('full');
    } catch (caught) {
      setLayout(null);
      setSelectedLayerId(null);
      setJsonScopeMode('full');
      setError(getFriendlyError(caught));
    } finally {
      setIsParsing(false);
    }
  }

  function loadMockData() {
    setFile(null);
    setLayout(mockLayout);
    setSelectedLayerId(mockLayout.layers[0]?.id ?? null);
    setJsonScopeMode('full');
    setError(null);
  }

  function downloadJson() {
    if (!layout || !jsonPayload) return;
    const blob = new Blob([JSON.stringify(jsonPayload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = getDownloadFileName(layout, jsonScopeMode, selectedLayer);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function selectLayer(layer: LayoutLayer) {
    setSelectedLayerId(layer.id);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">PSD Layout JSON Extractor</p>
          <h1>AI 퍼블리싱용 PSD 구조 분석 도구</h1>
        </div>
        <div className="header-actions">
          <button className="secondary-button" type="button" onClick={loadMockData}>
            <FlaskConical size={18} aria-hidden="true" />
            샘플 데이터
          </button>
          <button className="primary-button" type="button" onClick={analyzeFile} disabled={isParsing || !file}>
            <Play size={18} aria-hidden="true" />
            {isParsing ? '분석 중' : '분석하기'}
          </button>
        </div>
      </header>

      <section className="top-workspace">
        <UploadPanel file={file} onFileChange={setFile} />

        <div className="document-panel">
          <div className="panel-title">
            <FileJson size={18} aria-hidden="true" />
            문서 정보
          </div>
          {layout ? (
            <div className="document-grid">
              <Metric label="Width" value={`${layout.document.width}px`} />
              <Metric label="Height" value={`${layout.document.height}px`} />
              <Metric label="Layers" value={String(layout.stats.totalLayers)} />
              <Metric label="Texts" value={String(layout.stats.textLayers)} />
              <Metric label="Hidden" value={String(layout.stats.hiddenLayers)} />
              <Metric label="Source" value={layout.source.fileName} />
            </div>
          ) : (
            <div className="empty-state">파일을 분석하거나 샘플 데이터를 불러오면 문서 정보가 표시됩니다.</div>
          )}
          {error && <div className="error-box">{error}</div>}
        </div>
      </section>

      <section className="workspace-grid">
        <section className="panel layer-tree-panel">
          <div className="panel-title">
            <Layers3 size={18} aria-hidden="true" />
            레이어 트리
          </div>
          {layout ? (
            <LayerTree layers={layout.layers} selectedId={selectedLayer?.id ?? null} onSelect={selectLayer} />
          ) : (
            <div className="empty-state">PSD 레이어 계층이 여기에 표시됩니다.</div>
          )}
        </section>

        <section className="panel text-list-panel">
          <div className="panel-title">텍스트 레이어</div>
          {layout ? (
            <TextLayerList
              textLayers={layout.textLayers}
              selectedId={selectedLayer?.id ?? null}
              onSelect={(id) => setSelectedLayerId(id)}
            />
          ) : (
            <div className="empty-state">텍스트 내용, 폰트, 좌표를 빠르게 확인할 수 있습니다.</div>
          )}
        </section>

        <section className="panel details-panel">
          <div className="panel-title">선택 레이어 상세</div>
          {selectedLayer ? <LayerDetails layer={selectedLayer} /> : <div className="empty-state">레이어를 선택해주세요.</div>}
        </section>

        <section className="panel json-panel">
          <div className="panel-title json-title">
            <span>{jsonScopeMode === 'selected' ? '선택 영역 layout.json 미리보기' : '전체 layout.json 미리보기'}</span>
            <div className="json-actions">
              <div className="segmented-control" aria-label="JSON 다운로드 범위">
                <button
                  className={jsonScopeMode === 'full' ? 'is-active' : ''}
                  type="button"
                  onClick={() => setJsonScopeMode('full')}
                >
                  전체
                </button>
                <button
                  className={jsonScopeMode === 'selected' ? 'is-active' : ''}
                  type="button"
                  onClick={() => setJsonScopeMode('selected')}
                  disabled={!selectedLayer}
                >
                  선택 부분
                </button>
              </div>
              <button className="icon-text-button" type="button" onClick={downloadJson} disabled={!layout}>
                <Download size={17} aria-hidden="true" />
                {jsonScopeMode === 'selected' ? '선택 다운로드' : '전체 다운로드'}
              </button>
            </div>
          </div>
          {layout && jsonScopeMode === 'selected' && selectedLayer && (
            <div className="json-scope-note" title={selectedLayer.path}>
              선택 범위: {selectedLayer.path}
            </div>
          )}
          {layout ? (
            <pre ref={jsonRef} className="json-preview">
              {jsonPreview}
            </pre>
          ) : (
            <div className="empty-state">AI에게 첨부할 JSON 결과가 여기에 생성됩니다.</div>
          )}
        </section>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong title={value}>{value}</strong>
    </div>
  );
}

function getFriendlyError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return [
    'PSD 파싱에 실패했습니다.',
    message,
    'PSB 대용량 문서, 손상된 파일, 일부 Photoshop 전용 기능은 브라우저 파서에서 제한될 수 있습니다.',
  ].join(' ');
}

function createJsonPayload(layout: LayoutJson, scopeMode: JsonScopeMode, selectedLayer: LayoutLayer | null): LayoutJson {
  if (scopeMode === 'full' || !selectedLayer) {
    return {
      ...layout,
      scope: {
        mode: 'full',
      },
    };
  }

  const scopedLayers = [selectedLayer];
  const flattened = flattenLayoutLayers(scopedLayers);

  return {
    ...layout,
    scope: {
      mode: 'selected',
      selectedLayerId: selectedLayer.id,
      selectedLayerPath: selectedLayer.path,
      selectedLayerName: selectedLayer.name,
    },
    layers: scopedLayers,
    textLayers: flattened
      .filter((layer): layer is LayoutLayer & { textContent: string } => layer.type === 'text' && Boolean(layer.textContent))
      .map(toTextLayerSummary),
    stats: {
      totalLayers: flattened.length,
      groupLayers: flattened.filter((layer) => layer.type === 'group').length,
      textLayers: flattened.filter((layer) => layer.type === 'text').length,
      imageLayers: flattened.filter((layer) => layer.type === 'image').length,
      shapeLayers: flattened.filter((layer) => layer.type === 'shape').length,
      hiddenLayers: flattened.filter((layer) => !layer.visible).length,
    },
  };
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

function getDownloadFileName(layout: LayoutJson, scopeMode: JsonScopeMode, selectedLayer: LayoutLayer | null) {
  const baseName = layout.source.fileName.replace(/\.(psd|psb)$/i, '') || 'layout';
  if (scopeMode === 'selected' && selectedLayer) {
    return `${baseName}.${slugify(selectedLayer.name || selectedLayer.id)}.layout.json`;
  }
  return `${baseName}.layout.json`;
}

function slugify(value: string) {
  const slug = value.trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'selected';
}

export default App;
