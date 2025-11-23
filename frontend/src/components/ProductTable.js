// src/components/ProductTable.js - minimal Product Table component skeleton
import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function ProductTable() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const res = await axios.get('/api/products'); // assumes CRA proxy or same origin
        if (mounted) setProducts(res.data || []);
      } catch (err) {
        console.error('Failed fetching products:', err);
        if (mounted) setError(err.message || 'Failed to load products');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchProducts();
    return () => { mounted = false; };
  }, []);

  return (
    <div className='p-4'>
      <h2 className='text-xl mb-4'>Products</h2>
      {loading && <p>Loading products…</p>}
      {error && <p className='text-red-600'>Error: {error}</p>}
      {!loading && !error && products.length === 0 && <p>No products found.</p>}
      {!loading && !error && products.length > 0 && (
        <table className='min-w-full'>
          <thead>
            <tr>
              <th>Name</th><th>Category</th><th>Stock</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>{p.stock}</td>
                <td>{p.stock === 0 ? 'Out of Stock' : 'In Stock'}</td>
                <td><button type='button'>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
