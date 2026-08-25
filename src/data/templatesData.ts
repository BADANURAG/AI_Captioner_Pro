import { StyleConfig } from "../types";

export interface CaptionTemplate {
  id: string;
  name: string;
  isNew?: boolean;
  category: "dynamic" | "custom";
  description?: string;
  config: Partial<StyleConfig>;
}

export const BUILTIN_TEMPLATES: CaptionTemplate[] = [
  {
    id: "captik-shadow",
    name: "Captik Shadow",
    isNew: true,
    category: "dynamic",
    description: "Dynamic splash scale with ambient shadow and standout keyword highlight",
    config: {
      fontFamily: "Inter",
      fontWeight: "900",
      fontSize: 34,
      textCase: "uppercase",
      layout: "splash",
      primaryColor: "#FFFFFF",
      emphasisMode: "spotlight",
      emphasisColor: "#FACC15", // Standout yellow keyword
      emphasisScale: 1.4,
      effects: {
        dropShadow: { enabled: true, color: "rgba(0,0,0,0.85)", x: 0, y: 4, blur: 12 },
        stroke: { enabled: false, color: "#000000", width: 0 },
        backgroundBox: { enabled: false, color: "transparent", radius: 0, paddingX: 0, paddingY: 0, shadow: false },
      },
    },
  },
];