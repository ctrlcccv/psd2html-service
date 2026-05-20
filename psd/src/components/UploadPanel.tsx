import { useRef, useState } from 'react';
import { FileUp, UploadCloud } from 'lucide-react';

interface UploadPanelProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
}

export function UploadPanel({ file, onFileChange }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const selected = files?.[0] ?? null;
    if (!selected) return;
    onFileChange(selected);
  }

  return (
    <section
      className={`upload-panel ${isDragging ? 'is-dragging' : ''}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".psd,.psb,application/octet-stream"
        onChange={(event) => handleFiles(event.target.files)}
        hidden
      />
      <div className="upload-icon">
        <UploadCloud size={26} aria-hidden="true" />
      </div>
      <div>
        <h2>PSD/PSB 업로드</h2>
        <p>파일을 드래그하거나 선택해서 레이어 구조를 분석합니다.</p>
      </div>
      <button className="secondary-button" type="button" onClick={() => inputRef.current?.click()}>
        <FileUp size={18} aria-hidden="true" />
        파일 선택
      </button>
      {file && (
        <div className="selected-file">
          <span>{file.name}</span>
          <strong>{formatBytes(file.size)}</strong>
        </div>
      )}
    </section>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}
