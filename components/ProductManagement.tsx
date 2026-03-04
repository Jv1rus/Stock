
import React, { useState, useEffect } from 'react';
import type { Product, Category, Supplier } from '../types';
import { PlusIcon, EditIcon, DeleteIcon, DownloadIcon } from './icons';
import { exportToPDF } from '../utils/pdfExport';
import { Modal } from './shared/Modal';


interface ProductFormProps {
    product: Partial<Product> | null;
    products: Product[];
    categories: Category[];
    onSave: (product: Omit<Product, 'id'> | Product) => void;
    onCancel: () => void;
    onAddCategory: (category: Omit<Category, 'id'>) => Promise<any>;
    onAddSupplier: (supplier: Omit<Supplier, 'id'>) => Promise<any>;
}

export const ProductForm: React.FC<ProductFormProps> = ({ product, products, categories, suppliers, onSave, onCancel, onAddCategory, onAddSupplier }) => {
    const [formData, setFormData] = useState({
        name: product?.name || '',
        sku: product?.sku || '',
        quantity: product?.quantity || 0,
        price: product?.price || 0,
        categoryId: product?.categoryId || categories[0]?.id || '',
        supplierId: product?.supplierId || suppliers[0]?.id || '',
        lowStockThreshold: product?.lowStockThreshold || 10,
    });

    useEffect(() => {
        // Only auto-generate SKU for new products
        if (product && 'id' in product) {
            return;
        }

        const selectedCategory = categories.find(c => c.id === formData.categoryId);
        if (!selectedCategory) return;

        const prefix = selectedCategory.name.substring(0, 4).toUpperCase();

        const categoryProducts = products.filter(p => p.sku.startsWith(prefix + '-'));
        let maxNumber = 0;
        categoryProducts.forEach(p => {
            const numPart = p.sku.split('-')[1];
            if (numPart) {
                const num = parseInt(numPart, 10);
                if (!isNaN(num) && num > maxNumber) {
                    maxNumber = num;
                }
            }
        });

        const newNumber = (maxNumber + 1).toString().padStart(3, '0');
        const newSku = `${prefix}-${newNumber}`;

        setFormData(prev => ({ ...prev, sku: newSku }));

    }, [formData.categoryId, categories, products, product]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        let parsedValue: any = value;

        // parse numbers appropriately
        if (name === 'price') {
            parsedValue = parseFloat(value);
        } else if (name === 'quantity' || name === 'lowStockThreshold') {
            parsedValue = parseInt(value, 10);
            if (Number.isNaN(parsedValue)) parsedValue = 0;
        }

        setFormData(prev => ({ ...prev, [name]: parsedValue }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (product && 'id' in product) {
            onSave({ ...formData, id: product.id });
        } else {
            onSave(formData as Omit<Product, 'id'>);
        }
    };

    const handleAddCategoryClick = async () => {
        const name = window.prompt('Enter new category name:');
        if (name && name.trim()) {
            try {
                const docRef = await onAddCategory({ name: name.trim() });
                setFormData(prev => ({ ...prev, categoryId: docRef.id }));
            } catch (error) {
                alert('Failed to add category');
            }
        }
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

    const isNewProduct = !product || !('id' in product);
    const inputStyles = "mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white";
    const readOnlyInputStyles = `${inputStyles} bg-gray-100 dark:bg-gray-600 cursor-not-allowed`;


    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Product Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} className={inputStyles} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">SKU</label>
                    <input type="text" name="sku" value={formData.sku} onChange={handleChange} className={isNewProduct ? readOnlyInputStyles : inputStyles} required readOnly={isNewProduct} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Quantity</label>
                    <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} className={inputStyles} required />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Price</label>
                    <input type="number" step="0.01" name="price" value={formData.price} onChange={handleChange} className={inputStyles} required />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Low Stock Threshold</label>
                    <input type="number" name="lowStockThreshold" value={formData.lowStockThreshold} onChange={handleChange} className={inputStyles} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
                        <div className="flex items-center space-x-2 mt-1">
                            <select name="categoryId" value={formData.categoryId} onChange={handleChange} className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" required>
                                <option value="" disabled>Select a category</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <button type="button" onClick={handleAddCategoryClick} className="p-2 border border-gray-300 rounded-md shadow-sm bg-white hover:bg-gray-50 focus:outline-none text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600" title="Add new category">
                                <PlusIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Supplier</label>
                        <div className="flex items-center space-x-2 mt-1">
                            <select name="supplierId" value={formData.supplierId} onChange={handleChange} className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" required>
                                <option value="" disabled>Select a supplier</option>
                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                            <button type="button" onClick={handleAddSupplierClick} className="p-2 border border-gray-300 rounded-md shadow-sm bg-white hover:bg-gray-50 focus:outline-none text-gray-700 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600" title="Add new supplier">
                                <PlusIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                    <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Save Product</button>
                </div>
            </div>
        </form>
    );
};

interface ProductManagementProps {
    products: Product[];
    categories: Category[];
    suppliers: Supplier[];
    onAddProduct: (product: Omit<Product, 'id'>) => void;
    onUpdateProduct: (product: Product) => void;
    onDeleteProduct: (productId: string) => void;
    onDeleteMultipleProducts: (productIds: string[]) => void;
    onAddCategory: (category: Omit<Category, 'id'>) => Promise<any>;
    onAddSupplier: (supplier: Omit<Supplier, 'id'>) => Promise<any>;
}

export const ProductManagement: React.FC<ProductManagementProps> = ({ products, categories, suppliers, onAddProduct, onUpdateProduct, onDeleteProduct, onDeleteMultipleProducts, onAddCategory, onAddSupplier }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    const [exportOrientation, setExportOrientation] = useState<'portrait' | 'landscape'>('portrait');

    const handleOpenAddModal = () => {
        setEditingProduct(null);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (product: Product) => {
        setEditingProduct(product);
        setIsModalOpen(true);
    };

    const handleSave = (product: Omit<Product, 'id'> | Product) => {
        if ('id' in product) {
            onUpdateProduct(product);
        } else {
            onAddProduct(product);
        }
        setIsModalOpen(false);
    };

    const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'N/A';
    const getSupplierName = (id: string) => suppliers.find(s => s.id === id)?.name || 'N/A';

    const handleExport = () => {
        const dataToExport = products.map(p => ({
            SKU: p.sku,
            Name: p.name,
            Category: getCategoryName(p.categoryId),
            Supplier: getSupplierName(p.supplierId),
            Quantity: p.quantity,
            Price: p.price,
            'Low Stock Threshold': p.lowStockThreshold,
        }));
        exportToPDF(dataToExport, 'products.pdf', 'Products Report', { orientation: exportOrientation });
    };

    const handleSelectProduct = (productId: string) => {
        setSelectedProductIds(prev =>
            prev.includes(productId)
                ? prev.filter(id => id !== productId)
                : [...prev, productId]
        );
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedProductIds(products.map(p => p.id));
        } else {
            setSelectedProductIds([]);
        }
    };

    const handleBulkDelete = () => {
        onDeleteMultipleProducts(selectedProductIds);
        setSelectedProductIds([]);
    };

    const isAllSelected = selectedProductIds.length > 0 && selectedProductIds.length === products.length;

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Product Management</h2>
                <div className="flex items-center gap-2">
                    <select value={exportOrientation} onChange={e => setExportOrientation(e.target.value as 'portrait' | 'landscape')} className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 text-sm">
                        <option value="portrait">Portrait</option>
                        <option value="landscape">Landscape</option>
                    </select>
                    <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                        <DownloadIcon className="w-5 h-5" />
                        Export
                    </button>
                    <button onClick={handleOpenAddModal} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        <PlusIcon className="w-5 h-5" />
                        Add Product
                    </button>
                </div>
            </div>

            {selectedProductIds.length > 0 && (
                <div className="bg-blue-50 dark:bg-gray-700/50 p-3 rounded-lg mb-4 flex items-center justify-between">
                    <span className="font-medium text-blue-800 dark:text-blue-300">{selectedProductIds.length} products selected</span>
                    <button onClick={handleBulkDelete} className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm">
                        <DeleteIcon className="w-4 h-4" />
                        Delete Selected
                    </button>
                </div>
            )}

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="px-6 py-3 text-left">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                    onChange={handleSelectAll}
                                    checked={isAllSelected}
                                    disabled={products.length === 0}
                                />
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">SKU</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Category</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Quantity</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Price</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {products.map(product => (
                            <tr key={product.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${selectedProductIds.includes(product.id) ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}>
                                <td className="px-6 py-4">
                                    <input
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        checked={selectedProductIds.includes(product.id)}
                                        onChange={() => handleSelectProduct(product.id)}
                                    />
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-900 dark:text-gray-200">{product.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400">{product.sku}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400">{getCategoryName(product.categoryId)}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${product.quantity <= product.lowStockThreshold ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'}`}>
                                        {product.quantity}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-gray-400">₦{product.price.toFixed(2)}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                    <button onClick={() => handleOpenEditModal(product)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 mr-3"><EditIcon className="w-5 h-5" /></button>
                                    <button onClick={() => onDeleteProduct(product.id)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"><DeleteIcon className="w-5 h-5" /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProduct ? "Edit Product" : "Add New Product"}>
                <ProductForm
                    product={editingProduct}
                    products={products}
                    categories={categories}
                    suppliers={suppliers}
                    onSave={handleSave}
                    onCancel={() => setIsModalOpen(false)}
                    onAddCategory={onAddCategory}
                    onAddSupplier={onAddSupplier}
                />
            </Modal>
        </div>
    );
};
