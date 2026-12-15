export type GalleryCategory = "Tribute" | "Chambers" | "Leadership" | "Counsel";

export interface GalleryPhotoItem {
  id: string;
  title: string;
  subtitle: string;
  category: GalleryCategory;
  src: string;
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
    objectPosition: "50% 50%",
    objectFit: "contain",
    aspect: "landscape",
  },
  {
    id: "chambers-partners-portrait",
    title: "Principal Partners — Rehmat Law Associates",
    subtitle: "Senior & Managing Partners at our Lahore Chambers",
    category: "Chambers",
    src: "/images/hero-partners-uhd.jpg",
    objectPosition: "50% 25%",
    aspect: "landscape",
  },
  {
    id: "chambers-lahore-office",
    title: "Rehmat Law Associates Chambers",
    subtitle: "Advocates & Legal Consultants — Lahore, Pakistan",
    category: "Chambers",
    src: "/images/hero-chambers.jpg",
    objectPosition: "50% 45%",
    aspect: "landscape",
  },
  {
    id: "javaid-iqbal-qureshi",
    title: "Muhammad Javed Iqbal Qureshi",
    subtitle: "Senior Partner • Advocate",
    category: "Leadership",
    src: "/images/team/javaid-iqbal-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "shahid-iqbal-qureshi",
    title: "Muhammad Shahid Iqbal Qureshi",
    subtitle: "Managing Partner • Advocate",
    category: "Leadership",
    src: "/images/team/shahid-iqbal-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "waseem-qureshi",
    title: "Muhammad Waseem Qureshi",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/waseem-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "sajid-saleem",
    title: "Sajid Saleem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/sajid-saleem.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "mudassar-nadeem",
    title: "Mudassar Nadeem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/mudassar-nadeem.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "shabana-nasim",
    title: "Shabana Nasim",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/shabana-nasim.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "sajawal-waseem",
    title: "Sajawal Waseem",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/sajawal-waseem.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "adnan-hameed",
    title: "Adnan Hameed",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/adnan-hameed.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
];
