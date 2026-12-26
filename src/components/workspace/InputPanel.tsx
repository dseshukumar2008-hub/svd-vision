import { useRef, useState } from 'react';
import { Upload, Play } from 'lucide-react';

export interface ImageAsset {
  name: string;
  src: string;
  dimensions: string;
  fileSize: string;
  isSample?: boolean;
}

export const SAMPLE_SPECIMENS: ImageAsset[] = [
  {
    name: 'Suspension Bridge (Twilight)',
    src: '/images/image_1.png',
    dimensions: '1024 × 1024 px',
    fileSize: '1.36 MB (Sample)',
    isSample: true,
  },
];

interface InputPanelProps {
  selectedImage: ImageAsset;
  onSelectImage: (asset: ImageAsset) => void;
  onStartExperiment: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function InputPanel({
  selectedImage,
  onSelectImage,
  onStartExperiment,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Unsupported file type. Please select a PNG, JPG, or WebP image.');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      onSelectImage({
        name: file.name,
        src: objectUrl,
        dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`,
        fileSize: formatBytes(file.size),
        isSample: false,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setUploadError('Failed to decode the selected image. The file may be corrupted.');
    };
    img.src = objectUrl;
  };

  return (
    <section
      id="initial-input-panel"
      className="border-b border-outline-variant bg-surface-container-lowest py-8"
    >
      <div className="mx-auto w-full max-w-5xl px-6 sm:w-[85%] lg:w-[80%]">
        <div className="flex flex-col gap-5">
          <div className="text-center">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-tertiary">
              Input Specimen
            </span>
            <h1 className="mt-1 font-display text-2xl font-semibold text-on-surface sm:text-3xl">
              Select or Upload an Image
            </h1>
          </div>

          {/* Drag-and-Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            className={`flex min-h-[240px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition md:min-h-[320px] ${
              isDragging
                ? 'border-tertiary bg-tertiary-container/15'
                : 'border-outline-variant bg-surface-container-low hover:border-primary/50'
            }`}
          >
            {!selectedImage.isSample ? (
              <div className="flex w-full flex-col items-center gap-4">
                <img
                  src={selectedImage.src}
                  alt={selectedImage.name}
                  className="max-h-[240px] w-full rounded-xl object-contain"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full border border-primary/40 bg-primary-container/20 px-6 py-2 font-label text-xs font-semibold text-primary transition hover:bg-primary-container/30"
                >
                  Browse Files
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-11 w-11 text-primary" />
                <p className="mt-4 font-display text-base font-medium text-on-surface sm:text-lg">
                  Drag &amp; drop a PNG, JPG, or WebP image here
                </p>
                <p className="mt-1.5 font-body text-sm text-outline">
                  Processed 100% locally in your browser
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 rounded-full border border-primary/40 bg-primary-container/20 px-6 py-2.5 font-label text-sm font-semibold text-primary transition hover:bg-primary-container/30"
                >
                  Browse Files
                </button>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
          </div>

          {uploadError && (
            <p className="text-center font-body text-xs text-error">{uploadError}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs text-on-surface-variant">
              Selected: <span className="text-on-surface">{selectedImage.name}</span> ({selectedImage.dimensions})
            </p>
            <button
              type="button"
              onClick={onStartExperiment}
              className="inline-flex items-center gap-2 rounded-full bg-primary-container px-5 py-2.5 font-label text-xs font-semibold text-on-primary-container shadow-lg shadow-primary-container/25 transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Start Experiment</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
