import React, { useState, useMemo } from 'react';
import type { Order, Product, PurchaseOrder, Supplier, Category } from '../types';
import { OrderStatus, PurchaseOrderStatus } from '../types';
import { DownloadIcon } from './icons';
import { exportToPDF } from '../utils/pdfExport';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ReportGeneratorProps {
    products: Product[];
    orders: Order[];
    purchaseOrders: PurchaseOrder[];
    suppliers: Supplier[];
    categories: Category[];
}

export const ReportGenerator: React.FC<ReportGeneratorProps> = ({ products, orders, purchaseOrders, suppliers, categories }) => {
    const [reportType, setReportType] = useState<'sales' | 'inventory' | 'purchases' | 'salesByCategory' | 'lowStock'>('sales');
    const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
    const [selectedProductId, setSelectedProductId] = useState<string>('');
    const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
    const [exportOrientation, setExportOrientation] = useState<'portrait' | 'landscape'>('portrait');

    const handleResetFilters = () => {
        setDateRange({ start: '', end: '' });
        setSelectedProductId('');
        setSelectedSupplierId('');
        setSelectedCategoryId('');
    };

    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            const orderDate = new Date(order.orderDate);
            const startDate = dateRange.start ? new Date(dateRange.start) : null;
            const endDate = dateRange.end ? new Date(dateRange.end) : null;

            if (startDate && orderDate < startDate) return false;
            if (endDate) {
                endDate.setHours(23, 59, 59, 999);
                if (orderDate > endDate) return false;
            }
            if (selectedProductId && !order.items.some(item => item.productId === selectedProductId)) return false;
            if (selectedCategoryId) {
                const categoryProductIds = products.filter(p => p.categoryId === selectedCategoryId).map(p => p.id);
                if (!order.items.some(item => categoryProductIds.includes(item.productId))) return false;
            }
            return true;
        });
    }, [orders, products, dateRange, selectedProductId, selectedCategoryId]);

    const filteredPurchaseOrders = useMemo(() => {
        return purchaseOrders.filter(po => {
            const orderDate = new Date(po.orderDate);
            const startDate = dateRange.start ? new Date(dateRange.start) : null;
            const endDate = dateRange.end ? new Date(dateRange.end) : null;

            if (startDate && orderDate < startDate) return false;
            if (endDate) {
                endDate.setHours(23, 59, 59, 999);
                if (orderDate > endDate) return false;
            }
            if (selectedProductId && po.productId !== selectedProductId) return false;
            if (selectedSupplierId && po.supplierId !== selectedSupplierId) return false;
            return true;
        });
    }, [purchaseOrders, dateRange, selectedProductId, selectedSupplierId]);

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            if (selectedProductId && p.id !== selectedProductId) return false;
            if (selectedSupplierId && p.supplierId !== selectedSupplierId) return false;
            if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
            return true;
        });
    }, [products, selectedProductId, selectedSupplierId, selectedCategoryId]);

    const allSalesReportData = useMemo(() => {
        const completedOrders = filteredOrders.filter(o => o.status === OrderStatus.Completed);
        const totalSales = completedOrders.reduce((sum, order) => sum + order.totalPrice, 0);
        const totalOrders = completedOrders.length;
        const totalItemsSold = completedOrders.reduce((sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);
        return { totalSales, totalOrders, totalItemsSold, orders: completedOrders };
    }, [filteredOrders]);

    const salesByProduct = useMemo(() => {
        const productSales: Record<string, { totalQuantitySold: number, totalRevenue: number }> = {};
        allSalesReportData.orders.forEach(order => {
            order.items.forEach(item => {
                if (!productSales[item.productId]) {
                    productSales[item.productId] = { totalQuantitySold: 0, totalRevenue: 0 };
                }
                productSales[item.productId].totalQuantitySold += item.quantity;
                productSales[item.productId].totalRevenue += item.unitPrice * item.quantity;
            });
        });

        return Object.entries(productSales).map(([productId, salesData]) => {
            const product = products.find(p => p.id === productId);
            return { productId, productName: product?.name || 'N/A', sku: product?.sku || 'N/A', ...salesData };
        }).sort((a, b) => b.totalRevenue - a.totalRevenue);
    }, [allSalesReportData.orders, products]);

    const salesByCategory = useMemo(() => {
        const categorySales: Record<string, { name: string, revenue: number, itemsSold: number }> = {};
        allSalesReportData.orders.forEach(order => {
            order.items.forEach(item => {
                const product = products.find(p => p.id === item.productId);
                if (!product) return;
                const category = categories.find(c => c.id === product.categoryId);
                if (!category) return;
                if (!categorySales[category.id]) {
                    categorySales[category.id] = { name: category.name, revenue: 0, itemsSold: 0 };
                }
                categorySales[category.id].revenue += item.unitPrice * item.quantity;
                categorySales[category.id].itemsSold += item.quantity;
            });
        });
        return Object.values(categorySales).sort((a, b) => b.revenue - a.revenue);
    }, [allSalesReportData.orders, products, categories]);

    const lowStockReportData = useMemo(() => {
        return filteredProducts.filter(p => p.quantity <= p.lowStockThreshold);
    }, [filteredProducts]);

    const allPurchaseReportData = useMemo(() => {
        const totalPurchaseValue = filteredPurchaseOrders.reduce((sum, po) => sum + po.totalPrice, 0);
        const pendingPOs = filteredPurchaseOrders.filter(po => po.status === PurchaseOrderStatus.Pending).length;
        const shippedPOs = filteredPurchaseOrders.filter(po => po.status === PurchaseOrderStatus.Shipped).length;
        const completedPOs = filteredPurchaseOrders.filter(po => po.status === PurchaseOrderStatus.Completed).length;
        return { totalPurchaseValue, pendingPOs, shippedPOs, completedPOs, orders: filteredPurchaseOrders };
    }, [filteredPurchaseOrders]);

    const getProductName = (id: string) => products.find(p => p.id === id)?.name || 'N/A';
    const getSupplierName = (id: string) => suppliers.find(s => s.id === id)?.name || 'N/A';
    const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'N/A';

    const handleExport = () => {
        let filename: string;
        let dataToExport: any[] = [];

        switch (reportType) {
            case 'sales':
                filename = `sales_report_${new Date().toISOString().split('T')[0]}.pdf`;
                dataToExport = salesByProduct.map(item => ({
                    'Product Name': item.productName, 'SKU': item.sku, 'Quantity Sold': item.totalQuantitySold, 'Total Revenue': item.totalRevenue.toFixed(2),
                }));
                break;
            case 'purchases':
                filename = `purchases_report_${new Date().toISOString().split('T')[0]}.pdf`;
                dataToExport = allPurchaseReportData.orders.map(po => ({
                    'PO Number': po.poNumber, 'Supplier': getSupplierName(po.supplierId), 'Product': getProductName(po.productId), 'Quantity': po.quantity,
                    'Total Price': po.totalPrice.toFixed(2), 'Order Date': new Date(po.orderDate).toLocaleDateString(),
                    'Expected Delivery': new Date(po.expectedDeliveryDate).toLocaleDateString(), 'Status': po.status,
                }));
                break;
            case 'inventory':
                filename = `inventory_report_${new Date().toISOString().split('T')[0]}.pdf`;
                dataToExport = filteredProducts.map(p => ({
                    SKU: p.sku, Name: p.name, Category: getCategoryName(p.categoryId), Supplier: getSupplierName(p.supplierId), Quantity: p.quantity,
                    Price: p.price.toFixed(2), 'Low Stock Threshold': p.lowStockThreshold, Status: p.quantity <= p.lowStockThreshold ? 'Low Stock' : 'In Stock'
                }));
                break;
            case 'salesByCategory':
                filename = `sales_by_category_${new Date().toISOString().split('T')[0]}.pdf`;
                dataToExport = salesByCategory.map(cat => ({ 'Category': cat.name, 'Total Revenue': cat.revenue.toFixed(2), 'Items Sold': cat.itemsSold }));
                break;
            case 'lowStock':
                filename = `low_stock_report_${new Date().toISOString().split('T')[0]}.pdf`;
                dataToExport = lowStockReportData.map(p => ({
                    SKU: p.sku, Name: p.name, Category: getCategoryName(p.categoryId), Supplier: getSupplierName(p.supplierId),
                    'Quantity Remaining': p.quantity, 'Threshold': p.lowStockThreshold,
                }));
                break;
        }
        exportToPDF(dataToExport, filename, 'Report', { orientation: exportOrientation });
    };

    const getPurchaseStatusBadge = (status: PurchaseOrderStatus) => {
        switch (status) {
            case PurchaseOrderStatus.Completed: return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            case PurchaseOrderStatus.Pending: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case PurchaseOrderStatus.Shipped: return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case PurchaseOrderStatus.Cancelled: return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const renderReport = () => {
        if (reportType === 'sales') {
            return (
                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Overall Sales Performance</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Total Sales</p><p className="text-2xl font-bold text-gray-900 dark:text-white">₦{allSalesReportData.totalSales.toFixed(2)}</p></div>
                            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Completed Orders</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{allSalesReportData.totalOrders}</p></div>
                            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Items Sold</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{allSalesReportData.totalItemsSold}</p></div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Top 10 Products by Revenue</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={salesByProduct.slice(0, 10)} margin={{ top: 20, right: 20, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                <XAxis dataKey="productName" tick={{ fill: '#9ca3af' }} />
                                <YAxis tick={{ fill: '#9ca3af' }} />
                                <Tooltip wrapperClassName="!bg-white dark:!bg-gray-700 !border !border-gray-200 dark:!border-gray-600 !rounded-md !shadow-lg" cursor={{ fill: 'rgba(128, 128, 128, 0.1)' }} />
                                <Legend wrapperStyle={{ color: '#9ca3af' }} />
                                <Bar dataKey="totalRevenue" name="Revenue" fill="#3B82F6" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            );
        } else if (reportType === 'salesByCategory') {
            return (
                <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Sales by Category</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={salesByCategory} margin={{ top: 20, right: 20, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                            <XAxis dataKey="name" tick={{ fill: '#9ca3af' }} />
                            <YAxis tick={{ fill: '#9ca3af' }} />
                            <Tooltip wrapperClassName="!bg-white dark:!bg-gray-700 !border !border-gray-200 dark:!border-gray-600 !rounded-md !shadow-lg" cursor={{ fill: 'rgba(128, 128, 128, 0.1)' }} />
                            <Bar dataKey="revenue" fill="#16A34A" />
                        </BarChart>
                    </ResponsiveContainer>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Category</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Items Sold</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Total Revenue</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {salesByCategory.map(cat => (
                                    <tr key={cat.name} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 text-gray-900 dark:text-gray-200">{cat.name}</td>
                                        <td className="px-6 py-4 text-gray-800 dark:text-gray-400">{cat.itemsSold}</td>
                                        <td className="px-6 py-4 font-semibold text-gray-800 dark:text-gray-300">₦{cat.revenue.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )
        } else if (reportType === 'purchases') {
            return (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Purchase Orders Summary</h3>
                    <div className="grid grid-cols-4 gap-4 text-center">
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Total PO Value</p><p className="text-2xl font-bold text-gray-900 dark:text-white">₦{allPurchaseReportData.totalPurchaseValue.toFixed(2)}</p></div>
                        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Pending</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{allPurchaseReportData.pendingPOs}</p></div>
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Shipped</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{allPurchaseReportData.shippedPOs}</p></div>
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg"><p className="text-sm text-gray-600 dark:text-gray-400">Completed</p><p className="text-2xl font-bold text-gray-900 dark:text-white">{allPurchaseReportData.completedPOs}</p></div>
                    </div>
                </div>
            );
        } else if (reportType === 'lowStock') {
            return (
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Low Stock Products ({lowStockReportData.length})</h3>
                    <div className="overflow-x-auto mt-2">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">SKU</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Quantity</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Threshold</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {lowStockReportData.map(product => (
                                    <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 text-gray-900 dark:text-gray-200">{product.name}</td>
                                        <td className="px-6 py-4 text-gray-800 dark:text-gray-400">{product.sku}</td>
                                        <td className="px-6 py-4 text-red-600 dark:text-red-400 font-bold">{product.quantity}</td>
                                        <td className="px-6 py-4 text-gray-800 dark:text-gray-400">{product.lowStockThreshold}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            );
        } else { // inventory report
            return (
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Inventory Status ({filteredProducts.length} items)</h3>
                    <div className="overflow-x-auto mt-2">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">SKU</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Quantity</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {filteredProducts.map(product => (
                                    <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 text-gray-900 dark:text-gray-200">{product.name}</td>
                                        <td className="px-6 py-4 text-gray-800 dark:text-gray-400">{product.sku}</td>
                                        <td className="px-6 py-4 text-gray-800 dark:text-gray-400">{product.quantity}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${product.quantity <= product.lowStockThreshold ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'}`}>
                                                {product.quantity <= product.lowStockThreshold ? 'Low Stock' : 'In Stock'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            );
        }
    };

    const inputStyles = "block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white";
    const labelStyles = "block text-sm font-medium text-gray-700 dark:text-gray-300";

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Report Generation</h2>
                    <div className="flex items-center gap-2">
                        <select value={exportOrientation} onChange={e => setExportOrientation(e.target.value as 'portrait' | 'landscape')} className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 text-sm">
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                        </select>
                        <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                            <DownloadIcon className="w-5 h-5" />
                            Export Report
                        </button>
                    </div>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">Filter Options</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-end">
                        <div>
                            <label htmlFor="reportType" className={labelStyles}>Report Type</label>
                            <select id="reportType" value={reportType} onChange={(e) => setReportType(e.target.value as any)} className={inputStyles}>
                                <option value="sales">Sales Summary</option>
                                <option value="salesByCategory">Sales by Category</option>
                                <option value="purchases">Purchases</option>
                                <option value="inventory">Inventory Status</option>
                                <option value="lowStock">Low Stock</option>
                            </select>
                        </div>
                        {(reportType === 'sales' || reportType === 'purchases' || reportType === 'salesByCategory') && (
                            <>
                                <div>
                                    <label htmlFor="startDate" className={labelStyles}>Start Date</label>
                                    <input type="date" id="startDate" value={dateRange.start} onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))} className={inputStyles} />
                                </div>
                                <div>
                                    <label htmlFor="endDate" className={labelStyles}>End Date</label>
                                    <input type="date" id="endDate" value={dateRange.end} onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))} className={inputStyles} />
                                </div>
                            </>
                        )}
                        {(reportType === 'sales' || reportType === 'purchases' || reportType === 'inventory' || reportType === 'lowStock') && (
                            <div>
                                <label htmlFor="productFilter" className={labelStyles}>Product</label>
                                <select id="productFilter" value={selectedProductId} onChange={e => setSelectedProductId(e.target.value)} className={inputStyles}>
                                    <option value="">All Products</option>
                                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                        )}
                        {(reportType === 'sales' || reportType === 'inventory' || reportType === 'lowStock' || reportType === 'salesByCategory') && (
                            <div>
                                <label htmlFor="categoryFilter" className={labelStyles}>Category</label>
                                <select id="categoryFilter" value={selectedCategoryId} onChange={e => setSelectedCategoryId(e.target.value)} className={inputStyles}>
                                    <option value="">All Categories</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                        )}
                        {(reportType === 'purchases' || reportType === 'inventory' || reportType === 'lowStock') && (
                            <div>
                                <label htmlFor="supplierFilter" className={labelStyles}>Supplier</label>
                                <select id="supplierFilter" value={selectedSupplierId} onChange={e => setSelectedSupplierId(e.target.value)} className={inputStyles}>
                                    <option value="">All Suppliers</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                        )}
                        <div className="col-start-1 xl:col-start-auto">
                            <button onClick={handleResetFilters} className="w-full px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Reset Filters</button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                {renderReport()}
            </div>
        </div>
    );
};
