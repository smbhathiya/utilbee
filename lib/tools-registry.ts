import {
  Scale,
  QrCode,
  Barcode,
  Fingerprint,
  ArrowLeftRight,
  ShieldCheck,
  CalendarDays,
  Droplets,
  Ruler,
  Baby,
  FileStack,
  Scissors,
  Minimize2,
  Layers,
  FileImage,
  Zap,
  Braces,
  KeyRound,
  Palette,
  Sparkles,
  Wand2,
  Link2,
  Globe,
  LucideIcon,
} from "lucide-react"

export type ToolCategoryId =
  "document" | "media" | "generators" | "developer" | "health"

export interface ToolItem {
  id: string
  name: string
  description: string
  icon: LucideIcon
  href: string
  category: ToolCategoryId
  isPopular?: boolean
  isNew?: boolean
}

export const TOOL_CATEGORIES: Record<
  ToolCategoryId,
  { label: string; icon: LucideIcon; description: string; toneClass: string }
> = {
  document: {
    label: "PDF",
    description: "Merge, split, compress and edit PDF files.",
    toneClass: "tone-document",
    icon: Layers,
  },
  media: {
    label: "Images",
    description: "Convert and shrink pictures.",
    toneClass: "tone-media",
    icon: FileImage,
  },
  generators: {
    label: "Generators",
    description: "Codes, passwords, icons, colors and shapes.",
    toneClass: "tone-generators",
    icon: Wand2,
  },
  developer: {
    label: "Developer",
    description: "Encode, hash and format text.",
    toneClass: "tone-developer",
    icon: Braces,
  },
  health: {
    label: "Health",
    description: "Body, age and pregnancy calculators.",
    toneClass: "tone-health",
    icon: Scale,
  },
}

export const ALL_TOOLS: ToolItem[] = [
  // Document Tools
  {
    id: "pdf-organizer",
    name: "PDF Studio",
    description:
      "Reorder, rotate, remove and combine pages from PDFs and images.",
    icon: Layers,
    href: "/pdf-organizer",
    category: "document",
    isPopular: true,
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    description: "Turn JPG, PNG, WebP, GIF, BMP or SVG images into one PDF.",
    icon: FileImage,
    href: "/image-to-pdf",
    category: "document",
    isPopular: true,
    isNew: true,
  },
  {
    id: "pdf-merger",
    name: "PDF Merger",
    description: "Join PDFs and images into a single document.",
    icon: FileStack,
    href: "/pdf-merger",
    category: "document",
    isPopular: true,
  },
  {
    id: "pdf-splitter",
    name: "PDF Splitter",
    description:
      "Extract the pages you need, or split a PDF into single pages.",
    icon: Scissors,
    href: "/pdf-splitter",
    category: "document",
    isPopular: true,
  },
  {
    id: "pdf-compressor",
    name: "PDF Compressor",
    description:
      "Repack a PDF to remove wasted space. Works best on text documents.",
    icon: Minimize2,
    href: "/pdf-compressor",
    category: "document",
    isPopular: true,
  },
  {
    id: "pdf-link-editor",
    name: "PDF Link Editor",
    description: "Draw clickable areas on PDF pages and attach web links.",
    icon: Link2,
    href: "/pdf-link-editor",
    category: "document",
    isNew: true,
  },

  // Media & Images
  {
    id: "image-converter",
    name: "Image Converter",
    description: "Convert images to PNG, JPG, WebP, BMP or ICO.",
    icon: FileImage,
    href: "/image-converter",
    category: "media",
    isPopular: true,
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    description:
      "Reduce image file size and compare the result with the original.",
    icon: Zap,
    href: "/image-compressor",
    category: "media",
  },

  // Generators
  {
    id: "favicon-generator",
    name: "Favicon Studio",
    description:
      "Make a complete favicon set from an image, initials or an emoji.",
    icon: Globe,
    href: "/favicon-generator",
    category: "generators",
    isPopular: true,
    isNew: true,
  },
  {
    id: "qr-generator",
    name: "QR Code Generator",
    description: "Turn a link or any text into a QR code you can download.",
    icon: QrCode,
    href: "/qr-generator",
    category: "generators",
    isPopular: true,
  },
  {
    id: "barcode-generator",
    name: "Barcode Generator",
    description: "Create Code 128, Code 39, EAN and UPC barcodes.",
    icon: Barcode,
    href: "/barcode-generator",
    category: "generators",
  },
  {
    id: "guid-generator",
    name: "UUID Generator",
    description: "Generate random version 4 UUIDs (GUIDs), one or many.",
    icon: Fingerprint,
    href: "/guid-generator",
    category: "generators",
  },
  {
    id: "password-generator",
    name: "Password Generator",
    description:
      "Create strong random passwords. They are never sent anywhere.",
    icon: KeyRound,
    href: "/password-generator",
    category: "generators",
  },
  {
    id: "color-palette-generator",
    name: "Color Palette Generator",
    description: "Build five-color palettes from color harmony rules.",
    icon: Palette,
    href: "/color-palette-generator",
    category: "generators",
  },
  {
    id: "blob-generator",
    name: "SVG Blob Generator",
    description: "Make smooth organic shapes and export them as SVG or PNG.",
    icon: Sparkles,
    href: "/blob-generator",
    category: "generators",
  },

  // Developer Tools
  {
    id: "base64-coder",
    name: "Base64 Encoder & Decoder",
    description: "Convert text to Base64 and back.",
    icon: ArrowLeftRight,
    href: "/base64-coder",
    category: "developer",
  },
  {
    id: "hash-generator",
    name: "Hash Generator",
    description: "Get SHA-1, SHA-256 and SHA-512 hashes of any text.",
    icon: ShieldCheck,
    href: "/hash-generator",
    category: "developer",
  },
  {
    id: "json-formatter",
    name: "JSON Formatter",
    description: "Format, minify, validate and explore JSON.",
    icon: Braces,
    href: "/json-formatter",
    category: "developer",
    isPopular: true,
  },

  // Health & Fitness
  {
    id: "bmi-calculator",
    name: "BMI Calculator",
    description: "Work out your body mass index and healthy weight range.",
    icon: Scale,
    href: "/bmi-calculator",
    category: "health",
  },
  {
    id: "age-calculator",
    name: "Age Calculator",
    description: "Find your exact age and the days until your next birthday.",
    icon: CalendarDays,
    href: "/age-calculator",
    category: "health",
  },
  {
    id: "water-intake",
    name: "Water Intake Calculator",
    description: "Estimate how much water to drink each day.",
    icon: Droplets,
    href: "/water-intake",
    category: "health",
  },
  {
    id: "ideal-weight",
    name: "Ideal Weight Calculator",
    description: "Compare healthy weight estimates for your height.",
    icon: Ruler,
    href: "/ideal-weight",
    category: "health",
  },
  {
    id: "pregnancy-due-date",
    name: "Due Date Calculator",
    description: "Estimate a due date, current week and key milestones.",
    icon: Baby,
    href: "/pregnancy-due-date",
    category: "health",
  },
]

export const CATEGORY_IDS = Object.keys(TOOL_CATEGORIES) as ToolCategoryId[]

export function getTool(id: string) {
  const tool = ALL_TOOLS.find((item) => item.id === id)
  if (!tool) throw new Error(`Unknown tool: ${id}`)
  return tool
}

export function matchesTool(tool: ToolItem, query: string) {
  const text =
    `${tool.name} ${tool.description} ${TOOL_CATEGORIES[tool.category].label}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
