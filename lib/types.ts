export interface ProductDTO {
  id: number;
  slug: string;
  title: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  sizes: string;
  stock: number;
  featured: boolean;
  avgRating?: number;
  reviewCount?: number;
}

export interface CartItemDTO {
  id: number; // productId
  title: string;
  category: string;
  price: number;
  imageUrl: string;
  size: string;
  quantity: number;
}

export interface AuthUserDTO {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
}

export interface AddressDTO {
  id: number;
  label: string;
  fullName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
}

export interface ReviewDTO {
  id: number;
  productId: number;
  userId: number;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface OrderItemDTO {
  id: number;
  productId: number;
  title: string;
  price: number;
  size: string;
  quantity: number;
  imageUrl: string;
}

export interface OrderDTO {
  id: number;
  userId?: number;
  customerEmail?: string;
  customerName?: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  couponCode: string | null;
  totalAmount: number;
  paymentMethod: string;
  currency: string;
  shippingName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostal: string;
  shippingCountry: string;
  createdAt: string;
  items: OrderItemDTO[];
}
