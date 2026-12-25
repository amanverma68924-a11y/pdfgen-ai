import * as LucideIcons from 'lucide-react';

export default function Icon({ name, className = 'w-5 h-5', style }) {
  const Component = LucideIcons[name] || LucideIcons.FileText;
  return <Component className={className} style={style} />;
}
