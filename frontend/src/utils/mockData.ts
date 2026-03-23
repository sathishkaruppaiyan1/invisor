export const mockProducts = [
  {
    id: '1',
    name: 'Classic White T-Shirt',
    sku: 'TS-001',
    barcode: '123456789',
    price: 25.0,
    stockQuantity: 150,
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=200&q=80',
    rack: { name: 'A-12' }
  },
  {
    id: '2',
    name: 'Slim Fit Blue Jeans',
    sku: 'JN-002',
    barcode: '987654321',
    price: 55.0,
    stockQuantity: 85,
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=200&q=80',
    rack: { name: 'B-04' }
  },
  {
    id: '3',
    name: 'Oversized Hoodie Black',
    sku: 'HD-003',
    barcode: '456789123',
    price: 45.0,
    stockQuantity: 12,
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=200&q=80',
    rack: { name: 'C-01' }
  },
  {
    id: '4',
    name: 'Leather Jacket Brown',
    sku: 'JK-004',
    barcode: '321654987',
    price: 120.0,
    stockQuantity: 5,
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=200&q=80',
    rack: { name: 'D-15' }
  }
];

export const mockOrders = [
  {
    id: '101',
    orderNumber: 'ORD-5432',
    customerName: 'Ayaan Khan',
    totalAmount: 75.0,
    status: 'PENDING',
    source: 'WOOCOMMERCE',
    createdAt: new Date().toISOString()
  },
  {
    id: '102',
    orderNumber: 'ORD-5433',
    customerName: 'Sarah Smith',
    totalAmount: 45.0,
    status: 'SHIPPED',
    source: 'WHATSAPP',
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: '103',
    orderNumber: 'ORD-5434',
    customerName: 'John Doe',
    totalAmount: 120.0,
    status: 'DELIVERED',
    source: 'INSTAGRAM',
    createdAt: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: '104',
    orderNumber: 'ORD-5435',
    customerName: 'Rohan Sharma',
    totalAmount: 25.0,
    status: 'CANCELLED',
    source: 'OFFLINE',
    createdAt: new Date(Date.now() - 259200000).toISOString()
  }
];

export const mockStats = {
  totalSales: 15420.50,
  ordersToday: 24,
  lowStockItems: 15,
  pendingOrders: 8
};
