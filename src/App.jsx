import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import "./app.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5005";

const emptyForm = { name: "", price: "", category: "", description: "", image: "" };

export default function App() {
  const [products, setProducts]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch]         = useState("");
  const [category, setCategory]     = useState("");
  const [form, setForm]             = useState(emptyForm);
  const [editId, setEditId]         = useState(null);
  const [showModal, setShowModal]   = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/products`, {
        params: { search, category }
      });
      setProducts(res.data);
    } catch {
      setError("Failed to load products. Is the backend running?");
    }
  }, [search, category]);

  const loadCategories = async () => {
    try {
      const res = await axios.get(`${API}/api/products/categories`);
      setCategories(res.data);
    } catch {}
  };

  const seedData = async () => {
    await axios.post(`${API}/api/products/seed`);
    load();
    loadCategories();
  };

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCategories();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openAdd = () => {
    setForm(emptyForm);
    setEditId(null);
    setError("");
    setShowModal(true);
  };

  const openEdit = (product) => {
    setForm({
      name:        product.name,
      price:       product.price,
      category:    product.category,
      description: product.description,
      image:       product.image || "",
    });
    setEditId(product._id);
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (Number(form.price) <= 0) {
      setError("Price must be greater than 0");
      return;
    }
    const payload = { ...form, price: Number(form.price) };
    setLoading(true);
    try {
      if (editId) {
        await axios.put(`${API}/api/products/${editId}`, payload);
      } else {
        await axios.post(`${API}/api/products`, payload);
      }
      closeModal();
      load();
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await axios.delete(`${API}/api/products/${id}`);
      load();
      loadCategories();
    } catch {
      setError("Failed to delete product.");
    }
  };

  return (
    <div className="app-container">

      {/* Header */}
      <header className="catalog-header">
        <h1>🛍️ Product Catalog</h1>

        {/* Search & Filter */}
        <div className="filter-bar">
          <input
            className="search-input"
            placeholder="🔍 Search products..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="category-select"
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button className="add-btn" onClick={openAdd}>➕ Add Product</button>
          <button className="seed-btn" onClick={seedData}>🌱 Seed Data</button>
        </div>
      </header>

      {/* Error */}
      {error && !showModal && (
        <div className="error-banner">{error}</div>
      )}

      {/* Stats */}
      <div className="stats-bar">
        <span>Total Products: <strong>{products.length}</strong></span>
        {category && <span>Category: <strong>{category}</strong></span>}
        {search && <span>Search: <strong>"{search}"</strong></span>}
      </div>

      {/* Product Grid */}
      <main className="product-grid">
        {products.length === 0 ? (
          <div className="empty-state">
            <p>📭 No products found.</p>
            <p>Click <strong>Seed Data</strong> to add sample products or <strong>Add Product</strong> to create one!</p>
          </div>
        ) : (
          products.map(p => (
            <div key={p._id} className="product-card">
              <div className="card-image">
                {p.image
                  ? <img src={p.image} alt={p.name} />
                  : <div className="no-image">🖼️</div>
                }
              </div>
              <div className="card-body">
                <span className="category-tag">{p.category}</span>
                <h3 className="product-name">{p.name}</h3>
                <p className="product-desc">{p.description || "No description"}</p>
                <p className="product-price">Rs. {p.price.toLocaleString()}</p>
              </div>
              <div className="card-actions">
                <button className="edit-btn" onClick={() => openEdit(p)}>✏️ Edit</button>
                <button className="delete-btn" onClick={() => remove(p._id)}>🗑️ Delete</button>
              </div>
            </div>
          ))
        )}
      </main>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editId ? "✏️ Edit Product" : "➕ Add Product"}</h2>
            {error && <div className="error-banner">{error}</div>}
            <form onSubmit={handleSubmit} className="modal-form">
              <input name="name" placeholder="Product Name" value={form.name} onChange={handleChange} required />
              <input name="price" type="number" placeholder="Price (Rs.)" value={form.price} onChange={handleChange} required />
              <input name="category" placeholder="Category" value={form.category} onChange={handleChange} required />
              <input name="description" placeholder="Description" value={form.description} onChange={handleChange} />
              <input name="image" placeholder="Image URL (optional)" value={form.image} onChange={handleChange} />
              <div className="modal-btns">
                <button type="submit" className="save-btn" disabled={loading}>
                  {loading ? "Saving..." : editId ? "Update" : "Add Product"}
                </button>
                <button type="button" className="cancel-btn" onClick={closeModal}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}