export interface BrandSlide {
  title: string;
  about: string;
  imgURL: string;
  imgAlt: string;
}

export interface CollectionCardData {
  id: number;
  title: string;
  subtitle: string;
  type: string;
  imgURL: string;
  imgAlt: string;
}

export const brandSlides: BrandSlide[] = [
  {
    title: "Structured Carryalls",
    about: "Everyday bags built for studio and street.",
    imgURL: "/images/brand/bags.jpg",
    imgAlt: "Minimalist studio bags collection",
  },
  {
    title: "Signature Crossbody",
    about: "Refined leather accents with clean geometry.",
    imgURL: "/images/brand/bags2.jpg",
    imgAlt: "Crossbody leather bag",
  },
  {
    title: "Seasonal Event",
    about: "Curated favorites at special release pricing.",
    imgURL: "/images/brand/salesale.jpg",
    imgAlt: "Seasonal sale collection banner",
  },
  {
    title: "Essential Apparel",
    about: "Heavyweight cotton and relaxed silhouettes.",
    imgURL: "/images/brand/cloths.jpg",
    imgAlt: "Essential clothing rack",
  },
  {
    title: "Women's Footwear",
    about: "Balanced comfort with understated polish.",
    imgURL: "/images/brand/shoeswoman.jpeg",
    imgAlt: "Women's footwear showcase",
  },
  {
    title: "Men's Footwear",
    about: "Court classics re-engineered for all-day wear.",
    imgURL: "/images/brand/shoesman.jpg",
    imgAlt: "Men's footwear showcase",
  },
];

export const collectionCards: CollectionCardData[] = [
  {
    id: 101,
    title: "Brand New Shoes",
    subtitle: "Iconic everyday comfort & clean court silhouettes",
    type: "shoes",
    imgURL: "/images/collections/shoes1.jpg",
    imgAlt: "Brand new shoes collection",
  },
  {
    id: 102,
    title: "High Quality T-Shirts",
    subtitle: "Heavyweight combed cotton tees crafted to last",
    type: "t-shirts",
    imgURL: "/images/collections/tshirt.jpg",
    imgAlt: "High quality t-shirts collection",
  },
  {
    id: 103,
    title: "Top Pants and Shirts",
    subtitle: "Tailored layers for effortless daily styling",
    type: "pant-shirts",
    imgURL: "/images/collections/pantshirt.jpg",
    imgAlt: "Top pants and shirts collection",
  },
];

export const categoryLabels: Record<string, string> = {
  "all-items": "All Items",
  shoes: "Shoes",
  "t-shirts": "T-Shirts",
  "pant-shirts": "Pants & Shirts",
  bags: "Bags",
};
