
import React, { useState, useMemo, useEffect } from 'react';
import type { PurchaseOrder, Product, Supplier } from '../types';
import { PurchaseOrderStatus } from '../types';
import { PlusIcon, ReportIcon, PurchaseIcon as TruckIcon, DownloadIcon } from './icons';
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


const PurchaseOrderDetailsModal: React.FC<{
    po: PurchaseOrder;
    products: Product[];
    suppliers: Supplier[];
    onClose: () => void;
    onExport: () => void;
}> = ({ po, products, suppliers, onClose, onExport }) => {
    const getProductName = (id: string) => products.find(p => p.id === id)?.name || 'Unknown Product';
    const getSupplierName = (id: string) => suppliers.find(s => s.id === id)?.name || 'Unknown Supplier';

    const handleExport = () => {
        onExport();
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                    <p className="text-gray-500 dark:text-gray-400">PO Number</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{po.poNumber}</p>
                </div>
                <div>
                    <p className="text-gray-500 dark:text-gray-400">Order Date</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{new Date(po.orderDate).toLocaleDateString()}</p>
                </div>
                <div>
                    <p className="text-gray-500 dark:text-gray-400">Expected Delivery</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{new Date(po.expectedDeliveryDate).toLocaleDateString()}</p>
                </div>
                <div>
                    <p className="text-gray-500 dark:text-gray-400">Status</p>
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${po.status === PurchaseOrderStatus.Completed ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                            po.status === PurchaseOrderStatus.Pending ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
                                po.status === PurchaseOrderStatus.Shipped ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                                    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'}`}>
                        {po.status}
                    </span>
                </div>
                <div className="col-span-2">
                    <p className="text-gray-500 dark:text-gray-400">Supplier</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{getSupplierName(po.supplierId)}</p>
                </div>
            </div>

            <div className="mt-4">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white border-b dark:border-gray-700 pb-2 mb-4">Order Details</h4>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600 dark:text-gray-300">Product</span>
                        <span className="font-medium text-gray-900 dark:text-white">{getProductName(po.productId)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600 dark:text-gray-300">Quantity</span>
                        <span className="font-medium text-gray-900 dark:text-white">{po.quantity}</span>
                    </div>
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600 dark:text-gray-300">Unit Price</span>
                        <span className="font-medium text-gray-900 dark:text-white">₦{po.unitPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                        <span className="font-bold text-gray-900 dark:text-white">Total Value</span>
                        <span className="text-xl font-bold text-blue-600 dark:text-blue-400">₦{po.totalPrice.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
                <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
                    <DownloadIcon className="w-4 h-4" />
                    Export PDF
                </button>
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600">
                    Close
                </button>
            </div>
        </div>
    );
};

interface PurchaseOrderFormProps {
    products: Product[];
    suppliers: Supplier[];
    onSave: (order: Omit<PurchaseOrder, 'id' | 'poNumber'>) => void;
    onCancel: () => void;
    onAddSupplier: (supplier: Omit<Supplier, 'id'>) => Promise<any>;
}

const PurchaseOrderForm: React.FC<PurchaseOrderFormProps> = ({ products, suppliers, onSave, onCancel, onAddSupplier }) => {
    const [formData, setFormData] = useState({
        productId: products[0]?.id || '',
        supplierId: '', // Will be set based on product or added manually
        quantity: 1,
        unitPrice: 0,
    });

    useEffect(() => {
        const product = products.find(p => p.id === formData.productId);
        setFormData(prev => ({
            ...prev,
            unitPrice: product?.price * 0.8 || 0, // Assuming purchase price is 80% of selling price
            supplierId: product?.supplierId || prev.supplierId // Auto-set supplier if product has one
        }));
    }, [formData.productId, products]);

    const totalPrice = formData.unitPrice * formData.quantity;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const selectedProduct = products.find(p => p.id === formData.productId);

        if (!selectedProduct) {
            alert("Please select a product.");
            return;
        }
        if (!formData.supplierId) {
            alert("Please select a supplier.");
            return;
        }

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 7);

        const newOrder = {
            supplierId: formData.supplierId,
            productId: formData.productId,
            quantity: formData.quantity,
            unitPrice: formData.unitPrice,
            totalPrice,
            orderDate: new Date().toISOString(),
            expectedDeliveryDate: tomorrow.toISOString(),
            status: PurchaseOrderStatus.Pending
        };
        onSave(newOrder);
    };

    const handleAddSupplierClick = async () => {
        const name = window.prompt('Enter new supplier name:');
        if (name && name.trim()) {
            try {
                const docRef = await onAddSupplier({ name: name.trim() });
                setFormData(prev => ({ ...prev, supplierId: docRef.id }));
            } catch (error) {
                alert('Failed to add supplier');
            }
        }
    };

    const inputStyles = "mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white";

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Product</label>
                <select value={formData.productId} onChange={e => setFormData({ ...formData, productId: e.target.value })} className={inputStyles} required>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Supplier</label>
                    <div className="flex items-center space-x-2 mt-1">
                        <select name="supplierId" value={formData.supplierId} onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })} className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" required>
                            <option value="" disabled>Select a supplier</option>
                            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <button type="button" onClick={handleAddSupplierClick} className="p-2 border border-gray-300 rounded-md shadow-sm bg-white hover:bg-gray-50 focus:outline-none text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600" title="Add new supplier">
                            <PlusIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Quantity</label>
                    <input type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: parseInt(e.target.value, 10) })} min="1" className={inputStyles} required />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4 items-end">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Unit Price</label>
                    <input type="number" value={formData.unitPrice} onChange={e => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) })} min="0" step="0.01" className={inputStyles} required />
                </div>
                <div>
                    <p className="text-lg font-semibold text-gray-800 dark:text-gray-200 text-right">Total: ₦{totalPrice.toFixed(2)}</p>
                </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Create PO</button>
            </div>
        </form>
    );
};

interface PurchaseOrderManagementProps {
    purchaseOrders: PurchaseOrder[];
    products: Product[];
    suppliers: Supplier[];
    onAddPurchaseOrder: (order: Omit<PurchaseOrder, 'id' | 'poNumber'>) => void;
    onUpdatePurchaseOrder: (order: PurchaseOrder) => void;
    onUpdateMultiplePurchaseOrders: (poIds: string[], status: PurchaseOrderStatus) => void;
    onAddSupplier: (supplier: Omit<Supplier, 'id'>) => Promise<any>;
}

export const PurchaseOrderManagement: React.FC<PurchaseOrderManagementProps> = ({ purchaseOrders, products, suppliers, onAddPurchaseOrder, onUpdatePurchaseOrder, onUpdateMultiplePurchaseOrders, onAddSupplier }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
    const [selectedPOIds, setSelectedPOIds] = useState<string[]>([]);
    const [bulkStatus, setBulkStatus] = useState<PurchaseOrderStatus>(PurchaseOrderStatus.Pending);
    const [exportOrientation, setExportOrientation] = useState<'portrait' | 'landscape'>('portrait');

    const poStats = useMemo(() => {
        const totalValue = purchaseOrders.reduce((sum, po) => sum + po.totalPrice, 0);
        const pendingCount = purchaseOrders.filter(po => po.status === PurchaseOrderStatus.Pending).length;
        const shippedCount = purchaseOrders.filter(po => po.status === PurchaseOrderStatus.Shipped).length;
        return { totalValue, pendingCount, shippedCount };
    }, [purchaseOrders]);

    const getProductName = (id: string) => products.find(p => p.id === id)?.name || 'N/A';
    const getSupplierName = (id: string) => suppliers.find(s => s.id === id)?.name || 'N/A';

    const handleStatusChange = (order: PurchaseOrder, newStatus: PurchaseOrderStatus) => {
        onUpdatePurchaseOrder({ ...order, status: newStatus });
    };

    const handleSaveOrder = (order: Omit<PurchaseOrder, 'id' | 'poNumber'>) => {
        onAddPurchaseOrder(order);
        setIsModalOpen(false);
    };

    const handleViewDetails = (po: PurchaseOrder) => {
        setSelectedPO(po);
        setIsDetailModalOpen(true);
    };

    const handleExportPO = (po: PurchaseOrder) => {
        const product = products.find(p => p.id === po.productId);
        const dataToExport = [
            { 'PO Number': po.poNumber, Supplier: suppliers.find(s => s.id === po.supplierId)?.name || 'N/A', Product: product?.name || 'N/A', Quantity: po.quantity, 'Unit Price': `₦${po.unitPrice.toFixed(2)}`, 'Total Price': `₦${po.totalPrice.toFixed(2)}`, 'Order Date': new Date(po.orderDate).toLocaleDateString(), Status: po.status }
        ];
        exportToPDF(dataToExport, `${po.poNumber}.pdf`, `PO ${po.poNumber}`, { orientation: exportOrientation });
    };

    const handleExport = () => {
        const dataToExport = purchaseOrders.map(po => ({
            'PO Number': po.poNumber,
            'Supplier': getSupplierName(po.supplierId),
            'Product': getProductName(po.productId),
            'Quantity': po.quantity,
            'Unit Price': po.unitPrice,
            'Total Price': po.totalPrice,
            'Order Date': new Date(po.orderDate).toLocaleDateString(),
            'Expected Delivery': new Date(po.expectedDeliveryDate).toLocaleDateString(),
            'Status': po.status,
        }));
        exportToPDF(dataToExport, 'purchase_orders.pdf', 'Purchase Orders Report', { orientation: exportOrientation });
    };

    const handleExportSelected = () => {
        if (selectedPOIds.length === 0) {
            alert('No POs selected for export.');
            return;
        }
        const sections = selectedPOIds.map(id => {
            const po = purchaseOrders.find(p => p.id === id)!;
            const product = products.find(pr => pr.id === po.productId);
            const supplier = suppliers.find(s => s.id === po.supplierId);
            return {
                title: `PO ${po.poNumber} - ${supplier?.name || 'N/A'}`,
                data: [
                    { 'PO Number': po.poNumber, Supplier: supplier?.name || 'N/A', Product: product?.name || 'N/A', Quantity: po.quantity, 'Unit Price': `₦${po.unitPrice.toFixed(2)}`, 'Total Price': `₦${po.totalPrice.toFixed(2)}`, 'Order Date': new Date(po.orderDate).toLocaleDateString(), Status: po.status }
                ]
            };
        });
        exportToPDF(sections, 'selected_purchase_orders.pdf', 'Selected Purchase Orders', { orientation: exportOrientation });
    };

    const handleSelectPO = (poId: string) => {
        setSelectedPOIds(prev =>
            prev.includes(poId)
                ? prev.filter(id => id !== poId)
                : [...prev, poId]
        );
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedPOIds(purchaseOrders.map(po => po.id));
        } else {
            setSelectedPOIds([]);
        }
    };

    const handleBulkUpdate = () => {
        onUpdateMultiplePurchaseOrders(selectedPOIds, bulkStatus);
        setSelectedPOIds([]);
    };

    const isAllSelected = selectedPOIds.length > 0 && selectedPOIds.length === purchaseOrders.length;

    const getStatusBadge = (status: PurchaseOrderStatus) => {
        switch (status) {
            case PurchaseOrderStatus.Completed: return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            case PurchaseOrderStatus.Pending: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case PurchaseOrderStatus.Shipped: return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case PurchaseOrderStatus.Cancelled: return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Purchase Orders</h2>
                <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    <PlusIcon className="w-5 h-5" />
                    New Purchase Order
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard icon={ReportIcon} title="Total PO Value" value={`₦${poStats.totalValue.toFixed(2)}`} color="bg-green-500" />
                <StatCard icon={TruckIcon} title="Pending POs" value={poStats.pendingCount} color="bg-yellow-500" />
                <StatCard icon={TruckIcon} title="Shipped POs" value={poStats.shippedCount} color="bg-blue-500" />
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">All Purchase Orders</h3>
                    <div className="flex items-center gap-2">
                        <select value={exportOrientation} onChange={e => setExportOrientation(e.target.value as 'portrait' | 'landscape')} className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 text-sm">
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                        </select>
                        <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                            <DownloadIcon className="w-5 h-5" />
                            Export
                        </button>
                        {selectedPOIds.length > 0 && (
                            <button onClick={handleExportSelected} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                                <DownloadIcon className="w-5 h-5" />
                                Export Selected
                            </button>
                        )}
                    </div>
                </div>

                {selectedPOIds.length > 0 && (
                    <div className="bg-blue-50 dark:bg-gray-700/50 p-3 my-4 rounded-lg flex items-center justify-between">
                        <span className="font-medium text-blue-800 dark:text-blue-300">{selectedPOIds.length} orders selected</span>
                        <div className="flex items-center gap-2">
                            <select
                                value={bulkStatus}
                                onChange={e => setBulkStatus(e.target.value as PurchaseOrderStatus)}
                                className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                            >
                                {Object.values(PurchaseOrderStatus).map(status => <option key={status} value={status}>Set status to {status}</option>)}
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
                                        disabled={purchaseOrders.length === 0}
                                    />
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">PO #</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Product</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Total Price</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {purchaseOrders.map(po => (
                                <tr key={po.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${selectedPOIds.includes(po.id) ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}>
                                    <td className="px-6 py-4">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                            checked={selectedPOIds.includes(po.id)}
                                            onChange={() => handleSelectPO(po.id)}
                                        />
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-gray-200">{po.poNumber}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400 cursor-pointer" onClick={() => handleViewDetails(po)}>{getProductName(po.productId)} ({po.quantity})</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-800 dark:text-gray-300 font-semibold">₦{po.totalPrice.toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400">{new Date(po.orderDate).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <select
                                            value={po.status}
                                            onChange={(e) => handleStatusChange(po, e.target.value as PurchaseOrderStatus)}
                                            className={`px-2 py-1 text-xs leading-5 font-semibold rounded-md border-transparent focus:ring-0 focus:border-transparent bg-transparent ${getStatusBadge(po.status)}`}
                                        >
                                            {Object.values(PurchaseOrderStatus).map(status => <option key={status} value={status}>{status}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Purchase Order">
                <PurchaseOrderForm
                    products={products}
                    suppliers={suppliers}
                    onSave={handleSaveOrder}
                    onCancel={() => setIsModalOpen(false)}
                    onAddSupplier={onAddSupplier}
                />
            </Modal>
            <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="Purchase Order Details">
                {selectedPO && (
                    <PurchaseOrderDetailsModal po={selectedPO} products={products} suppliers={suppliers} onClose={() => setIsDetailModalOpen(false)} onExport={handleExportPO} />
                )}
            </Modal>
        </div>
    );
};
