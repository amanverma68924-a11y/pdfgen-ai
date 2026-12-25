import Icon from './Icon';

// Folded-corner document badge SVG matching clean mobile PDF utility style
function DocBadge({ label, color, foldColor, size = 'md' }) {
  const dim = size === 'lg' ? 'h-12 w-11' : 'h-11 w-10';
  return (
    <div className={`relative flex ${dim} items-center justify-center transition-transform duration-200 group-hover:scale-110`}>
      <svg viewBox="0 0 40 46" className="h-full w-full drop-shadow-xs" fill="none" aria-hidden="true">
        <path
          d="M5 3C5 1.343 6.343 0 8 0H26L38 12V43C38 44.657 36.657 46 35 46H8C6.343 46 5 44.657 5 43V3Z"
          fill={color}
        />
        <path d="M26 0L38 12H29C27.343 12 26 10.657 26 9V0Z" fill={foldColor} fillOpacity="0.88" />
      </svg>
      <span
        className="absolute inset-x-0 bottom-[10px] text-center font-extrabold tracking-tight text-white"
        style={{ fontSize: label.length > 3 ? '8.5px' : '10px', lineHeight: 1 }}
      >
        {label}
      </span>
    </div>
  );
}

const DOC_BADGE_MAP = {
  'image-to-pdf': { label: 'PDF', color: '#FF5A5F', foldColor: '#FFD1D3' },
  'pdf-to-images': { label: 'JPG', color: '#EF5350', foldColor: '#FFCDD2' },
  'word-to-pdf': { label: 'DOC', color: '#4285F4', foldColor: '#C5DAFC' },
  'excel-to-pdf': { label: 'XLS', color: '#26A669', foldColor: '#BCEAD4' },
  'pptx-to-pdf': { label: 'PPT', color: '#FF9124', foldColor: '#FFE0BC' },
  'pdf-to-text': { label: 'TXT', color: '#5C6BC0', foldColor: '#C5CAE9' },
  'text-to-pdf': { label: 'TXT', color: '#7E57C2', foldColor: '#D1C4E9' },
  'html-to-pdf': { label: 'HTML', color: '#F4511E', foldColor: '#FFCCBC' },
};

const ICON_STYLE_MAP = {
  'merge-pdf': { bg: '#FFF3E0', fg: '#F57C00' },
  'split-pdf': { bg: '#FCE4EC', fg: '#D81B60' },
  'compress-pdf': { bg: '#FFEBEE', fg: '#E53935' },
  'rotate-pdf': { bg: '#E3F2FD', fg: '#1E88E5' },
  'delete-pdf-pages': { bg: '#FFEBEE', fg: '#D32F2F' },
  'extract-pdf-pages': { bg: '#E0F2F1', fg: '#00897B' },
  'reorder-pdf-pages': { bg: '#EDE7F6', fg: '#5E35B1' },
  'rearrange-pdf-pages': { bg: '#FBE9E7', fg: '#F4511E' },
  'add-watermark': { bg: '#E8EAF6', fg: '#3949AB' },
  'add-page-numbers': { bg: '#E1F5FE', fg: '#0288D1' },
  'add-text-to-pdf': { bg: '#E0F2F1', fg: '#00A896' },
  'add-images-to-pdf': { bg: '#F3E5F5', fg: '#8E24AA' },
  'protect-pdf': { bg: '#E8F0FE', fg: '#4285F4' },
  'unlock-pdf': { bg: '#E8F0FE', fg: '#3B82F6' },
  'pdf-metadata': { bg: '#E0F7FA', fg: '#0097A7' },
  'pdf-preview': { bg: '#ECEFF1', fg: '#455A64' },
};

export default function ToolIconBadge({ tool, size = 'md' }) {
  const docBadge = DOC_BADGE_MAP[tool.id];
  if (docBadge) {
    return (
      <DocBadge
        label={docBadge.label}
        color={docBadge.color}
        foldColor={docBadge.foldColor}
        size={size}
      />
    );
  }

  const palette = ICON_STYLE_MAP[tool.id] || {
    bg: `${tool.color}18`,
    fg: tool.color || '#E53935',
  };
  const boxSize = size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-11 w-11 rounded-2xl';

  return (
    <div
      className={`flex ${boxSize} items-center justify-center transition-transform duration-200 group-hover:scale-110`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
    >
      <Icon name={tool.icon} className={size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'} />
    </div>
  );
}
