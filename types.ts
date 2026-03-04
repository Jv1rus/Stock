
export interface Supplier {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  supplierId: string;
  quantity: number;
  price: number;
  lowStockThreshold: number;
}

export enum OrderStatus {
  Pending = 'Pending',
  Completed = 'Completed',
  Cancelled = 'Cancelled'
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  items: OrderItem[];
  totalPrice: number;
  orderDate: string; // ISO string format
  status: OrderStatus;
}

export enum PurchaseOrderStatus {
  Pending = 'Pending',
  Shipped = 'Shipped',
  Completed = 'Completed',
  Cancelled = 'Cancelled'
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  orderDate: string; // ISO string
  expectedDeliveryDate: string; // ISO string
  status: PurchaseOrderStatus;
}


export type View = 'dashboard' | 'products' | 'sales' | 'purchases' | 'reports';