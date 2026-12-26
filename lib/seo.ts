import type { Metadata } from "next"
import pkg from "@/package.json"
import type {
  SoftwareApplication,
  WithContext,
  BreadcrumbList,
  WebSite,
} from "schema-dts"

import type { ToolCategoryId } from "@/lib/tools-registry"

export const SITE_CONFIG = {
  name: "UtilBEE",
  shortName: "UtilBEE",
  title: "UtilBEE - Privacy-First Online Web Tools Suite",
  description:
    "100% free & client-side online web tools suite for PDF operations, image compression, QR code generation, favicon studio, developer utilities, and health metrics. No file uploads or signup required.",
  url: "https://utilbee.bhathiya.dev",
  ogImage: "https://utilbee.bhathiya.dev/opengraph-image",
  author: "Bhathiya",
  authorUrl: "https://bhathiya.dev",
  twitterHandle: "@bhathiyadev",
  keywords: [
    "online web tools",
    "free pdf tools",
    "pdf merger",
    "pdf splitter",
    "pdf compressor",
    "pdf organizer",
    "image compressor",
    "image converter",
    "favicon generator",
    "qr code generator",
    "barcode generator",
    "guid generator",
    "uuid generator",
    "password generator",
    "color palette generator",
    "svg blob generator",
    "base64 encoder",
    "hash generator",
    "json formatter",
    "sign pdf",
    "image resizer",
    "background remover",
    "image to text",
    "word counter",
    "unit converter",
    "bmi calculator",
    "age calculator",
    "water intake calculator",
    "pregnancy due date calculator",
    "privacy-first web tools",
    "client-side utilities",
    "utilbee",
  ],
}

export interface ToolSeoData {
  id: string
  name: string
  title: string
  description: string
  keywords: string[]
  category: ToolCategoryId
  applicationCategory: string
  path: string
}

export const TOOL_SEO_MAP: Record<string, ToolSeoData> = {
  // Document Tools
  "pdf-organizer": {
    id: "pdf-organizer",
    name: "PDF Split & Merge Studio",
    title: "PDF Split & Merge Studio - Reorder, Rotate & Combine PDFs Online",
    description:
      "Visual PDF organizer: reorder pages, rotate orientation, delete pages, extract, and merge multiple PDF documents and images directly in your browser.",
    keywords: [
      "pdf organizer",
      "pdf studio",
      "reorder pdf pages",
      "rotate pdf",
      "visual pdf editor",
      "combine pdfs and images",
      "client-side pdf tool",
    ],
    category: "document",
    applicationCategory: "BusinessApplication",
    path: "/pdf-organizer",
  },
  "image-to-pdf": {
    id: "image-to-pdf",
    name: "Image to PDF Converter",
    title: "Free Image to PDF Converter - Convert JPG, PNG, WEBP to PDF",
    description:
      "Convert multiple images (JPG, PNG, WEBP, GIF, BMP) into a single high-quality PDF document instantly with custom page sizing and reordering.",
    keywords: [
      "image to pdf",
      "jpg to pdf",
      "png to pdf",
      "convert photos to pdf",
      "photo to pdf converter",
      "batch image to pdf",
    ],
    category: "document",
    applicationCategory: "MultimediaApplication",
    path: "/image-to-pdf",
  },
  "pdf-merger": {
    id: "pdf-merger",
    name: "PDF Merger",
    title: "PDF Merger - Combine Multiple PDF Files Online Free",
    description:
      "Merge multiple PDF documents into one seamless file with drag-and-drop ordering. Fast, 100% private, client-side processing with no uploads.",
    keywords: [
      "pdf merger",
      "merge pdf",
      "combine pdf files",
      "join pdf",
      "free pdf joiner",
      "merge pdf documents online",
    ],
    category: "document",
    applicationCategory: "UtilitiesApplication",
    path: "/pdf-merger",
  },
  "pdf-splitter": {
    id: "pdf-splitter",
    name: "PDF Splitter",
    title: "PDF Splitter - Extract Pages & Split PDF Online",
    description:
      "Extract single pages, custom ranges, or split PDF files into separate documents instantly without uploading files to any server.",
    keywords: [
      "pdf splitter",
      "split pdf",
      "extract pdf pages",
      "separate pdf",
      "cut pdf pages",
      "free pdf splitter",
    ],
    category: "document",
    applicationCategory: "UtilitiesApplication",
    path: "/pdf-splitter",
  },
  "pdf-compressor": {
    id: "pdf-compressor",
    name: "PDF Compressor",
    title: "PDF Compressor - Reduce PDF File Size Online Free",
    description:
      "Repack PDF files to remove wasted space without touching image or text quality. Works in your browser, so files are never uploaded.",
    keywords: [
      "pdf compressor",
      "compress pdf",
      "reduce pdf file size",
      "shrink pdf",
      "optimize pdf online",
      "free pdf compressor",
    ],
    category: "document",
    applicationCategory: "UtilitiesApplication",
    path: "/pdf-compressor",
  },
  "pdf-link-editor": {
    id: "pdf-link-editor",
    name: "PDF Link Editor",
    title: "PDF Link Editor - Add Clickable Hyperlinks to PDF Online",
    description:
      "Draw clickable hotspot boxes onto any PDF page and embed external web links or email addresses seamlessly in your browser.",
    keywords: [
      "pdf link editor",
      "add hyperlink to pdf",
      "clickable pdf links",
      "embed url in pdf",
      "pdf hotspot editor",
    ],
    category: "document",
    applicationCategory: "UtilitiesApplication",
    path: "/pdf-link-editor",
  },

  // Media Tools
  "image-converter": {
    id: "image-converter",
    name: "Any Image Converter",
    title: "Any Image Converter - Convert PNG, JPG, WEBP, SVG & GIF Online",
    description:
      "Universal client-side image format converter. Convert PNG, JPG, WEBP, BMP, GIF, and SVG with adjustable quality presets and zero cloud uploads.",
    keywords: [
      "image converter",
      "png to jpg",
      "jpg to webp",
      "webp to png",
      "svg to png",
      "batch image converter",
      "client-side image converter",
    ],
    category: "media",
    applicationCategory: "MultimediaApplication",
    path: "/image-converter",
  },
  "image-compressor": {
    id: "image-compressor",
    name: "Image Size Reducer",
    title: "Image Size Reducer - Compress JPG, PNG & WEBP Online",
    description:
      "Smart client-side image compression tool. Shrink file sizes by up to 90% without visible quality loss for faster websites and smaller storage.",
    keywords: [
      "image compressor",
      "compress images online",
      "reduce photo size",
      "shrink jpg",
      "png compressor",
      "lossless image compression",
    ],
    category: "media",
    applicationCategory: "MultimediaApplication",
    path: "/image-compressor",
  },

  // Generators
  "favicon-generator": {
    id: "favicon-generator",
    name: "Favicon & App Icon Studio",
    title:
      "Favicon & App Icon Studio - Generate favicon.ico, Apple Touch & Manifest",
    description:
      "Create complete modern favicon suites from images, text, or emojis. Generates multi-size favicon.ico, 192x192, 512x512 PNGs, site.webmanifest, and ready-to-use HTML tags.",
    keywords: [
      "favicon generator",
      "app icon generator",
      "favicon.ico generator",
      "apple touch icon maker",
      "web manifest generator",
      "emoji favicon maker",
    ],
    category: "generators",
    applicationCategory: "DesignApplication",
    path: "/favicon-generator",
  },
  "qr-generator": {
    id: "qr-generator",
    name: "QR Generator",
    title: "Free QR Code Generator - Generate High-Resolution QR Codes",
    description:
      "Generate customizable, high-resolution QR codes for websites, plain text, Wi-Fi networks, and contact info. Instant PNG download with no expiration.",
    keywords: [
      "qr code generator",
      "qr maker",
      "create qr code",
      "free qr generator",
      "high resolution qr code",
      "custom qr code maker",
    ],
    category: "generators",
    applicationCategory: "UtilitiesApplication",
    path: "/qr-generator",
  },
  "barcode-generator": {
    id: "barcode-generator",
    name: "Barcode Generator",
    title: "Free Barcode Generator - Create Code128, EAN & UPC Barcodes",
    description:
      "Create standard linear barcodes (Code 128, EAN-13, UPC-A, CODE 39) with custom dimensions and download high-resolution SVGs or PNGs.",
    keywords: [
      "barcode generator",
      "code 128 barcode",
      "ean 13 generator",
      "upc generator",
      "create barcode online",
      "free barcode maker",
    ],
    category: "generators",
    applicationCategory: "UtilitiesApplication",
    path: "/barcode-generator",
  },
  "guid-generator": {
    id: "guid-generator",
    name: "GUID / UUID Generator",
    title: "GUID / UUID Generator - Bulk RFC4122 v4 UUIDs Online",
    description:
      "Generate cryptographically secure random UUID v4 / GUID identifiers in bulk. Choose uppercase, lowercase, hyphens, braces, and instant clipboard copy.",
    keywords: [
      "uuid generator",
      "guid generator",
      "uuid v4 online",
      "bulk uuid generator",
      "random guid maker",
      "rfc4122 uuid",
    ],
    category: "generators",
    applicationCategory: "DeveloperApplication",
    path: "/guid-generator",
  },
  "password-generator": {
    id: "password-generator",
    name: "Password Generator",
    title: "Strong Password Generator - Secure & Cryptographically Random",
    description:
      "Create ultra-secure, cryptographically strong passwords and passphrases with custom length, symbols, numbers, and entropy calculation.",
    keywords: [
      "password generator",
      "strong password maker",
      "random password generator",
      "secure password generator",
      "passphrase generator",
      "password strength checker",
    ],
    category: "generators",
    applicationCategory: "SecurityApplication",
    path: "/password-generator",
  },
  "color-palette-generator": {
    id: "color-palette-generator",
    name: "Color Palette Generator",
    title: "Color Palette Generator - Harmonic Color Schemes & Contrast",
    description:
      "Generate aesthetic color palettes using color theory harmonies (monochromatic, analogous, complementary, triadic) with WCAG contrast ratios and HEX/RGB/HSL export.",
    keywords: [
      "color palette generator",
      "color scheme maker",
      "hex color palette",
      "color theory generator",
      "wcag contrast checker",
      "designer color palette",
    ],
    category: "generators",
    applicationCategory: "DesignApplication",
    path: "/color-palette-generator",
  },
  "blob-generator": {
    id: "blob-generator",
    name: "SVG Blob Generator",
    title: "SVG Blob Generator - Organic Vector Shapes & Gradients",
    description:
      "Design organic, smooth SVG blob shapes with adjustable complexity, randomness, gradient fills, and export clean SVG code or PNG files.",
    keywords: [
      "svg blob generator",
      "organic shape maker",
      "vector blob creator",
      "svg shape generator",
      "gradient blob maker",
    ],
    category: "generators",
    applicationCategory: "DesignApplication",
    path: "/blob-generator",
  },

  // Developer Tools
  "base64-coder": {
    id: "base64-coder",
    name: "Base64 Encoder / Decoder",
    title: "Base64 Encoder & Decoder - Encode & Decode Text Online",
    description:
      "Fast, private Base64 string encoding and decoding with UTF-8 character support, URL-safe mode, formatting options, and live diff preview.",
    keywords: [
      "base64 encoder",
      "base64 decoder",
      "base64 string converter",
      "utf8 base64",
      "url safe base64",
      "decode base64 online",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/base64-coder",
  },
  "hash-generator": {
    id: "hash-generator",
    name: "Hash Generator",
    title: "Hash Generator - SHA-256, SHA-512 & SHA-1 Online",
    description:
      "Generate cryptographic hashes (SHA-256, SHA-512, SHA-1) for any text securely in your browser using the Web Cryptography API.",
    keywords: [
      "hash generator",
      "sha256 generator",
      "sha512 online",
      "sha1 hash",
      "crypto hash generator",
      "checksum calculator",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/hash-generator",
  },
  "json-formatter": {
    id: "json-formatter",
    name: "JSON Formatter & Tree",
    title: "JSON Formatter & Validator - Pretty Print, Minify & Inspect JSON",
    description:
      "Format, validate, minify, and inspect JSON documents with an interactive tree view, syntax error detection, and instant copying.",
    keywords: [
      "json formatter",
      "json validator",
      "pretty print json",
      "json viewer",
      "json tree editor",
      "minify json online",
      "json beautifier",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/json-formatter",
  },

  // Health Tools
  "bmi-calculator": {
    id: "bmi-calculator",
    name: "BMI Calculator",
    title: "BMI Calculator - Free Body Mass Index & Healthy Weight Range",
    description:
      "Calculate your Body Mass Index (BMI) using metric or imperial units. Get instant WHO category classifications, ideal weight target, and health tips.",
    keywords: [
      "bmi calculator",
      "body mass index",
      "healthy weight calculator",
      "bmi chart",
      "calculate bmi online",
      "metric imperial bmi",
    ],
    category: "health",
    applicationCategory: "HealthApplication",
    path: "/bmi-calculator",
  },
  "age-calculator": {
    id: "age-calculator",
    name: "Age Calculator",
    title: "Age Calculator - Exact Chronological Age & Birthday Countdown",
    description:
      "Calculate your precise age in years, months, weeks, days, hours, and minutes with next birthday countdown and interesting life milestones.",
    keywords: [
      "age calculator",
      "calculate age online",
      "exact age in days",
      "next birthday countdown",
      "chronological age calculator",
      "date of birth calculator",
    ],
    category: "health",
    applicationCategory: "HealthApplication",
    path: "/age-calculator",
  },
  "water-intake": {
    id: "water-intake",
    name: "Water Intake Calculator",
    title:
      "Daily Water Intake Calculator - Hydration Target by Weight & Activity",
    description:
      "Calculate your personalized daily hydration requirement based on body weight, climate conditions, and exercise activity levels.",
    keywords: [
      "water intake calculator",
      "daily hydration goal",
      "how much water to drink",
      "hydration calculator",
      "water drinking target",
    ],
    category: "health",
    applicationCategory: "HealthApplication",
    path: "/water-intake",
  },
  "pregnancy-due-date": {
    id: "pregnancy-due-date",
    name: "Pregnancy Due Date Calculator",
    title:
      "Pregnancy Due Date Calculator - Estimated Delivery & Trimester Timeline",
    description:
      "Estimate your baby's due date based on Last Menstrual Period (LMP) or conception date with complete trimester breakdown and weekly milestones.",
    keywords: [
      "pregnancy due date calculator",
      "due date calculator",
      "trimester calculator",
      "baby due date",
      "pregnancy timeline",
      "lmp calculator",
    ],
    category: "health",
    applicationCategory: "HealthApplication",
    path: "/pregnancy-due-date",
  },

  // Added tools
  "pdf-to-images": {
    id: "pdf-to-images",
    name: "PDF to Images",
    title: "PDF to JPG & PNG - Convert PDF Pages to Images",
    description:
      "Turn PDF pages into JPG or PNG images at the sharpness you need. Pick pages, then download them one by one or as a ZIP. Files stay in your browser.",
    keywords: [
      "pdf to jpg",
      "pdf to png",
      "pdf to image",
      "convert pdf to pictures",
      "export pdf pages",
    ],
    category: "document",
    applicationCategory: "MultimediaApplication",
    path: "/pdf-to-images",
  },
  "pdf-sign": {
    id: "pdf-sign",
    name: "Sign PDF",
    title: "Sign PDF Online - Add Your Signature to a PDF",
    description:
      "Draw, type or upload a signature, place it anywhere on a PDF and download the signed copy. Your document never leaves your device.",
    keywords: [
      "sign pdf",
      "add signature to pdf",
      "pdf signature",
      "draw signature",
      "esign pdf free",
    ],
    category: "document",
    applicationCategory: "BusinessApplication",
    path: "/pdf-sign",
  },
  "pdf-page-numbers": {
    id: "pdf-page-numbers",
    name: "Page Numbers & Watermark",
    title: "Add Page Numbers & Watermark to PDF Online",
    description:
      "Number the pages of a PDF or stamp a text watermark across them, with a live preview. Works in your browser with no upload.",
    keywords: [
      "add page numbers to pdf",
      "pdf watermark",
      "number pdf pages",
      "watermark pdf",
      "stamp pdf",
    ],
    category: "document",
    applicationCategory: "UtilitiesApplication",
    path: "/pdf-page-numbers",
  },
  "pdf-protect": {
    id: "pdf-protect",
    name: "Protect PDF",
    title: "Password Protect PDF - Encrypt a PDF Online",
    description:
      "Add a password to a PDF with AES-256 encryption and choose whether readers may print or copy. The file and password stay on your device.",
    keywords: [
      "password protect pdf",
      "encrypt pdf",
      "lock pdf",
      "secure pdf",
      "pdf password",
    ],
    category: "document",
    applicationCategory: "SecurityApplication",
    path: "/pdf-protect",
  },
  "image-resizer": {
    id: "image-resizer",
    name: "Image Resizer & Cropper",
    title: "Image Resizer & Cropper - Resize Photos Online",
    description:
      "Resize and crop images to exact pixel sizes or ready-made sizes for profile photos, posts, stories and banners. Batch friendly and private.",
    keywords: [
      "image resizer",
      "crop image",
      "resize photo",
      "instagram size",
      "change image dimensions",
    ],
    category: "media",
    applicationCategory: "MultimediaApplication",
    path: "/image-resizer",
  },
  "photo-privacy": {
    id: "photo-privacy",
    name: "Photo Privacy Cleaner",
    title: "Photo Metadata Remover - Remove GPS & EXIF Data",
    description:
      "See what your photos reveal, such as location, camera and date, and remove it without losing any picture quality.",
    keywords: [
      "remove exif",
      "photo metadata remover",
      "remove gps from photo",
      "exif viewer",
      "strip metadata",
    ],
    category: "media",
    applicationCategory: "SecurityApplication",
    path: "/photo-privacy",
  },
  "background-remover": {
    id: "background-remover",
    name: "Background Remover",
    title: "Background Remover - Make Image Backgrounds Transparent",
    description:
      "Remove the background from a photo inside your browser and save a transparent PNG or pick a new color. Your photo is never uploaded.",
    keywords: [
      "background remover",
      "remove background",
      "transparent background",
      "cut out image",
      "transparent png",
    ],
    category: "media",
    applicationCategory: "MultimediaApplication",
    path: "/background-remover",
  },
  "image-to-text": {
    id: "image-to-text",
    name: "Image to Text",
    title: "Image to Text (OCR) - Extract Text from Pictures",
    description:
      "Copy text out of photos, scans and screenshots in several languages. Recognition runs in your browser, so images stay private.",
    keywords: [
      "image to text",
      "ocr online",
      "extract text from image",
      "photo to text",
      "screenshot to text",
    ],
    category: "media",
    applicationCategory: "UtilitiesApplication",
    path: "/image-to-text",
  },
  "url-encoder": {
    id: "url-encoder",
    name: "URL Encoder & Decoder",
    title: "URL Encoder & Decoder - Percent-Encode Links Online",
    description:
      "Encode or decode URLs and URL parts, and see every query parameter in a readable list.",
    keywords: [
      "url encoder",
      "url decoder",
      "percent encoding",
      "decode url",
      "query string parser",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/url-encoder",
  },
  "jwt-decoder": {
    id: "jwt-decoder",
    name: "JWT Decoder",
    title: "JWT Decoder - Read JSON Web Tokens Privately",
    description:
      "Decode the header and payload of a JSON Web Token and check when it expires. Tokens are never sent anywhere.",
    keywords: [
      "jwt decoder",
      "decode jwt",
      "json web token",
      "jwt expiry",
      "jwt viewer",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/jwt-decoder",
  },
  "timestamp-converter": {
    id: "timestamp-converter",
    name: "Timestamp Converter",
    title: "Unix Timestamp Converter - Epoch to Date & Back",
    description:
      "Convert Unix timestamps in seconds or milliseconds to readable dates, and dates to timestamps, in your time zone and UTC.",
    keywords: [
      "unix timestamp converter",
      "epoch converter",
      "timestamp to date",
      "date to timestamp",
      "iso 8601",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/timestamp-converter",
  },
  "csv-json": {
    id: "csv-json",
    name: "CSV & JSON Converter",
    title: "CSV to JSON Converter - And JSON to CSV Online",
    description:
      "Convert CSV to JSON and JSON to CSV, with automatic separator detection and support for quoted values.",
    keywords: [
      "csv to json",
      "json to csv",
      "csv converter",
      "tsv to json",
      "convert spreadsheet to json",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/csv-json",
  },
  "regex-tester": {
    id: "regex-tester",
    name: "Regex Tester",
    title: "Regex Tester - Test JavaScript Regular Expressions",
    description:
      "Test JavaScript regular expressions with highlighted matches, capture groups and replacements. Slow patterns are stopped safely.",
    keywords: [
      "regex tester",
      "regular expression tester",
      "javascript regex",
      "regex replace",
      "regex match",
    ],
    category: "developer",
    applicationCategory: "DeveloperApplication",
    path: "/regex-tester",
  },
  "text-compare": {
    id: "text-compare",
    name: "Text Compare",
    title: "Text Compare - Find Differences Between Two Texts",
    description:
      "Compare two texts and see added, removed and changed words. Everything stays in your browser.",
    keywords: [
      "text compare",
      "diff checker",
      "compare text",
      "find differences",
      "text diff",
    ],
    category: "text",
    applicationCategory: "UtilitiesApplication",
    path: "/text-compare",
  },
  "word-counter": {
    id: "word-counter",
    name: "Word Counter",
    title: "Word Counter - Count Words, Characters & Reading Time",
    description:
      "Count words, characters, sentences and paragraphs as you type, with reading time and most used words.",
    keywords: [
      "word counter",
      "character counter",
      "count words",
      "reading time",
      "letter count",
    ],
    category: "text",
    applicationCategory: "UtilitiesApplication",
    path: "/word-counter",
  },
  "case-converter": {
    id: "case-converter",
    name: "Case Converter",
    title: "Case Converter - Upper, Lower, Title & Camel Case",
    description:
      "Change text to uppercase, lowercase, title case, sentence case, camelCase, snake_case and more.",
    keywords: [
      "case converter",
      "uppercase to lowercase",
      "title case",
      "camel case converter",
      "snake case",
    ],
    category: "text",
    applicationCategory: "UtilitiesApplication",
    path: "/case-converter",
  },
  "duplicate-lines": {
    id: "duplicate-lines",
    name: "Duplicate Line Remover",
    title: "Remove Duplicate Lines - Clean & Sort Lists Online",
    description:
      "Remove duplicate and empty lines from a list, ignore capital letters or extra spaces, and sort the result.",
    keywords: [
      "remove duplicate lines",
      "duplicate line remover",
      "clean list",
      "sort lines",
      "remove empty lines",
    ],
    category: "text",
    applicationCategory: "UtilitiesApplication",
    path: "/duplicate-lines",
  },
  "unit-converter": {
    id: "unit-converter",
    name: "Unit Converter",
    title: "Unit Converter - Length, Weight, Temperature & More",
    description:
      "Convert between metric, US and UK units for length, weight, temperature, volume, area, speed, time and data.",
    keywords: [
      "unit converter",
      "cm to inches",
      "kg to lbs",
      "celsius to fahrenheit",
      "metric converter",
    ],
    category: "everyday",
    applicationCategory: "UtilitiesApplication",
    path: "/unit-converter",
  },
  "percentage-calculator": {
    id: "percentage-calculator",
    name: "Percentage Calculator",
    title: "Percentage Calculator - Percent Of, Change & Discount",
    description:
      "Find a percentage of a number, what percent one number is of another, percentage change, and prices after a discount or tax.",
    keywords: [
      "percentage calculator",
      "percent of",
      "percentage change",
      "discount calculator",
      "percent increase",
    ],
    category: "everyday",
    applicationCategory: "UtilitiesApplication",
    path: "/percentage-calculator",
  },
  "date-difference": {
    id: "date-difference",
    name: "Date Difference",
    title: "Date Difference Calculator - Days Between Dates",
    description:
      "Count the days, weeks, months and weekdays between two dates, or add and subtract time from a date.",
    keywords: [
      "days between dates",
      "date difference",
      "date calculator",
      "add days to date",
      "weekday counter",
    ],
    category: "everyday",
    applicationCategory: "UtilitiesApplication",
    path: "/date-difference",
  },
  "calorie-calculator": {
    id: "calorie-calculator",
    name: "Calorie Calculator",
    title: "Daily Calorie Calculator - Maintain, Lose or Gain",
    description:
      "Estimate how many calories you burn and need each day to maintain, lose or gain weight, using the Mifflin-St Jeor formula.",
    keywords: [
      "calorie calculator",
      "daily calories",
      "tdee calculator",
      "maintenance calories",
      "bmr calculator",
    ],
    category: "health",
    applicationCategory: "HealthApplication",
    path: "/calorie-calculator",
  },
}

export function constructMetadata(
  custom: {
    title?: string
    description?: string
    keywords?: string[]
    path?: string
    ogImage?: string
    noIndex?: boolean
  } = {}
): Metadata {
  const url = custom.path ? `${SITE_CONFIG.url}${custom.path}` : SITE_CONFIG.url
  const description = custom.description || SITE_CONFIG.description
  const keywords = custom.keywords
    ? [...custom.keywords, ...SITE_CONFIG.keywords]
    : SITE_CONFIG.keywords
  const ogImage = custom.ogImage || SITE_CONFIG.ogImage

  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title: custom.title || {
      default: SITE_CONFIG.title,
      template: `%s | ${SITE_CONFIG.name}`,
    },
    description,
    keywords,
    authors: [{ name: SITE_CONFIG.author, url: SITE_CONFIG.authorUrl }],
    creator: SITE_CONFIG.author,
    publisher: SITE_CONFIG.name,
    alternates: {
      canonical: url,
    },
    robots: custom.noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    openGraph: {
      type: "website",
      locale: "en_US",
      url,
      siteName: SITE_CONFIG.name,
      title: custom.title || SITE_CONFIG.name,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: custom.title
            ? `${custom.title} - ${SITE_CONFIG.name}`
            : SITE_CONFIG.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: custom.title || SITE_CONFIG.name,
      description,
      creator: SITE_CONFIG.twitterHandle,
      images: [ogImage],
    },
  }
}

export function getToolMetadata(toolId: string): Metadata {
  const tool = TOOL_SEO_MAP[toolId]
  if (!tool) {
    return constructMetadata()
  }

  return constructMetadata({
    title: tool.title,
    description: tool.description,
    keywords: tool.keywords,
    path: tool.path,
  })
}

export function getToolJsonLd(
  toolId: string
): WithContext<SoftwareApplication> | null {
  const tool = TOOL_SEO_MAP[toolId]
  if (!tool) return null

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    headline: tool.title,
    description: tool.description,
    url: `${SITE_CONFIG.url}${tool.path}`,
    applicationCategory: tool.applicationCategory,
    operatingSystem: "All (Web Browser)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: SITE_CONFIG.author,
      url: SITE_CONFIG.authorUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      logo: `${SITE_CONFIG.url}/icon.svg`,
    },
    softwareRequirements: "Requires WebAssembly & Modern JavaScript Support",
    softwareVersion: pkg.version,
    inLanguage: "en-US",
  }
}

export function getToolBreadcrumbJsonLd(
  toolId: string
): WithContext<BreadcrumbList> | null {
  const tool = TOOL_SEO_MAP[toolId]
  if (!tool) return null

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_CONFIG.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: tool.name,
        item: `${SITE_CONFIG.url}${tool.path}`,
      },
    ],
  }
}

export function getWebsiteJsonLd(): WithContext<WebSite> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.description,
    inLanguage: "en-US",
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      logo: `${SITE_CONFIG.url}/icon.svg`,
    },
  }
}
