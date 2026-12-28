export type GalleryCategory = "Tribute" | "Chambers" | "Leadership" | "Counsel";

export interface GalleryPhotoItem {
  id: string;
  title: string;
  subtitle: string;
  category: GalleryCategory;
  src: string;
  width?: number;
  height?: number;
  objectPosition?: string;
  objectFit?: "cover" | "contain";
  aspect?: "landscape" | "portrait";
}

export const GALLERY_CATEGORIES: readonly ("All" | GalleryCategory)[] = [
  "All",
  "Tribute",
  "Chambers",
  "Leadership",
  "Counsel",
] as const;

export const GALLERY_PHOTOS: GalleryPhotoItem[] = [
  {
    id: "in-loving-memory-mother",
    title: "In Loving Memory of Our Beloved Mother",
    subtitle: "May ALLAH Pak grant her the highest rank in Jannat-ul-Firdous. Ameen.",
    category: "Tribute",
    src: "/images/gallery/mother.jpeg",
    width: 1152,
    height: 864,
    objectPosition: "50% 50%",
    objectFit: "contain",
    aspect: "landscape",
  },
  {
    id: "chambers-partners-portrait",
    title: "Principal Partners — Rehmat Law Associates",
    subtitle: "Senior & Managing Partners at our Lahore Chambers",
    category: "Chambers",
    src: "/images/hero-partners-uhd.jpg?v=5.6",
    width: 2560,
    height: 1428,
    objectPosition: "50% 25%",
    aspect: "landscape",
  },
  {
    id: "chambers-lahore-office",
    title: "Rehmat Law Associates Chambers",
    subtitle: "Advocates & Legal Consultants — Lahore, Pakistan",
    category: "Chambers",
    src: "/images/hero-chambers.jpg",
    width: 1376,
    height: 768,
    objectPosition: "50% 45%",
    aspect: "landscape",
  },
  {
    id: "javaid-iqbal-qureshi",
    title: "Muhammad Javed Iqbal Qureshi",
    subtitle: "Senior Partner • Advocate",
    category: "Leadership",
    src: "/images/team/javaid-iqbal-qureshi.jpg",
    width: 1064,
    height: 1280,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "shahid-iqbal-qureshi",
    title: "Muhammad Shahid Iqbal Qureshi",
    subtitle: "Managing Partner • Advocate",
    category: "Leadership",
    src: "/images/team/shahid-iqbal-qureshi.jpg",
    width: 1105,
    height: 1424,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "malik-shahzaib-asghar",
    title: "Malik Shahzaib Asghar",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/malik-shahzaib-asghar.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "waseem-qureshi",
    title: "Muhammad Waseem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/waseem-qureshi.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "sajid-saleem",
    title: "Sajid Saleem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/sajid-saleem.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "mudassar-nadeem",
    title: "Mudassar Nadeem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/mudassar-nadeem.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "shabana-nasim",
    title: "Shabana Nasim",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/shabana-nasim.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "sajawal-waseem",
    title: "Sajawal Ali Waseem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/sajawal-waseem.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "adnan-hameed",
    title: "Adnan Hameed",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/adnan-hameed.jpg",
    width: 864,
    height: 1152,
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
];
