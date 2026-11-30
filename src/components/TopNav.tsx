import React, { useRef } from 'react';
import { Table2, Upload } from 'lucide-react';
import { AppView } from '../types/datacleanse';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onImportFile: (file: File) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onNavigate,
  onImportFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = '';
    }
  };

  const navItems: { id: AppView; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'transformations', label: 'Transformations' },
    { id: 'history', label: 'History' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/85 backdrop-blur-xl border-b border-outline-variant/20">
      <div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => onNavigate('editor')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl pr-1"
        >
          <div className="w-9 h-9 rounded-xl bg-primary-container flex items-center justify-center text-on-primary-container shrink-0">
            <Table2 className="w-5 h-5" />
          </div>
          <span className="text-[16px] font-semibold tracking-tight text-on-surface whitespace-nowrap shrink-0">
            DataCleanse
          </span>
        </button>

        {/* Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`px-3 sm:px-4 py-1.5 rounded-lg text-[13px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-surface-container-high text-on-surface font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface font-medium'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Primary Action */}
        <div className="flex items-center shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,.tsv"
            className="hidden"
            onChange={handleFileChange}
            aria-label="Import CSV file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-[13px] font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Upload className="w-4 h-4" />
            <span>Import CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
};
