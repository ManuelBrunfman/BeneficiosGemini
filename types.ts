
export interface ScrapedBenefit {
  id: string;
  title: string;
  url: string;
  imageUrl: string;
  category: string;
  province: string;
  city: string;
}

export interface FirestoreUser {
  id: string;
  fields: Record<string, any>;
}

export const CATEGORIES = [
  "Alojamiento",
  "Gastronomía",
  "Excursiones y Actividades",
  "Transporte",
  "Comercio",
  "Servicios"
];

export const PROVINCES = [
  "Buenos Aires",
  "CABA",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
  "Nacional / Todo el país"
];
