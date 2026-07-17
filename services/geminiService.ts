
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ScrapedBenefit, CATEGORIES, PROVINCES } from "../types";
import laBancariaHtml from "../_labancaria.html?raw";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const modelId = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const scraperSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    benefits: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Unique ID. Format: domain/path" },
          title: { type: Type.STRING, description: "Benefit Title." },
          url: { type: Type.STRING, description: "Full URL to benefit" },
          imageUrl: { type: Type.STRING, description: "Image URL." },
          category: { type: Type.STRING, enum: CATEGORIES },
          province: { type: Type.STRING, enum: PROVINCES },
          city: { type: Type.STRING, description: "Specific city if mentioned (e.g., Villa Gesell). Defaults to province name." }
        },
        required: ["id", "title", "url", "imageUrl", "category", "province", "city"]
      }
    }
  },
  required: ["benefits"]
};

const TURISMO_BANCARIA_INSTAGRAM_HOST = "instagram.com";
const TURISMO_BANCARIA_INSTAGRAM_PATH = "turismobancaria";
const LA_BANCARIA_HOST = "labancaria.org";
const LA_BANCARIA_BENEFITS_PATH = "/beneficios";

const usesLaBancariaSnapshot = (url?: string): boolean => {
  if (!url) return false;

  try {
    const parsedUrl = new URL(url);
    const host = parsedUrl.hostname.replace(/^www\./, "").toLowerCase();
    const firstPathSegment = parsedUrl.pathname.split("/").filter(Boolean)[0]?.toLowerCase();
    const normalizedPath = parsedUrl.pathname.replace(/\/+$/, "").toLowerCase();

    return (
      (host === TURISMO_BANCARIA_INSTAGRAM_HOST && firstPathSegment === TURISMO_BANCARIA_INSTAGRAM_PATH) ||
      (host === LA_BANCARIA_HOST && (
        normalizedPath === LA_BANCARIA_BENEFITS_PATH ||
        normalizedPath.startsWith(`${LA_BANCARIA_BENEFITS_PATH}/`)
      ))
    );
  } catch {
    const normalizedUrl = url.toLowerCase();
    return (
      normalizedUrl.includes("instagram.com/turismobancaria") ||
      normalizedUrl.includes("labancaria.org/beneficios")
    );
  }
};

const benefitLocationOverrides: Record<string, { province: string; city: string }> = {
  "apart-hotel-soltigua": { province: "Mendoza", city: "Mendoza" },
};

const cityMap: Record<string, string> = {
  "mar del plata": "Buenos Aires",
  "villa gesell": "Buenos Aires",
  "tigre": "Buenos Aires",
  "san pedro": "Buenos Aires",
  "chascomús": "Buenos Aires",
  "tapalqué": "Buenos Aires",
  "exaltación de la cruz": "Buenos Aires",
  "pinamar": "Buenos Aires",
  "chapadmalal": "Buenos Aires",
  "tandil": "Buenos Aires",
  "bahía blanca": "Buenos Aires",
  "la plata": "Buenos Aires",
  "mar azul": "Buenos Aires",
  "bariloche": "Río Negro",
  "las grutas": "Río Negro",
  "ushuaia": "Tierra del Fuego",
  "villa carlos paz": "Córdoba",
  "carlos paz": "Córdoba",
  "villa general belgrano": "Córdoba",
  "cosquín": "Córdoba",
  "merlo": "San Luis",
  "iguazú": "Misiones",
  "posadas": "Misiones",
  "calafate": "Santa Cruz",
  "concepción del uruguay": "Entre Ríos",
  "federación": "Entre Ríos",
  "colón": "Entre Ríos",
  "san josé": "Entre Ríos",
  "villa elisa": "Entre Ríos",
  "gualeguaychú": "Entre Ríos",
  "san rafael": "Mendoza",
  "malargüe": "Mendoza",
  "mendoza": "Mendoza",
  "termas de río hondo": "Santiago del Estero",
  "rio hondo": "Santiago del Estero",
  "santiago del estero": "Santiago del Estero",
  "cafayate": "Salta",
  "salta": "Salta",
  "tafí del valle": "Tucumán",
  "esquel": "Chubut",
  "puerto madryn": "Chubut",
  "lago puelo": "Chubut",
  "rosario": "Santa Fe",
  "esquina": "Corrientes",
  "villa la angostura": "Neuquén",
  "neuquén": "Neuquén",
  "la rioja": "La Rioja",
  "olta": "La Rioja"
};

const parseHtmlLocally = (htmlString: string): ScrapedBenefit[] => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, "text/html");
  let items = Array.from(doc.querySelectorAll('.portfolio-items .element, .portfolio-wrap .element'));
  if (items.length === 0) items = Array.from(doc.querySelectorAll('.element, .work-item'));
  
  const results: ScrapedBenefit[] = [];

  items.forEach(item => {
    try {
      let titleEl = item.querySelector('h3');
      let title = titleEl?.textContent?.trim() || "";
      const links = Array.from(item.querySelectorAll('a'));
      let linkEl = links.find(a => a.getAttribute('href')?.includes('/beneficios/')) || links[0];
      const rawHref = linkEl?.getAttribute('href') || "";
      if (!title && rawHref) {
         const slug = rawHref.split('/').filter(Boolean).pop();
         if (slug) title = slug.replace(/-/g, ' ').toUpperCase();
      }
      if (!title && !rawHref) return;

      const fullUrl = rawHref.startsWith('http') ? rawHref : `https://labancaria.org${rawHref}`;
      const id = fullUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
      const imgEl = item.querySelector('img');
      let imageUrl = imgEl?.getAttribute('src') || imgEl?.getAttribute('data-src') || "";
      
      const catData = (item.getAttribute('data-project-cat') || item.className || "").toLowerCase();
      let category = "Servicios";
      if (catData.includes('hoteles') || catData.includes('alojamiento')) category = "Alojamiento";
      else if (catData.includes('gastronomia') || catData.includes('restaurantes')) category = "Gastronomía";
      else if (catData.includes('transporte')) category = "Transporte";
      else if (
        catData.includes('excursiones') ||
        catData.includes('actividades') ||
        catData.includes('turismo') ||
        catData.includes('balnearios') ||
        catData.includes('deportes') ||
        catData.includes('parques-recreativos')
      ) category = "Excursiones y Actividades";
      else if (catData.includes('comercio')) category = "Comercio";

      let province = "Nacional / Todo el país";
      let city = "";
      const tLower = title.toLowerCase();
      const benefitSlug = rawHref.split('/').filter(Boolean).pop()?.toLowerCase() || "";
      const locationOverride = benefitLocationOverrides[benefitSlug];

      if (locationOverride) {
        province = locationOverride.province;
        city = locationOverride.city;
      } else {
        for (const [cityName, provName] of Object.entries(cityMap)) {
          if (tLower.includes(cityName)) {
            city = cityName.charAt(0).toUpperCase() + cityName.slice(1);
            province = provName;
            break;
          }
        }
      }

      if (!city) {
        for (const p of PROVINCES) {
          if (tLower.includes(p.toLowerCase())) {
            province = p;
            break;
          }
        }
        // Si no se encontró ciudad, poner la provincia como nombre de ciudad por defecto
        city = province;
      }

      results.push({ id, title, url: fullUrl, imageUrl, category, province, city });
    } catch (e) { console.warn(e); }
  });
  return results;
};

const parseBenefitsJson = (text?: string): ScrapedBenefit[] => {
  if (!text) return [];
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const jsonText = cleaned.startsWith("{")
    ? cleaned
    : cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1);
  const parsed = JSON.parse(jsonText || '{"benefits":[]}');
  return parsed.benefits || [];
};

export const analyzeBenefits = async (input: { text?: string; imageBase64?: string; url?: string }): Promise<ScrapedBenefit[]> => {
  if (usesLaBancariaSnapshot(input.url)) {
    const localResults = parseHtmlLocally(laBancariaHtml);
    if (localResults.length > 0) {
      const requestedPath = input.url
        ? new URL(input.url).pathname.replace(/\/+$/, "").toLowerCase()
        : "";

      if (requestedPath && requestedPath !== LA_BANCARIA_BENEFITS_PATH) {
        return localResults.filter((benefit) => {
          const benefitPath = new URL(benefit.url).pathname.replace(/\/+$/, "").toLowerCase();
          return benefitPath === requestedPath;
        });
      }

      return localResults;
    }
  }

  if (input.text && (input.text.trim().startsWith("<") || input.text.includes("class="))) {
     const localResults = parseHtmlLocally(input.text);
     if (localResults.length > 0) return localResults;
  }

  const parts: any[] = [];
  const usesTool = Boolean(input.url);
  const config: any = usesTool
    ? {}
    : {
        responseMimeType: "application/json",
        responseSchema: scraperSchema,
      };

  if (input.imageBase64) {
    parts.push({ inlineData: { mimeType: 'image/png', data: input.imageBase64.split(',')[1] || input.imageBase64 } });
  }

  let promptText = "";
  if (input.url) {
    config.tools = [{ googleSearch: {} }];
    promptText = `Access this URL: ${input.url}. Extract benefits listing title, image, city, and province. Return only valid JSON with this exact shape: {"benefits":[{"id":"domain/path","title":"Benefit Title","url":"Full URL","imageUrl":"Image URL","category":"Alojamiento|GastronomÃ­a|Excursiones y Actividades|Transporte|Comercio|Servicios","province":"Province","city":"City"}]}`;
  } else if (input.text) {
    promptText = `Analyze and extract benefits from: ${input.text}`;
  } else {
    promptText = "Extract benefits from this image.";
  }

  parts.push({ text: promptText });

  try {
    const response = await genAI.models.generateContent({
    model: modelId,
    contents: { role: "user", parts: parts },
    config: {
      ...config,
      systemInstruction: "You are a professional web scraper. Extract benefits into the specified JSON format. If no specific city is found, use the name of the province for the city field. For example, if it's 'Tucumán', the city should be 'Tucumán' and province 'Tucumán'."
    }
  });

    return parseBenefitsJson(response.text);
  } catch (err: any) {
    const rawMessage = err?.message || String(err);
    if (rawMessage.includes('"code":429') || rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("quota")) {
      throw new Error(
        `Se agoto la cuota de Gemini para este proyecto/API key usando el modelo ${modelId}. Espera a que se reinicie el limite, activa billing o cambia GEMINI_MODEL en .env.local por otro modelo con cuota disponible.`
      );
    }
    throw err;
  }
};
