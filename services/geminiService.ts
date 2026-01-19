
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ScrapedBenefit, CATEGORIES, PROVINCES } from "../types";

const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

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

      for (const [cityName, provName] of Object.entries(cityMap)) {
         if (tLower.includes(cityName)) {
            city = cityName.charAt(0).toUpperCase() + cityName.slice(1);
            province = provName;
            break;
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

export const analyzeBenefits = async (input: { text?: string; imageBase64?: string; url?: string }): Promise<ScrapedBenefit[]> => {
  if (input.text && (input.text.trim().startsWith("<") || input.text.includes("class="))) {
     const localResults = parseHtmlLocally(input.text);
     if (localResults.length > 0) return localResults;
  }

  const modelId = "gemini-3-flash-preview";
  const parts: any[] = [];
  const config: any = {
    responseMimeType: "application/json",
    responseSchema: scraperSchema,
  };

  if (input.imageBase64) {
    parts.push({ inlineData: { mimeType: 'image/png', data: input.imageBase64.split(',')[1] || input.imageBase64 } });
  }

  let promptText = "";
  if (input.url) {
    config.tools = [{ googleSearch: {} }];
    promptText = `Access this URL: ${input.url}. Extract benefits listing title, image, city, and province.`;
  } else if (input.text) {
    promptText = `Analyze and extract benefits from: ${input.text}`;
  } else {
    promptText = "Extract benefits from this image.";
  }

  parts.push({ text: promptText });

  const response = await genAI.models.generateContent({
    model: modelId,
    contents: { role: "user", parts: parts },
    config: {
      ...config,
      systemInstruction: "You are a professional web scraper. Extract benefits into the specified JSON format. If no specific city is found, use the name of the province for the city field. For example, if it's 'Tucumán', the city should be 'Tucumán' and province 'Tucumán'."
    }
  });

  const parsed = JSON.parse(response.text || '{"benefits":[]}');
  return parsed.benefits || [];
};
