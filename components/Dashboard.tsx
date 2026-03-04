import React from 'react';
import type { Product, Category, Order } from '../types';
import { OrderStatus } from '../types';
import { ProductIcon, OrderIcon, ReportIcon } from './icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';


interface StatCardProps {
  icon: React.ElementType;
  title: string;
  value: string | number;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, title, value, color }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md flex items-center transition-transform hover:scale-105">
    <div className={`p-4 rounded-full ${color}`}>
      <Icon className="w-8 h-8 text-white" />
    </div>
    <div className="ml-4">
      <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">{title}</p>
      <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
  </div>
);


interface DashboardProps {
  products: Product[];
  categories: Category[];
  orders: Order[];
  lowStockProducts: Product[];
}

export const Dashboard: React.FC<DashboardProps> = ({ products, categories, orders, lowStockProducts }) => {

  const totalProducts = products.length;
  const totalCategories = categories.length;
  const totalProductCost = products.reduce((sum, product) => sum + (product.quantity * product.price), 0);
  const totalSalesCost = orders
    .filter(o => o.status === OrderStatus.Completed)
    .reduce((sum, order) => sum + order.totalPrice, 0);

  const chartData = products
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
    .map(p => ({ name: p.name, Stock: p.quantity, Threshold: p.lowStockThreshold }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={ProductIcon} title="Total Products" value={totalProducts} color="bg-blue-500" />
        <StatCard icon={OrderIcon} title="Total Categories" value={totalCategories} color="bg-green-500" />
        <StatCard icon={ReportIcon} title="Total Product Cost" value={`₦${totalProductCost.toFixed(2)}`} color="bg-purple-500" />
        <StatCard icon={OrderIcon} title="Total Sales Cost" value={`₦${totalSalesCost.toFixed(2)}`} color="bg-yellow-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Top 5 Products by Stock Level</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="name" tick={{ fill: '#9ca3af' }} />
              <YAxis tick={{ fill: '#9ca3af' }} />
              <Tooltip wrapperClassName="!bg-white dark:!bg-gray-700 !border !border-gray-200 dark:!border-gray-600 !rounded-md !shadow-lg" cursor={{fill: 'rgba(128, 128, 128, 0.1)'}}/>
              <Legend wrapperStyle={{ color: '#9ca3af' }} />
              <Bar dataKey="Stock" fill="#3B82F6" />
              <Bar dataKey="Threshold" fill="#F59E0B" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Low Stock Alerts</h2>
          {lowStockProducts.length > 0 ? (
            <ul className="space-y-3 max-h-72 overflow-y-auto">
              {lowStockProducts.map(product => (
                <li key={product.id} className="flex justify-between items-center p-2 rounded-md bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40">
                  <span className="font-medium text-gray-800 dark:text-gray-200">{product.name}</span>
                  <span className="font-bold text-red-600 dark:text-red-400">Qty: {product.quantity}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 mt-4">No items are low on stock. Well done!</p>
          )}
        </div>
      </div>
    </div>
  );
};