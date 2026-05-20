import type { TextLayerSummary } from '../types/layout';

interface TextLayerListProps {
  textLayers: TextLayerSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function TextLayerList({ textLayers, selectedId, onSelect }: TextLayerListProps) {
  if (textLayers.length === 0) {
    return <div className="empty-state">텍스트 레이어가 없습니다.</div>;
  }

  return (
    <div className="text-layer-list">
      {textLayers.map((layer) => (
        <button
          key={layer.id}
          className={`text-layer-item ${layer.id === selectedId ? 'is-selected' : ''}`}
          type="button"
          onClick={() => onSelect(layer.id)}
        >
          <strong>{layer.textContent}</strong>
          <span>{layer.path}</span>
          <small>
            {layer.fontFamily ?? 'font unknown'} · {layer.fontSize ? `${layer.fontSize}px` : 'size unknown'} · {layer.semanticRole}
          </small>
        </button>
      ))}
    </div>
  );
}
