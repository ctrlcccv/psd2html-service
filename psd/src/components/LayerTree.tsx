import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, Folder, Image, Shapes, Type } from 'lucide-react';
import type { LayoutLayer, LayerType } from '../types/layout';

interface LayerTreeProps {
  layers: LayoutLayer[];
  selectedId: string | null;
  onSelect: (layer: LayoutLayer) => void;
}

interface LayerTreeNodeProps {
  layer: LayoutLayer;
  selectedId: string | null;
  onSelect: (layer: LayoutLayer) => void;
  collapsedIds: Set<string>;
  onToggle: (layerId: string) => void;
  depth: number;
}

export function LayerTree({ layers, selectedId, onSelect }: LayerTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const allGroupIds = useMemo(() => getGroupIds(layers), [layers]);

  function toggleLayer(layerId: string) {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(layerId)) {
        next.delete(layerId);
      } else {
        next.add(layerId);
      }
      return next;
    });
  }

  function collapseAll() {
    setCollapsedIds(new Set(allGroupIds));
  }

  function expandAll() {
    setCollapsedIds(new Set());
  }

  return (
    <>
      <div className="tree-toolbar" aria-label="레이어 트리 표시 옵션">
        <button type="button" onClick={expandAll} disabled={collapsedIds.size === 0}>
          모두 펼치기
        </button>
        <button type="button" onClick={collapseAll} disabled={allGroupIds.length === 0}>
          모두 접기
        </button>
      </div>
      <div className="layer-tree">
        {layers.map((layer) => (
          <LayerTreeNode
            key={layer.id}
            layer={layer}
            selectedId={selectedId}
            onSelect={onSelect}
            collapsedIds={collapsedIds}
            onToggle={toggleLayer}
            depth={0}
          />
        ))}
      </div>
    </>
  );
}

function LayerTreeNode({ layer, selectedId, onSelect, collapsedIds, onToggle, depth }: LayerTreeNodeProps) {
  const hasChildren = layer.children.length > 0;
  const isSelected = layer.id === selectedId;
  const isCollapsed = collapsedIds.has(layer.id);

  return (
    <div className="tree-node">
      <button
        className={`tree-row ${isSelected ? 'is-selected' : ''}`}
        style={{ paddingLeft: 10 + depth * 18 }}
        type="button"
        onClick={() => onSelect(layer)}
      >
        {hasChildren ? (
          <span
            className="tree-expander"
            role="button"
            tabIndex={0}
            aria-label={isCollapsed ? `${layer.name} 펼치기` : `${layer.name} 접기`}
            onClick={(event) => {
              event.stopPropagation();
              onToggle(layer.id);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.stopPropagation();
                onToggle(layer.id);
              }
            }}
          >
            {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
          </span>
        ) : (
          <span className="tree-expander tree-expander-placeholder" aria-hidden="true" />
        )}
        <LayerIcon type={layer.type} />
        <span className="tree-name" title={layer.path}>
          {layer.name}
        </span>
        <span className="role-chip">{layer.semanticRole}</span>
        <span className="visibility-icon" title={layer.visible ? 'visible' : 'hidden'}>
          {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
        </span>
      </button>
      {hasChildren && !isCollapsed && (
        <div>
          {layer.children.map((child) => (
            <LayerTreeNode
              key={child.id}
              layer={child}
              selectedId={selectedId}
              onSelect={onSelect}
              collapsedIds={collapsedIds}
              onToggle={onToggle}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function LayerIcon({ type }: { type: LayerType }) {
  const size = 15;
  if (type === 'group') return <Folder size={size} aria-hidden="true" />;
  if (type === 'text') return <Type size={size} aria-hidden="true" />;
  if (type === 'image') return <Image size={size} aria-hidden="true" />;
  return <Shapes size={size} aria-hidden="true" />;
}

function getGroupIds(layers: LayoutLayer[]): string[] {
  return layers.flatMap((layer) => {
    const childGroupIds = getGroupIds(layer.children);
    return layer.children.length > 0 ? [layer.id, ...childGroupIds] : childGroupIds;
  });
}
