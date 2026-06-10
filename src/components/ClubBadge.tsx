/** Abstract geometric badges only — never a real crest. */
export const BADGE_SHAPES = ["shield", "circle", "diamond", "star", "hex", "stripes"] as const;
export const FREE_SHAPES: string[] = ["shield", "circle"];

export function ClubBadge({ shape, c1, c2, size = 22 }: { shape: string; c1: string; c2: string; size?: number }) {
  const s = size;
  const common = { width: s, height: s, viewBox: "0 0 24 24" };
  switch (shape) {
    case "circle":
      return (
        <svg {...common} aria-hidden>
          <circle cx="12" cy="12" r="10" fill={c1} />
          <circle cx="12" cy="12" r="5" fill={c2} />
        </svg>
      );
    case "diamond":
      return (
        <svg {...common} aria-hidden>
          <path d="M12 2 L22 12 L12 22 L2 12 Z" fill={c1} />
          <path d="M12 7 L17 12 L12 17 L7 12 Z" fill={c2} />
        </svg>
      );
    case "star":
      return (
        <svg {...common} aria-hidden>
          <circle cx="12" cy="12" r="10" fill={c1} />
          <path d="M12 5 L13.8 9.8 L19 10 L15 13.2 L16.4 18.2 L12 15.3 L7.6 18.2 L9 13.2 L5 10 L10.2 9.8 Z" fill={c2} />
        </svg>
      );
    case "hex":
      return (
        <svg {...common} aria-hidden>
          <path d="M12 2 L20.5 7 V17 L12 22 L3.5 17 V7 Z" fill={c1} />
          <path d="M12 7 L16.5 9.6 V14.6 L12 17.2 L7.5 14.6 V9.6 Z" fill={c2} />
        </svg>
      );
    case "stripes":
      return (
        <svg {...common} aria-hidden>
          <path d="M12 2 L20 5 V13 C20 18 16.5 21 12 22 C7.5 21 4 18 4 13 V5 Z" fill={c1} />
          <path d="M9 3.5 V21 M15 3.5 V21" stroke={c2} strokeWidth="2.6" fill="none" />
        </svg>
      );
    default: // shield
      return (
        <svg {...common} aria-hidden>
          <path d="M12 2 L20 5 V13 C20 18 16.5 21 12 22 C7.5 21 4 18 4 13 V5 Z" fill={c1} />
          <path d="M12 6 L16.5 7.7 V13 C16.5 16 14.5 17.9 12 18.8 C9.5 17.9 7.5 16 7.5 13 V7.7 Z" fill={c2} />
        </svg>
      );
  }
}
