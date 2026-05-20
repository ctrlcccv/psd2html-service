import type { LayoutLayer } from '../types/layout';

interface LayerDetailsProps {
  layer: LayoutLayer;
}

export function LayerDetails({ layer }: LayerDetailsProps) {
  return (
    <div className="layer-details">
      <Detail label="Path" value={layer.path} />
      <Detail label="Type" value={layer.type} />
      <Detail label="Semantic Role" value={layer.semanticRole} />
      <Detail label="Visible" value={layer.visible ? 'true' : 'false'} />
      <Detail label="Opacity" value={String(layer.opacity)} />
      <Detail label="Bounds" value={`x ${layer.x}, y ${layer.y}, w ${layer.width}, h ${layer.height}`} />
      {layer.textContent && <Detail label="Text" value={layer.textContent} />}
      {layer.fontFamily && <Detail label="Font Family" value={layer.fontFamily} />}
      {layer.fontSize && <Detail label="Font Size" value={`${layer.fontSize}px`} />}
      {layer.color && <Detail label="Color" value={layer.color} color={layer.color} />}
      {layer.notes && layer.notes.length > 0 && (
        <div className="detail-block">
          <span>Notes</span>
          <ul>
            {layer.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <strong title={value}>
        {color && <i className="color-swatch" style={{ backgroundColor: color }} />}
        {value}
      </strong>
    </div>
  );
}
