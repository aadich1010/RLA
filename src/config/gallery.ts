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
    title: "M. Javaid Iqbal Qureshi",
    subtitle: "Senior Partner • Advocate",
    category: "Leadership",
    src: "/images/team/javaid-iqbal-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "shahid-iqbal-qureshi",
    title: "M. Shahid Iqbal Qureshi",
    subtitle: "Managing Partner • Advocate",
    category: "Leadership",
    src: "/images/team/shahid-iqbal-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "syed-wasif-naeem-tirmizi",
    title: "Syed Wasif Naeem Tirmizi",
    subtitle: "Advocate High Court",
    category: "Counsel",
    src: "/images/team/syed-wasif-naeem-tirmizi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "saba-shahid-qureshi",
    title: "Miss Saba Shahid Qureshi",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/saba-shahid-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
  {
    id: "waseem-qureshi",
    title: "Waseem Qureshi",
    subtitle: "Advocate",
    category: "Counsel",
    src: "/images/team/waseem-qureshi.jpg",
    objectPosition: "50% 15%",
    aspect: "portrait",
  },
];
