

import React, { useState, useMemo, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ProductManagement } from './components/ProductManagement';
import { SalesManagement } from './components/OrderManagement';
import { PurchaseOrderManagement } from './components/PurchaseOrderManagement';
import { ReportGenerator } from './components/ReportGenerator';

// Fix: `OrderStatus` is used as a value (e.g., `OrderStatus.Completed`), so it must be imported as a value, not a type.
import { OrderStatus } from './types';
import type { Product, Category, Supplier, Order, PurchaseOrder, View, PurchaseOrderStatus, OrderItem } from './types';
import { OgaStockIcon, SunIcon, MoonIcon, LogoutIcon } from './components/icons';
import { Auth, handleLogout } from './components/Auth';
import { auth } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useFirestoreCollection } from './hooks/useFirestoreCollections';
import { orderBy, writeBatch, doc, collection } from 'firebase/firestore';
import { db } from './firebase';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<View>('dashboard');

  const { data: products, addDocument: addProduct, updateDocument: updateProduct, deleteDocument: deleteProduct, deleteMultipleDocuments: deleteMultipleProducts } = useFirestoreCollection<Product>('products');
  const { data: categories, addDocument: addCategory } = useFirestoreCollection<Category>('categories');
  const { data: suppliers, addDocument: addSupplier } = useFirestoreCollection<Supplier>('suppliers');
  const { data: orders, addDocument: addOrder, updateDocument: updateOrder } = useFirestoreCollection<Order>('orders', [orderBy('orderDate', 'desc')]);
  const { data: purchaseOrders, addDocument: addPurchaseOrder, updateDocument: updatePurchaseOrder } = useFirestoreCollection<PurchaseOrder>('purchaseOrders', [orderBy('orderDate', 'desc')]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('theme');
    return (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) ? 'dark' : 'light';
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const lowStockProducts = useMemo(() =>
    products.filter(p => p.quantity <= p.lowStockThreshold),
    [products]
  );

  const handleAddProduct = (product: Omit<Product, 'id'>) => {
    addProduct(product);
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    updateProduct(updatedProduct.id, updatedProduct);
  };

  const handleDeleteProduct = (productId: string) => {
    deleteProduct(productId);
  };

  const handleDeleteMultipleProducts = (productIds: string[]) => {
    if (window.confirm(`Are you sure you want to delete ${productIds.length} products? This action cannot be undone.`)) {
      deleteMultipleProducts(productIds);
    }
  };

  const handleUpdateOrder = async (updatedOrder: Order) => {
    if (!user) return;
    const batch = writeBatch(db);
    const orderRef = doc(db, `users/${user.uid}/orders`, updatedOrder.id);
    const orderData = { ...updatedOrder };
    delete (orderData as any).id;
    batch.update(orderRef, orderData);
    await batch.commit();
  };

  const handleCreateOrder = async (orderData: { items: OrderItem[]; customerName: string }) => {
    for (const item of orderData.items) {
      const product = products.find(p => p.id === item.productId);
      if (!product) {
        alert('Error: Product not found.');
        return;
      }
      if (product.quantity < item.quantity) {
        alert(`Error: Not enough stock for ${product.name}. Only ${product.quantity} available.`);
        return;
      }
    }

    const lastOrderNumber = orders.length > 0
      ? Math.max(...orders.map(o => parseInt(o.orderNumber.split('-')[1], 10)))
      : 0;
    const newOrderNumber = `ORD-${(lastOrderNumber + 1).toString().padStart(3, '0')}`;

    const totalPrice = orderData.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);

    const newOrder: Omit<Order, 'id'> = {
      orderNumber: newOrderNumber,
      customerName: orderData.customerName,
      items: orderData.items.map(item => ({ productId: item.productId, quantity: item.quantity, unitPrice: item.unitPrice })),
      totalPrice: totalPrice,
      orderDate: new Date().toISOString(),
      status: OrderStatus.Completed,
    };

    // Note: In real app, write order & update product stocks should happen in a single Firestore Transaction
    if (!user) return;
    const batch = writeBatch(db);

    for (const item of orderData.items) {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        const productRef = doc(db, `users/${user.uid}/products`, product.id);
        batch.update(productRef, { quantity: product.quantity - item.quantity });
      }
    }

    const newOrderRef = doc(collection(db, `users/${user.uid}/orders`));
    batch.set(newOrderRef, newOrder);

    try {
      await batch.commit();
    } catch (error) {
      console.error("Error creating order atomically:", error);
      alert("Failed to create order");
    }
  };

  const handleUpdateMultipleOrders = async (orderIds: string[], status: OrderStatus) => {
    if (!user) return;
    const batch = writeBatch(db);
    orderIds.forEach(id => {
      const orderRef = doc(db, `users/${user.uid}/orders`, id);
      batch.update(orderRef, { status });
    });
    await batch.commit();
  };

  const handleAddPurchaseOrder = (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => {
    const lastPONumber = purchaseOrders.length > 0
      ? Math.max(...purchaseOrders.map(o => parseInt(o.poNumber.split('-')[1], 10)))
      : 0;
    const newPONumber = `PO-${(lastPONumber + 1).toString().padStart(3, '0')}`;
    const newPO: Omit<PurchaseOrder, 'id'> = { ...po, poNumber: newPONumber };
    addPurchaseOrder(newPO);
  };

  const handleUpdatePurchaseOrder = async (updatedPO: PurchaseOrder) => {
    if (!user) return;
    const originalPO = purchaseOrders.find(po => po.id === updatedPO.id);
    const batch = writeBatch(db);

    if (originalPO && originalPO.status !== 'Completed' && updatedPO.status === 'Completed') {
      const product = products.find(p => p.id === updatedPO.productId);
      if (product) {
        const productRef = doc(db, `users/${user.uid}/products`, product.id);
        batch.update(productRef, { quantity: product.quantity + updatedPO.quantity });
      }
    } else if (originalPO && originalPO.status === 'Completed' && updatedPO.status !== 'Completed') {
      const product = products.find(p => p.id === updatedPO.productId);
      if (product) {
        const productRef = doc(db, `users/${user.uid}/products`, product.id);
        batch.update(productRef, { quantity: product.quantity - updatedPO.quantity });
      }
    }

    const poRef = doc(db, `users/${user.uid}/purchaseOrders`, updatedPO.id);
    const poData = { ...updatedPO };
    delete (poData as any).id;
    batch.update(poRef, poData);

    await batch.commit();
  };

  const handleUpdateMultiplePurchaseOrders = async (poIds: string[], status: PurchaseOrderStatus) => {
    if (!user) return;
    const batch = writeBatch(db);

    for (const po of purchaseOrders) {
      if (!poIds.includes(po.id) || po.status === status) {
        continue;
      }

      const wasCompleted = po.status === 'Completed';
      const isNowCompleted = status === 'Completed';

      if (wasCompleted && !isNowCompleted) {
        const p = products.find(prod => prod.id === po.productId);
        if (p) {
          const productRef = doc(db, `users/${user.uid}/products`, p.id);
          batch.update(productRef, { quantity: p.quantity - po.quantity });
        }
      } else if (!wasCompleted && isNowCompleted) {
        const p = products.find(prod => prod.id === po.productId);
        if (p) {
          const productRef = doc(db, `users/${user.uid}/products`, p.id);
          batch.update(productRef, { quantity: p.quantity + po.quantity });
        }
      }

      const poRef = doc(db, `users/${user.uid}/purchaseOrders`, po.id);
      batch.update(poRef, { status });
    }
    await batch.commit();
  };


  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard
          products={products}
          categories={categories}
          orders={orders}
          lowStockProducts={lowStockProducts}
        />;
      case 'products':
        return <ProductManagement
          products={products}
          categories={categories}
          suppliers={suppliers}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onDeleteMultipleProducts={handleDeleteMultipleProducts}
          onAddCategory={addCategory}
          onAddSupplier={addSupplier}
        />;
      case 'sales':
        return <SalesManagement
          orders={orders}
          products={products}
          onUpdateOrder={handleUpdateOrder}
          onUpdateMultipleOrders={handleUpdateMultipleOrders}
          onCreateOrder={handleCreateOrder}
        />;
      case 'purchases':
        return <PurchaseOrderManagement
          purchaseOrders={purchaseOrders}
          products={products}
          suppliers={suppliers}
          onAddPurchaseOrder={handleAddPurchaseOrder}
          onUpdatePurchaseOrder={handleUpdatePurchaseOrder}
          onUpdateMultiplePurchaseOrders={handleUpdateMultiplePurchaseOrders}
          onAddSupplier={addSupplier}
        />;
      case 'reports':
        return <ReportGenerator
          products={products}
          orders={orders}
          purchaseOrders={purchaseOrders}
          suppliers={suppliers}
          categories={categories}
        />;
      default:
        return <Dashboard products={products} categories={categories} orders={orders} lowStockProducts={lowStockProducts} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="flex h-screen bg-base-200 dark:bg-gray-900 font-sans text-gray-800">
      <Sidebar activeView={activeView} setActiveView={setActiveView} lowStockCount={lowStockProducts.length} />
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="relative bg-white dark:bg-gray-800 shadow-md p-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-4">
            {/* Left side, possibly breadcrumbs or user info */}
            <span className="text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">{user.email}</span>
          </div>
          <h1 className="absolute left-1/2 transform -translate-x-1/2 text-2xl font-bold text-gray-800 dark:text-gray-100">OgaStock</h1>

          <div className="flex items-center space-x-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-neutral hover:bg-base-200 dark:text-gray-300 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent dark:focus:ring-offset-gray-800"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <MoonIcon className="w-6 h-6" /> : <SunIcon className="w-6 h-6" />}
            </button>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 flex items-center"
            >
              <LogoutIcon className="w-5 h-5" />
            </button>
          </div>
        </header>
        <div className="flex-1 p-6 overflow-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;