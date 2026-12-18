/* P96 - Zen theme token palettes, light and dark.

   The older theme blocks mixed light and dark tokens: Sakura and Papyrus kept
   light Zen paper in dark mode, Hearth / Abyss / Redwood / Obsidian kept dark
   Zen paper in light mode, and half of the dark workspace palettes fell back
   to the default green tokens. This block gives the 8 Zen themes a complete
   palette in both modes, with a unique accent and surface set per theme, and
   applies it to synced workspace chrome and to Zen mode. Washi, Forest and
   Twilight are legacy themes and are not part of this block.

   Idempotent, latin1. Rewrites only its own block. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(file, "latin1");
const MARK = "/* P96 - ZEN THEME TOKEN PALETTES";

const T = {
  "default": {
    light: {
      bg: "#F4F5F7", paperBg: "#FFFFFF", surface: "#FFFFFF", card: "#F7F9FB", cardHover: "#F1F4F7",
      overlay: "#FFFFFF", headerBg: "#FFFFFF", sidebarBg: "#F6F8FA", sidebarHover: "#EEF2F6",
      sidebarText: "#334155", fg: "#0F172A", fgSecondary: "#475569", fgMuted: "#64748B", border: "#E2E8F0",
      borderMuted: "#EEF2F6", subtle: "#F1F5F9", hover: "#F1F5F9", inset: "#F1F5F9", accent: "#2D6A4F",
      accentEmphasis: "#1B4332", accentSoft: "rgba(45, 106, 79, 0.10)", accentRing: "rgba(45, 106, 79, 0.28)",
      selection: "rgba(45, 106, 79, 0.16)", codeBg: "#F1F5F9", chromeSoft: "#F8FAFC", floatingBorder: "#E2E8F0",
      zenDesk: "#F4F5F7", zenH: "#0B1220", zenQuote: "#EFF5F1", zenHudBg: "rgba(255, 255, 255, 0.94)",
      zenHudBorder: "rgba(45, 106, 79, 0.22)"
    },
    dark: {
      bg: "#0A110D", paperBg: "#121E17", surface: "#121E17", card: "#15231B", cardHover: "#1B2C22",
      overlay: "#1A2B21", headerBg: "#0C1610", sidebarBg: "#0C1610", sidebarHover: "#15241B",
      sidebarText: "#D5E4D8", fg: "#EEF5EF", fgSecondary: "#B5C9B9", fgMuted: "#94AD9B", border: "#263A2E",
      borderMuted: "#1C2C23", subtle: "#0E1812", hover: "rgba(90, 168, 108, 0.12)", inset: "#09100B",
      accent: "#5AA86C", accentEmphasis: "#6EBF81", accentSoft: "rgba(90, 168, 108, 0.18)",
      accentRing: "rgba(90, 168, 108, 0.38)", selection: "rgba(90, 168, 108, 0.28)", codeBg: "#0E1812",
      chromeSoft: "#101D15", floatingBorder: "rgba(157, 180, 162, 0.24)", zenDesk: "#0A110D", zenH: "#FFFFFF",
      zenQuote: "rgba(90, 168, 108, 0.12)", zenHudBg: "rgba(18, 30, 23, 0.94)",
      zenHudBorder: "rgba(90, 168, 108, 0.26)"
    }
  },
  "sakura": {
    light: {
      bg: "#FDF4F5", paperBg: "#FFFAFB", surface: "#FFFBFC", card: "#FFF7F9", cardHover: "#FCEBEF",
      overlay: "#FFFAFB", headerBg: "#FBEEF1", sidebarBg: "#FCEFF2", sidebarHover: "#F8E1E7",
      sidebarText: "#5C3E4A", fg: "#2B1B22", fgSecondary: "#5C3E4A", fgMuted: "#7A5560",
      border: "rgba(225, 29, 72, 0.18)", borderMuted: "rgba(225, 29, 72, 0.11)", subtle: "rgba(225, 29, 72, 0.06)",
      hover: "rgba(225, 29, 72, 0.10)", inset: "#FBEEF1", accent: "#BE123C", accentEmphasis: "#9F1239",
      accentSoft: "rgba(225, 29, 72, 0.10)", accentRing: "rgba(225, 29, 72, 0.28)",
      selection: "rgba(225, 29, 72, 0.18)", codeBg: "#FAE8EB", chromeSoft: "#FCEFF2",
      floatingBorder: "rgba(225, 29, 72, 0.22)", zenDesk: "#FBEFF2", zenH: "#9F1239", zenQuote: "#FCE7EB",
      zenHudBg: "rgba(251, 238, 241, 0.94)", zenHudBorder: "rgba(225, 29, 72, 0.24)"
    },
    dark: {
      bg: "#140E15", paperBg: "#1D1420", surface: "#1D1420", card: "#24182A", cardHover: "#2C1D33",
      overlay: "#2A1C30", headerBg: "#18101A", sidebarBg: "#160F18", sidebarHover: "#211627",
      sidebarText: "#E6CEDC", fg: "#F8EAF3", fgSecondary: "#D8BFD0", fgMuted: "#C8AEC0",
      border: "rgba(244, 114, 182, 0.22)", borderMuted: "rgba(244, 114, 182, 0.14)",
      subtle: "rgba(244, 114, 182, 0.08)", hover: "rgba(244, 114, 182, 0.14)", inset: "#110C12", accent: "#F472B6",
      accentEmphasis: "#F9A8D4", accentSoft: "rgba(244, 114, 182, 0.16)", accentRing: "rgba(244, 114, 182, 0.34)",
      selection: "rgba(244, 114, 182, 0.26)", codeBg: "#281A2B", chromeSoft: "#1D1420",
      floatingBorder: "rgba(244, 114, 182, 0.28)", zenDesk: "#140E15", zenH: "#FBCFE8",
      zenQuote: "rgba(244, 114, 182, 0.12)", zenHudBg: "rgba(24, 16, 26, 0.94)",
      zenHudBorder: "rgba(244, 114, 182, 0.26)"
    }
  },
  "cyberpunk": {
    light: {
      bg: "#F1F7FB", paperBg: "#F5FAFE", surface: "#F8FCFF", card: "#F2F9FD", cardHover: "#E4F2FA",
      overlay: "#FBFDFF", headerBg: "#E6F1F9", sidebarBg: "#EBF5FA", sidebarHover: "#D7EBF6",
      sidebarText: "#274257", fg: "#0D1B2A", fgSecondary: "#2F4A62", fgMuted: "#3F5A73",
      border: "rgba(14, 116, 144, 0.22)", borderMuted: "rgba(14, 116, 144, 0.13)",
      subtle: "rgba(6, 182, 212, 0.07)", hover: "rgba(6, 182, 212, 0.12)", inset: "#E6F1F9", accent: "#0E7490",
      accentEmphasis: "#155E75", accentSoft: "rgba(6, 182, 212, 0.12)", accentRing: "rgba(6, 182, 212, 0.30)",
      selection: "rgba(6, 182, 212, 0.20)", codeBg: "#E0F2FE", chromeSoft: "#EBF5FA",
      floatingBorder: "rgba(14, 116, 144, 0.26)", zenDesk: "#E9F3FA", zenH: "#0E7490", zenAccent: "#0891B2",
      zenQuote: "#E0F2FE", zenHudBg: "rgba(230, 241, 249, 0.94)", zenHudBorder: "rgba(14, 116, 144, 0.28)"
    },
    dark: {
      bg: "#07090F", paperBg: "#0F1320", surface: "#0F1320", card: "#141A2B", cardHover: "#1B2338",
      overlay: "#1A2236", headerBg: "#0A0E18", sidebarBg: "#090D16", sidebarHover: "#141B2D",
      sidebarText: "#D7E1EE", fg: "#E2E8F0", fgSecondary: "#B9C7D9", fgMuted: "#94A3B8",
      border: "rgba(6, 182, 212, 0.24)", borderMuted: "rgba(6, 182, 212, 0.14)", subtle: "#0C1220",
      hover: "rgba(6, 182, 212, 0.12)", inset: "#05070C", accent: "#06B6D4", accentEmphasis: "#22D3EE",
      accentSoft: "rgba(6, 182, 212, 0.16)", accentRing: "rgba(6, 182, 212, 0.36)",
      selection: "rgba(6, 182, 212, 0.26)", codeBg: "#161C2E", chromeSoft: "#0F1320",
      floatingBorder: "rgba(6, 182, 212, 0.32)", zenDesk: "#07090F", zenH: "#7DD3FC", zenAccent: "#22D3EE",
      zenQuote: "rgba(6, 182, 212, 0.12)", zenHudBg: "rgba(10, 14, 24, 0.94)",
      zenHudBorder: "rgba(6, 182, 212, 0.32)"
    }
  },
  "hearth": {
    light: {
      bg: "#FBF6EF", paperBg: "#FFFDF9", surface: "#FFFDF9", card: "#FFF8EE", cardHover: "#FBEEDB",
      overlay: "#FFFDF9", headerBg: "#F5EBDC", sidebarBg: "#F8F0E4", sidebarHover: "#F1E3CE",
      sidebarText: "#5A4330", fg: "#2B1D12", fgSecondary: "#5A4330", fgMuted: "#6E5540",
      border: "rgba(194, 65, 12, 0.22)", borderMuted: "rgba(194, 65, 12, 0.12)", subtle: "rgba(217, 119, 6, 0.07)",
      hover: "rgba(217, 119, 6, 0.12)", inset: "#F5EBDC", accent: "#C2410C", accentEmphasis: "#9A3412",
      accentSoft: "rgba(194, 65, 12, 0.12)", accentRing: "rgba(194, 65, 12, 0.30)",
      selection: "rgba(194, 65, 12, 0.20)", codeBg: "#F2E1C8", chromeSoft: "#F8F0E4",
      floatingBorder: "rgba(217, 119, 6, 0.26)", zenDesk: "#F5EBDC", zenH: "#9A3412", zenQuote: "#F8E7D3",
      zenHudBg: "rgba(245, 235, 220, 0.94)", zenHudBorder: "rgba(194, 65, 12, 0.28)"
    },
    dark: {
      bg: "#16110F", paperBg: "#1E1715", surface: "#1E1715", card: "#261D19", cardHover: "#2F241F",
      overlay: "#2C211C", headerBg: "#1A1311", sidebarBg: "#191311", sidebarHover: "#2A1F1A",
      sidebarText: "#F0DFC9", fg: "#FEF3C7", fgSecondary: "#E7CFA9", fgMuted: "#C9AC8C", border: "#3D2F2B",
      borderMuted: "#2C211E", subtle: "#211916", hover: "rgba(245, 158, 11, 0.14)", inset: "#110D0B",
      accent: "#F59E0B", accentEmphasis: "#FBBF24", accentSoft: "rgba(245, 158, 11, 0.16)",
      accentRing: "rgba(245, 158, 11, 0.34)", selection: "rgba(245, 158, 11, 0.26)", codeBg: "#291E19",
      chromeSoft: "#1E1715", floatingBorder: "rgba(245, 158, 11, 0.32)", zenDesk: "#16110F", zenH: "#FDE68A",
      zenQuote: "rgba(245, 158, 11, 0.12)", zenHudBg: "rgba(24, 18, 15, 0.94)",
      zenHudBorder: "rgba(245, 158, 11, 0.28)"
    }
  },
  "abyss": {
    light: {
      bg: "#EFF7F8", paperBg: "#F6FCFD", surface: "#F7FCFD", card: "#F1FAFB", cardHover: "#E0F3F5",
      overlay: "#F9FDFE", headerBg: "#E3F1F3", sidebarBg: "#E9F4F6", sidebarHover: "#D5EAED",
      sidebarText: "#2D474E", fg: "#12272C", fgSecondary: "#31515A", fgMuted: "#4B676E",
      border: "rgba(15, 118, 110, 0.20)", borderMuted: "rgba(15, 118, 110, 0.12)",
      subtle: "rgba(15, 118, 110, 0.07)", hover: "rgba(15, 118, 110, 0.12)", inset: "#E3F1F3", accent: "#0F766E",
      accentEmphasis: "#115E59", accentSoft: "rgba(15, 118, 110, 0.12)", accentRing: "rgba(15, 118, 110, 0.28)",
      selection: "rgba(15, 118, 110, 0.20)", codeBg: "#D9F0F1", chromeSoft: "#E9F4F6",
      floatingBorder: "rgba(13, 148, 136, 0.24)", zenDesk: "#E6F2F4", zenH: "#115E59", zenQuote: "#D9F0F1",
      zenHudBg: "rgba(227, 241, 243, 0.94)", zenHudBorder: "rgba(15, 118, 110, 0.26)"
    },
    dark: {
      bg: "#040914", paperBg: "#091222", surface: "#091222", card: "#0D1930", cardHover: "#132340",
      overlay: "#12213C", headerBg: "#060E1C", sidebarBg: "#060E1C", sidebarHover: "#0C1B31",
      sidebarText: "#CFE5F7", fg: "#DBEAFE", fgSecondary: "#B7D2EE", fgMuted: "#86A9CF", border: "#193158",
      borderMuted: "#10223D", subtle: "#071325", hover: "rgba(20, 184, 166, 0.14)", inset: "#03070F",
      accent: "#14B8A6", accentEmphasis: "#2DD4BF", accentSoft: "rgba(20, 184, 166, 0.16)",
      accentRing: "rgba(20, 184, 166, 0.34)", selection: "rgba(20, 184, 166, 0.26)", codeBg: "#0C1C2C",
      chromeSoft: "#091222", floatingBorder: "rgba(20, 184, 166, 0.32)", zenPaper: "#0A1B24", zenDesk: "#050F14",
      zenFg: "#D9EEF5", zenH: "#99F6E4", zenAccent: "#2DD4BF", zenQuote: "rgba(20, 184, 166, 0.12)",
      zenCode: "#0F2530", zenHudBg: "rgba(8, 20, 28, 0.94)", zenHudFg: "#F0FDFA",
      zenHudBorder: "rgba(20, 184, 166, 0.30)"
    }
  },
  "papyrus": {
    light: {
      bg: "#F9F3E3", paperBg: "#FDF9EF", surface: "#FDFBF5", card: "#FAF4E7", cardHover: "#F1E6CF",
      overlay: "#FFFDF8", headerBg: "#F5ECD8", sidebarBg: "#F4ECDA", sidebarHover: "#E9DCC0",
      sidebarText: "#5C4830", fg: "#292017", fgSecondary: "#57422B", fgMuted: "#7A5C36", border: "#DFD2B5",
      borderMuted: "#E9DFC7", subtle: "#F4ECDA", hover: "#EFE3CB", inset: "#F1E7D3", accent: "#B45309",
      accentEmphasis: "#92400E", accentSoft: "rgba(180, 83, 9, 0.11)", accentRing: "rgba(180, 83, 9, 0.28)",
      selection: "rgba(180, 83, 9, 0.18)", codeBg: "#ECE3CC", chromeSoft: "#F4ECDA", floatingBorder: "#DFD2B5",
      zenDesk: "#F3EAD7", zenFg: "#312516", zenH: "#78350F", zenQuote: "#EFE4CD",
      zenHudBg: "rgba(245, 236, 216, 0.94)", zenHudBorder: "rgba(180, 83, 9, 0.24)"
    },
    dark: {
      bg: "#17120D", paperBg: "#211A12", surface: "#211A12", card: "#2A2117", cardHover: "#34291C",
      overlay: "#30261B", headerBg: "#1C1610", sidebarBg: "#1A140F", sidebarHover: "#2D2418",
      sidebarText: "#EADCC6", fg: "#F3E9D9", fgSecondary: "#D7C4A8", fgMuted: "#C2AD91",
      border: "rgba(214, 163, 60, 0.24)", borderMuted: "rgba(214, 163, 60, 0.14)", subtle: "#1D1710",
      hover: "rgba(214, 163, 60, 0.14)", inset: "#120E0A", accent: "#D6A33C", accentEmphasis: "#E8BF6A",
      accentSoft: "rgba(214, 163, 60, 0.16)", accentRing: "rgba(214, 163, 60, 0.34)",
      selection: "rgba(214, 163, 60, 0.26)", codeBg: "#2B2116", chromeSoft: "#211A12",
      floatingBorder: "rgba(214, 163, 60, 0.30)", zenDesk: "#17120D", zenH: "#F0D9A6",
      zenQuote: "rgba(214, 163, 60, 0.12)", zenHudBg: "rgba(26, 20, 15, 0.94)",
      zenHudBorder: "rgba(214, 163, 60, 0.28)"
    }
  },
  "redwood": {
    light: {
      bg: "#F1F6F3", paperBg: "#F8FCFA", surface: "#F9FCFA", card: "#F3FAF6", cardHover: "#E3F3EA",
      overlay: "#FAFDFB", headerBg: "#E7F0EA", sidebarBg: "#EBF3EE", sidebarHover: "#DAEBE0",
      sidebarText: "#345043", fg: "#16261D", fgSecondary: "#345043", fgMuted: "#4C6456",
      border: "rgba(21, 128, 61, 0.18)", borderMuted: "rgba(21, 128, 61, 0.11)", subtle: "rgba(21, 128, 61, 0.06)",
      hover: "rgba(21, 128, 61, 0.11)", inset: "#E7F0EA", accent: "#15803D", accentEmphasis: "#166534",
      accentSoft: "rgba(21, 128, 61, 0.11)", accentRing: "rgba(21, 128, 61, 0.28)",
      selection: "rgba(21, 128, 61, 0.18)", codeBg: "#E0F0E6", chromeSoft: "#EBF3EE",
      floatingBorder: "rgba(21, 128, 61, 0.24)", zenDesk: "#E9F2EC", zenH: "#14532D", zenQuote: "#E0F0E6",
      zenHudBg: "rgba(231, 240, 234, 0.94)", zenHudBorder: "rgba(21, 128, 61, 0.26)"
    },
    dark: {
      bg: "#080E0A", paperBg: "#111D16", surface: "#111D16", card: "#16271E", cardHover: "#1D3327",
      overlay: "#1B3025", headerBg: "#0B1510", sidebarBg: "#0B1711", sidebarHover: "#14271C",
      sidebarText: "#D3E7DA", fg: "#E5EFE7", fgSecondary: "#C1D6C7", fgMuted: "#99B5A3", border: "#234737",
      borderMuted: "#182F25", subtle: "#0D1812", hover: "rgba(82, 183, 136, 0.14)", inset: "#060B08",
      accent: "#34D399", accentEmphasis: "#6EE7B7", accentSoft: "rgba(52, 211, 153, 0.16)",
      accentRing: "rgba(52, 211, 153, 0.34)", selection: "rgba(52, 211, 153, 0.26)", codeBg: "#16261D",
      chromeSoft: "#111D16", floatingBorder: "rgba(82, 183, 136, 0.30)", zenDesk: "#080E0A", zenH: "#ECFDF5",
      zenQuote: "rgba(52, 211, 153, 0.12)", zenHudBg: "rgba(14, 24, 18, 0.94)", zenHudFg: "#EEF5EF",
      zenHudBorder: "rgba(82, 183, 136, 0.26)"
    }
  },
  "obsidian": {
    light: {
      bg: "#EEF1F6", paperBg: "#F9FAFD", surface: "#F9FAFC", card: "#F3F6FB", cardHover: "#E4EAF4",
      overlay: "#FAFBFD", headerBg: "#E4E9F1", sidebarBg: "#E9EDF4", sidebarHover: "#D9E1ED",
      sidebarText: "#364152", fg: "#111827", fgSecondary: "#364152", fgMuted: "#4B5563",
      border: "rgba(17, 24, 39, 0.14)", borderMuted: "rgba(17, 24, 39, 0.09)", subtle: "rgba(51, 65, 85, 0.06)",
      hover: "rgba(51, 65, 85, 0.10)", inset: "#E4E9F1", accent: "#334155", accentEmphasis: "#1E293B",
      accentSoft: "rgba(51, 65, 85, 0.11)", accentRing: "rgba(51, 65, 85, 0.26)",
      selection: "rgba(51, 65, 85, 0.18)", codeBg: "#E2E8F0", chromeSoft: "#E9EDF4",
      floatingBorder: "rgba(17, 24, 39, 0.18)", zenDesk: "#E8ECF3", zenH: "#0F172A", zenAccent: "#475569",
      zenQuote: "#E2E8F0", zenHudBg: "rgba(228, 233, 241, 0.94)", zenHudBorder: "rgba(51, 65, 85, 0.24)"
    },
    dark: {
      bg: "#090B10", paperBg: "#11151E", surface: "#11151E", card: "#171C28", cardHover: "#1E2636",
      overlay: "#1D2433", headerBg: "#0D1017", sidebarBg: "#0C0F16", sidebarHover: "#181D2B",
      sidebarText: "#D8E0EA", fg: "#E2E8F0", fgSecondary: "#B9C4D2", fgMuted: "#94A3B8", border: "#263042",
      borderMuted: "#1A2231", subtle: "#0E121A", hover: "rgba(56, 189, 248, 0.12)", inset: "#06080D",
      accent: "#38BDF8", accentEmphasis: "#7DD3FC", accentSoft: "rgba(56, 189, 248, 0.16)",
      accentRing: "rgba(56, 189, 248, 0.34)", selection: "rgba(56, 189, 248, 0.26)", codeBg: "#171C28",
      chromeSoft: "#11151E", floatingBorder: "rgba(148, 163, 184, 0.26)", zenDesk: "#090B10", zenH: "#F8FAFC",
      zenQuote: "rgba(56, 189, 248, 0.10)", zenHudBg: "rgba(15, 19, 28, 0.94)", zenHudFg: "#F1F5F9",
      zenHudBorder: "rgba(148, 163, 184, 0.24)"
    }
  }
};

const MODES = ["light", "dark"];
const BASE = [
  ["--bg", "bg"], ["--paper-bg", "paperBg"], ["--surface", "surface"],
  ["--card", "card"], ["--card-hover", "cardHover"], ["--overlay", "overlay"],
  ["--header-bg", "headerBg"], ["--sidebar-bg", "sidebarBg"], ["--sidebar-hover", "sidebarHover"],
  ["--sidebar-text", "sidebarText"], ["--fg", "fg"], ["--fg-secondary", "fgSecondary"],
  ["--fg-muted", "fgMuted"], ["--border", "border"], ["--border-muted", "borderMuted"],
  ["--subtle", "subtle"], ["--hover", "hover"], ["--inset", "inset"],
  ["--accent", "accent"], ["--accent-emphasis", "accentEmphasis"], ["--accent-soft", "accentSoft"],
  ["--accent-ring", "accentRing"], ["--selection", "selection"], ["--code-bg", "codeBg"],
  ["--paperuss-chrome-soft", "chromeSoft"], ["--floating-border", "floatingBorder"],
  ["--zen-desk", "zenDesk"], ["--zen-h", "zenH"], ["--zen-quote-bg", "zenQuote"],
  ["--zen-hud-bg", "zenHudBg"], ["--zen-hud-border", "zenHudBorder"]
];
const ALIASES = [
  ["--canvas", "--bg"], ["--canvas-bg", "--bg"], ["--card-bg", "--card"],
  ["--paperuss-chrome", "--header-bg"], ["--floating-surface", "--overlay"],
  ["--zen-paper", "--paper-bg"], ["--zen-fg", "--fg"], ["--zen-accent", "--accent"],
  ["--zen-code-bg", "--code-bg"], ["--zen-hud-fg", "--zen-fg"]
];
const CODE_FG = { light: "--accent-emphasis", dark: "--zen-accent" };
const OVERRIDES = [
  ["--zen-paper", "zenPaper"], ["--zen-fg", "zenFg"], ["--zen-accent", "zenAccent"],
  ["--zen-code-bg", "zenCode"], ["--zen-hud-fg", "zenHudFg"]
];

const KNOWN = new Set([...BASE, ...OVERRIDES].map(([, key]) => key));
for (const [name, def] of Object.entries(T)) {
  for (const mode of MODES) {
    const p = def[mode];
    for (const [, key] of BASE) {
      if (!p[key]) throw new Error("Missing token " + name + "." + mode + "." + key);
    }
    for (const key of Object.keys(p)) {
      if (!KNOWN.has(key)) throw new Error("Unknown token " + name + "." + mode + "." + key);
    }
  }
}

function scope(mode, name) {
  const attr = mode ? `[data-theme="${mode}"]` : "[data-theme]";
  const theme = name ? `="${name}"` : "";
  return [
    `html${attr} body[data-workspace-theme${theme}]`,
    `html${attr} body.paperuss-zen-mode[data-zen-theme${theme}]`,
    `:root${attr}[data-workspace-theme${theme}]`
  ].join(",\n");
}

function paletteBlock(name, mode) {
  const p = T[name][mode];
  const lines = [`/* ${name}, ${mode}. */`, scope(mode, name) + " {"];
  for (const [prop, key] of BASE) {
    lines.push(`  ${prop}: ${p[key]} !important;`);
  }
  for (const [prop, key] of OVERRIDES) {
    if (p[key] !== undefined) lines.push(`  ${prop}: ${p[key]} !important;`);
  }
  lines.push("}");
  return lines.join("\n");
}

const parts = [
  MARK,
  "   The 8 Zen themes share one palette in light and dark mode. Derived tokens",
  "   follow the base palette; per-theme overrides replace them. */",
  "",
  "/* ===== DERIVED TOKENS ===== */",
  scope() + " {",
  ...ALIASES.map(([prop, ref]) => `  ${prop}: var(${ref}) !important;`),
  "}"
];

for (const mode of MODES) {
  parts.push("", scope(mode) + " {", `  --zen-code-fg: var(${CODE_FG[mode]}) !important;`, "}");
}

for (const mode of MODES) {
  parts.push("", `/* ===== ${mode.toUpperCase()} PALETTES ===== */`);
  for (const name of Object.keys(T)) {
    parts.push(paletteBlock(name, mode));
  }
}

parts.push(`
/* ===== THEME SURFACES =====
   Apply the palette to the workspace chrome and to Zen mode. */
html[data-theme] body[data-workspace-theme],
html[data-theme] body.paperuss-zen-mode[data-zen-theme] {
  background: var(--bg) !important;
  color: var(--fg) !important;
}

html[data-theme] body[data-workspace-theme] :is(#appHeader, #header),
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#appHeader, #header) {
  background: var(--header-bg) !important;
  color: var(--fg) !important;
  border-color: var(--border) !important;
}

html[data-theme] body[data-workspace-theme] :is(#sidebar, .sidebar),
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#sidebar, .sidebar) {
  background: var(--sidebar-bg) !important;
  color: var(--sidebar-text) !important;
  border-color: var(--border) !important;
}

html[data-theme] body[data-workspace-theme] :is(#editor, #editorContent, .editor-content, #editorScrollContainer, .editor-scroll-container, #deskBackdropArea, .desk-backdrop-area, #pagesContainer, .pages-container),
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#editor, #editorContent, .editor-content, #editorScrollContainer, .editor-scroll-container, #deskBackdropArea, .desk-backdrop-area, #pagesContainer, .pages-container) {
  background: var(--zen-desk) !important;
  color: var(--zen-fg) !important;
}

html[data-theme] body[data-workspace-theme] :is(#noteBody, .note-editor, .print-page-card, .page-content-slot, .page-sheet, .paperuss-print-sheet, .canopy-page-card),
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#noteBody, .note-editor, .print-page-card, .page-content-slot, .page-sheet, .paperuss-print-sheet, .canopy-page-card) {
  --fg: var(--zen-fg);
  --fg-secondary: var(--zen-fg);
  --leaf-auto-color: var(--zen-fg);
  background: var(--zen-paper) !important;
  color: var(--zen-fg) !important;
  border-color: var(--zen-hud-border) !important;
  caret-color: var(--zen-accent) !important;
}

html[data-theme] body[data-workspace-theme] :is(#noteBody, .page-content-slot) :is(h1, h2, h3, h4, h5, h6),
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#noteBody, .page-content-slot) :is(h1, h2, h3, h4, h5, h6) {
  color: var(--zen-h) !important;
  border-color: var(--zen-hud-border) !important;
}

html[data-theme] body[data-workspace-theme] :is(#noteBody, .page-content-slot) :is(p, li, td, th, dt, dd, label, span:not([style*="color"])),
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#noteBody, .page-content-slot) :is(p, li, td, th, dt, dd, label, span:not([style*="color"])) {
  color: var(--zen-fg) !important;
}

html[data-theme] body[data-workspace-theme] :is(#noteBody, .page-content-slot) blockquote,
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#noteBody, .page-content-slot) blockquote {
  border-left-color: var(--zen-accent) !important;
  background: var(--zen-quote-bg) !important;
  color: var(--zen-fg) !important;
}

html[data-theme] body[data-workspace-theme] :is(#noteBody, .page-content-slot) code,
html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#noteBody, .page-content-slot) code {
  background: var(--zen-code-bg) !important;
  color: var(--zen-code-fg) !important;
  border-color: var(--zen-hud-border) !important;
}

html[data-theme] body[data-workspace-theme] #editorFooter {
  background: var(--header-bg) !important;
  color: var(--fg) !important;
  border-color: var(--border) !important;
}

html[data-theme] body.paperuss-zen-mode[data-zen-theme] #editorFooter {
  background: var(--zen-hud-bg) !important;
  color: var(--zen-hud-fg) !important;
  border-color: var(--zen-hud-border) !important;
}

html[data-theme] body[data-workspace-theme] #formatBar {
  color: var(--fg) !important;
}

html[data-theme] body.paperuss-zen-mode[data-zen-theme] :is(#zenHud, #zenFloatingHud, .zen-floating-hud, .zen-sub-menu) {
  background: var(--zen-hud-bg) !important;
  color: var(--zen-hud-fg) !important;
  border-color: var(--zen-hud-border) !important;
}

html[data-theme] body.paperuss-zen-mode[data-zen-theme] .zen-hud-icon {
  color: var(--accent-emphasis) !important;
}

html[data-theme] body.paperuss-zen-mode[data-zen-theme] .zen-hud-words {
  background: color-mix(in srgb, var(--zen-accent) 14%, transparent) !important;
  color: var(--zen-hud-fg) !important;
}

html[data-theme] body[data-workspace-theme] #paperussZenControlsOverlay [data-zen-theme-pick].btn-primary,
html[data-theme] body.paperuss-zen-mode[data-zen-theme] #paperussZenControlsOverlay [data-zen-theme-pick].btn-primary {
  color: var(--accent-emphasis) !important;
  border-color: var(--accent) !important;
}
`);

const block = parts.join("\n").replace(/\s+$/, "\n");

const at = css.indexOf(MARK);
if (at >= 0) {
  const next = css.indexOf("\n/* P", at + MARK.length);
  const end = next >= 0 ? next + 1 : css.length;
  const nextCss = css.slice(0, at) + block + (end < css.length ? (css[end - 1] === "\n" ? "" : "\n") + css.slice(end) : "");
  if (nextCss === css) {
    console.log("P96 already current: 0 edit(s)");
    process.exit(0);
  }
  fs.writeFileSync(file, nextCss, "latin1");
  console.log("P96 rewritten.");
  process.exit(0);
}

css = css.replace(/\s*$/, "\n") + block;
fs.writeFileSync(file, css, "latin1");
console.log("P96 appended.");
