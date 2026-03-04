

import React, { useState, useMemo, useEffect } from 'react';
import type { Order, Product, OrderItem } from '../types';
import { OrderStatus } from '../types';
import { ReportIcon, OrderIcon, DownloadIcon, PlusIcon, DeleteIcon } from './icons';
import { exportToPDF } from '../utils/pdfExport';
import { Modal } from './shared/Modal';

interface StatCardProps {
    icon: React.ElementType;
    title: string;
    value: string | number;
    color: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, title, value, color }) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md flex items-center">
        <div className={`p-3 rounded-full ${color}`}>
            <Icon className="w-7 h-7 text-white" />
        </div>
        <div className="ml-4">
            <p className="text-md font-semibold text-gray-700 dark:text-gray-300">{title}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
    </div>
);

const OrderDetailsModal: React.FC<{ order: Order; products: Product[]; onClose: () => void }> = ({ order, products, onClose }) => {
    const getStatusBadge = (status: OrderStatus) => {
        switch (status) {
            case OrderStatus.Completed: return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            case OrderStatus.Pending: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case OrderStatus.Cancelled: return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
        }
    };

    const handleExportOrder = () => {
        if (!order) return;
        const dataToExport = order.items.map(item => {
            const product = products.find(p => p.id === item.productId);
            return {
                'Product': product?.name || 'N/A',
                'SKU': product?.sku || 'N/A',
                'Quantity': item.quantity,
                'Unit Price': `₦${item.unitPrice.toFixed(2)}`,
                'Line Total': `₦${(item.unitPrice * item.quantity).toFixed(2)}`,
            };
        });
        const filename = `${order.orderNumber}.pdf`;
        exportToPDF(dataToExport, filename, `Order ${order.orderNumber} - ${order.customerName}`);
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Order #{order.orderNumber}</p>
                    <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">{order.customerName}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{new Date(order.orderDate).toLocaleString()}</p>
                </div>
                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusBadge(order.status)}`}>
                    {order.status}
                </span>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Items</h4>
                <ul className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {order.items.map((item, index) => {
                        const product = products.find(p => p.id === item.productId);
                        return (
                            <li key={index} className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-3 rounded-md">
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-gray-100">{product?.name || 'N/A'}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">SKU: {product?.sku || 'N/A'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-medium text-gray-900 dark:text-gray-100">{item.quantity} x ₦{item.unitPrice.toFixed(2)}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 flex justify-end items-center">
                <span className="text-lg font-bold text-gray-900 dark:text-gray-100">Total: ₦{order.totalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-end pt-4 gap-2">
                <button onClick={handleExportOrder} className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">Export PDF</button>
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Close</button>
            </div>
        </div>
    );
};

const CreateSaleForm: React.FC<{
    products: Product[];
    onCreateOrder: (data: { items: OrderItem[]; customerName: string }) => void;
}> = ({ products, onCreateOrder }) => {
    const [customerName, setCustomerName] = useState('');
    const [items, setItems] = useState([{ key: Date.now(), productId: '', quantity: 1 }]);

    const availableProducts = products.filter(p => p.quantity > 0);

    useEffect(() => {
        if (items.length === 1 && !items[0].productId && availableProducts.length > 0) {
            setItems([{ ...items[0], productId: availableProducts[0].id.toString() }]);
        }
    }, [availableProducts, items]);

    const handleAddItem = () => {
        const nextAvailableProduct = availableProducts.find(p => !items.some(item => item.productId === p.id.toString()));
        setItems([...items, { key: Date.now(), productId: nextAvailableProduct?.id.toString() || '', quantity: 1 }]);
    };

    const handleRemoveItem = (keyToRemove: number) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.key !== keyToRemove));
        }
    };

    const handleItemChange = (key: number, field: 'productId' | 'quantity', value: string) => {
        setItems(currentItems => currentItems.map(item => {
            if (item.key === key) {
                let updatedItem = { ...item, [field]: value };
                if (field === 'productId') {
                    updatedItem.quantity = 1;
                }
                const product = products.find(p => p.id === updatedItem.productId);
                const maxQty = product?.quantity || 0;

                if (field === 'quantity') {
                    const newQty = parseInt(value, 10) || 0;
                    updatedItem.quantity = Math.max(1, Math.min(newQty, maxQty));
                }
                return updatedItem;
            }
            return item;
        }));
    };

    const saleDetails = useMemo(() => {
        let total = 0;
        let isStockValid = true;
        const detailedItems = items.map(item => {
            const product = products.find(p => p.id === item.productId);
            const unitPrice = product?.price || 0;
            const lineTotal = unitPrice * (item.quantity || 0);
            total += lineTotal;
            if (!product || item.quantity > product.quantity) {
                isStockValid = false;
            }
            return { ...item, product, unitPrice, lineTotal, maxQuantity: product?.quantity || 0 };
        });
        return { items: detailedItems, total, isStockValid };
    }, [items, products]);

    const isSalePossible = customerName.trim() !== '' && items.every(i => i.productId && i.quantity > 0) && saleDetails.isStockValid;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isSalePossible) return;
        const orderItems = saleDetails.items.map(({ productId, quantity, unitPrice }) => ({
            productId,
            quantity,
            unitPrice,
        }));
        onCreateOrder({ items: orderItems, customerName });
        // Reset form
        setCustomerName('');
        setItems([{ key: Date.now(), productId: availableProducts[0]?.id.toString() || '', quantity: 1 }]);
    };

    const inputStyles = "block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white";

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Create New Sale</h3>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Customer Name</label>
                    <input type="text" id="customerName" value={customerName} onChange={e => setCustomerName(e.target.value)} className={`mt-1 ${inputStyles}`} placeholder="Enter customer's name" required />
                </div>

                <div className="space-y-4">
                    {saleDetails.items.map((item, index) => (
                        <div key={item.key} className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                            <div>
                                <label className="text-xs text-gray-600 dark:text-gray-400">Product</label>
                                <select value={item.productId} onChange={e => handleItemChange(item.key, 'productId', e.target.value)} className={inputStyles}>
                                    {availableProducts.map(p => (
                                        <option key={p.id} value={p.id} disabled={items.some(i => i.key !== item.key && i.productId === p.id.toString())}>
                                            {p.name} ({p.quantity} in stock)
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-gray-600 dark:text-gray-400">Quantity</label>
                                <input type="number" value={item.quantity} onChange={e => handleItemChange(item.key, 'quantity', e.target.value)} className={inputStyles} min="1" max={item.maxQuantity} />
                            </div>
                            <div className="text-center">
                                <p className="text-xs text-gray-600 dark:text-gray-400">Unit Price</p>
                                <p className="font-semibold text-gray-800 dark:text-gray-100 mt-2">₦{item.unitPrice.toFixed(2)}</p>
                            </div>
                            <div className="self-end">
                                {items.length > 1 && (
                                    <button type="button" onClick={() => handleRemoveItem(item.key)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/20 rounded-full">
                                        <DeleteIcon className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div>
                    <button type="button" onClick={handleAddItem} disabled={items.length >= availableProducts.length} className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200 disabled:opacity-50 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50">
                        <PlusIcon className="w-4 h-4" /> Add Product
                    </button>
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <span className="text-xl font-bold text-gray-900 dark:text-gray-100">Total: ₦{saleDetails.total.toFixed(2)}</span>
                    <button type="submit" disabled={!isSalePossible} className="px-6 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed dark:disabled:bg-gray-600">
                        Complete Sale
                    </button>
                </div>
            </form>
        </div>
    );
};

interface SalesManagementProps {
    orders: Order[];
    products: Product[];
    onUpdateOrder: (order: Order) => void;
    onUpdateMultipleOrders: (orderIds: string[], status: OrderStatus) => void;
    onCreateOrder: (data: { items: OrderItem[]; customerName: string }) => void;
}

export const SalesManagement: React.FC<SalesManagementProps> = ({ orders, products, onUpdateOrder, onUpdateMultipleOrders, onCreateOrder }) => {
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
    const [bulkStatus, setBulkStatus] = useState<OrderStatus>(OrderStatus.Pending);
    const [exportOrientation, setExportOrientation] = useState<'portrait' | 'landscape'>('portrait');

    const salesStats = useMemo(() => {
        const completedOrders = orders.filter(o => o.status === OrderStatus.Completed);
        const pendingOrders = orders.filter(o => o.status === OrderStatus.Pending);
        const totalRevenue = completedOrders.reduce((sum, order) => sum + order.totalPrice, 0);
        return {
            totalRevenue,
            completedCount: completedOrders.length,
            pendingCount: pendingOrders.length,
        };
    }, [orders]);

    const filteredOrders = useMemo(() => {
        if (!searchTerm) return orders;
        return orders.filter(order =>
            order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.customerName.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [orders, searchTerm]);


    const getProductName = (id: string) => products.find(p => p.id === id)?.name || 'N/A';

    const handleViewDetails = (order: Order) => {
        setSelectedOrder(order);
        setIsDetailModalOpen(true);
    };

    const handleStatusChange = (order: Order, newStatus: OrderStatus) => {
        onUpdateOrder({ ...order, status: newStatus });
    };

    const handleExport = () => {
        const dataToExport = filteredOrders.flatMap(o =>
            o.items.map(item => ({
                'Order Number': o.orderNumber,
                'Customer Name': o.customerName,
                'Product': getProductName(item.productId),
                'Quantity': item.quantity,
                'Unit Price': item.unitPrice,
                'Line Total': item.quantity * item.unitPrice,
                'Order Date': new Date(o.orderDate).toLocaleDateString(),
                'Status': o.status,
            }))
        );
        exportToPDF(dataToExport, 'sales_orders.pdf', 'Sales Orders Report', { orientation: exportOrientation });
    };

    const handleSelectOrder = (orderId: string) => {
        setSelectedOrderIds(prev =>
            prev.includes(orderId)
                ? prev.filter(id => id !== orderId)
                : [...prev, orderId]
        );
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedOrderIds(filteredOrders.map(o => o.id));
        } else {
            setSelectedOrderIds([]);
        }
    };

    const handleBulkUpdate = () => {
        onUpdateMultipleOrders(selectedOrderIds, bulkStatus);
        setSelectedOrderIds([]);
    };

    const isAllSelected = selectedOrderIds.length > 0 && selectedOrderIds.length === filteredOrders.length;

    const getStatusBadge = (status: OrderStatus) => {
        switch (status) {
            case OrderStatus.Completed: return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            case OrderStatus.Pending: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case OrderStatus.Cancelled: return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Sales Management</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard icon={ReportIcon} title="Total Revenue" value={`₦${salesStats.totalRevenue.toFixed(2)}`} color="bg-green-500" />
                <StatCard icon={OrderIcon} title="Completed Orders" value={salesStats.completedCount} color="bg-blue-500" />
                <StatCard icon={OrderIcon} title="Pending Orders" value={salesStats.pendingCount} color="bg-yellow-500" />
            </div>

            <CreateSaleForm products={products} onCreateOrder={onCreateOrder} />

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">All Orders</h3>
                    <div className="flex items-center gap-2">
                        <select value={exportOrientation} onChange={e => setExportOrientation(e.target.value as 'portrait' | 'landscape')}
                            className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 text-sm">
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                        </select>
                        <input
                            type="text"
                            placeholder="Search by Order # or Customer..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full max-w-xs border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                        />
                        <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                            <DownloadIcon className="w-5 h-5" />
                            Export
                        </button>
                    </div>
                </div>
                {selectedOrderIds.length > 0 && (
                    <div className="bg-blue-50 dark:bg-gray-700/50 p-3 my-4 rounded-lg flex items-center justify-between">
                        <span className="font-medium text-blue-800 dark:text-blue-300">{selectedOrderIds.length} orders selected</span>
                        <div className="flex items-center gap-2">
                            <select
                                value={bulkStatus}
                                onChange={e => setBulkStatus(e.target.value as OrderStatus)}
                                className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                            >
                                {Object.values(OrderStatus).map(status => <option key={status} value={status}>Set status to {status}</option>)}
                            </select>
                            <button onClick={handleBulkUpdate} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
                                Apply
                            </button>
                        </div>
                    </div>
                )}
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-6 py-3">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        onChange={handleSelectAll}
                                        checked={isAllSelected}
                                        disabled={filteredOrders.length === 0}
                                    />
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Order #</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Customer</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Items</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Price</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredOrders.map(order => (
                                <tr key={order.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${selectedOrderIds.includes(order.id) ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}>
                                    <td className="px-6 py-4">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                            checked={selectedOrderIds.includes(order.id)}
                                            onChange={() => handleSelectOrder(order.id)}
                                        />
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-blue-600 dark:text-blue-400 cursor-pointer" onClick={() => handleViewDetails(order)}>{order.orderNumber}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-700 dark:text-gray-300 cursor-pointer" onClick={() => handleViewDetails(order)}>{order.customerName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400 cursor-pointer" onClick={() => handleViewDetails(order)}>
                                        {order.items.length} item(s)
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-800 dark:text-gray-300 font-semibold cursor-pointer" onClick={() => handleViewDetails(order)}>₦{order.totalPrice.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400 cursor-pointer" onClick={() => handleViewDetails(order)}>{new Date(order.orderDate).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                        <select
                                            value={order.status}
                                            onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                                            className={`px-2 py-1 text-xs leading-5 font-semibold rounded-md border-transparent focus:ring-0 focus:border-transparent bg-transparent ${getStatusBadge(order.status)}`}
                                        >
                                            {Object.values(OrderStatus).map(status => <option key={status} value={status}>{status}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="Order Details">
                {selectedOrder && (
                    <OrderDetailsModal
                        order={selectedOrder}
                        products={products}
                        onClose={() => setIsDetailModalOpen(false)}
                    />
                )}
            </Modal>
        </div>
    );
};