import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teaches tailwind-merge the custom grab-* sizes from tailwind.config.js,
// so e.g. rounded-grab-lg correctly replaces a component's own rounded-md.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      borderRadius: ['grab-sm', 'grab-md', 'grab-lg', 'grab-xl'],
      spacing: ['grab-xs', 'grab-sm', 'grab-md', 'grab-lg', 'grab-xl', 'grab-2xl'],
    },
    classGroups: {
      shadow: [{ shadow: ['grab-sm', 'grab-md', 'grab-lg', 'grab-xl'] }],
    },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
