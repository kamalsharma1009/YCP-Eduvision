import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../lib/theme';
import { cn } from '../../lib/utils';

export function ThemeToggle({ compact = false }) {
  const { theme, setTheme } = useTheme();

  if (compact) {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
    return (
      <button
        type="button"
        onClick={() => setTheme(next)}
        title={`Theme: ${theme} (click to switch)`}
        aria-label={`Switch theme (current: ${theme})`}
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-muted hover:bg-white hover:text-charcoal border border-transparent hover:border-charcoal/10 transition"
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="inline-flex items-center rounded-2xl bg-stone p-1 border border-charcoal/10">
      {[
        { id: 'light', icon: Sun, label: 'Light' },
        { id: 'dark', icon: Moon, label: 'Dark' },
        { id: 'system', icon: Monitor, label: 'System' },
      ].map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => setTheme(id)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition',
            theme === id ? 'bg-white text-charcoal shadow-soft' : 'text-muted hover:text-charcoal'
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}
