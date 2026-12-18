"use client";

import { useEffect, useState } from "react";
import {
  FaBoxOpen,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSearch,
  FaUpload,
  FaImage,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  deleteStoreProduct,
  getStoreProducts,
  saveStoreProduct,
} from "@/lib/adminStore";
import { StoreProduct } from "@/lib/types";
import { compressImageFile } from "@/lib/imageUpload";

const CATEGORIES = ["Uniforms", "Protection", "Apparel", "Accessories", "Belts"];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<number, boolean>>({});
  const [previewImgError, setPreviewImgError] = useState(false);
  const [form, setForm] = useState({
    id: 0,
    name: "",
    category: "Uniforms",
    price: 5000,
    instructor_price: 4000,
    sizesText: "S, M, L, XL",
    image: "",
  });

  useEffect(() => {
    setProducts(getStoreProducts());
  }, []);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    const matchesCat = categoryFilter === "all" || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const openAddModal = () => {
    const nextId = products.reduce((max, p) => (p.id > max ? p.id : max), 0) + 1;
    setEditingId(null);
    setPreviewImgError(false);
    setForm({
      id: nextId,
      name: "",
      category: "Uniforms",
      price: 5000,
      instructor_price: 4000,
      sizesText: "S, M, L, XL",
      image: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (product: StoreProduct) => {
    setEditingId(product.id);
    setPreviewImgError(false);
    setForm({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      instructor_price: product.instructor_price,
      sizesText: product.sizes.join(", "),
      image: product.image || "",
    });
    setModalOpen(true);
  };

  const handleProductImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingImg(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.82);
      setPreviewImgError(false);
      setForm((prev) => ({ ...prev, image: compressed }));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const sizes = form.sizesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: StoreProduct = {
      id: form.id,
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price) || 0,
      instructor_price: Number(form.instructor_price) || 0,
      sizes,
      image: form.image.trim(),
    };

    setProducts(saveStoreProduct(payload));
    setFailedThumbIds((prev) => ({ ...prev, [payload.id]: false }));
    setModalOpen(false);
  };

  const handleDelete = (product: StoreProduct) => {
    if (confirm(`Delete product "${product.name}" from the Store?`)) {
      setProducts(deleteStoreProduct(product.id));
    }
  };

  const liveMargin = (Number(form.price) || 0) - (Number(form.instructor_price) || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 uppercase italic tracking-tight">
            Store <span className="text-dojo-green">Products</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage store items, official selling prices, instructor wholesale prices, and available sizes.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer shrink-0"
        >
          <FaPlus /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search product name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-zinc-900"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table / Mobile Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white p-14 rounded-2xl border border-gray-100 text-center text-gray-400 text-sm font-medium">
          No products found.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    <th className="p-4">Product</th>
                    <th className="p-4">Selling Price</th>
                    <th className="p-4">Instructor Price</th>
                    <th className="p-4">Margin</th>
                    <th className="p-4">Sizes</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filtered.map((product) => {
                    const margin = product.price - product.instructor_price;
                    return (
                      <tr key={product.id} className="hover:bg-gray-50/70">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                              {product.image && !failedThumbIds[product.id] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  onError={() =>
                                    setFailedThumbIds((prev) => ({
                                      ...prev,
                                      [product.id]: true,
                                    }))
                                  }
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FaImage className="text-gray-300 text-base" />
                              )}
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase text-gray-400">
                                {product.category}
                              </span>
                              <div className="font-bold text-zinc-950">
                                {product.name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-black text-zinc-900">
                          Rs. {product.price.toLocaleString()}
                        </td>
                        <td className="p-4 font-black text-emerald-700">
                          Rs. {product.instructor_price.toLocaleString()}
                        </td>
                        <td className="p-4">
                          <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                            +Rs. {margin.toLocaleString()}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-gray-500 max-w-xs">
                          {product.sizes.length > 0 ? product.sizes.join(", ") : "Standard"}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openEditModal(product)}
                              className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
                              title="Edit Product"
                            >
                              <FaEdit className="text-xs" />
                            </button>
                            <button
                              onClick={() => handleDelete(product)}
                              className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                              title="Delete Product"
                            >
                              <FaTrash className="text-xs" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((product) => {
              const margin = product.price - product.instructor_price;
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                      {product.image && !failedThumbIds[product.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={product.name}
                          onError={() =>
                            setFailedThumbIds((prev) => ({
                              ...prev,
                              [product.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FaImage className="text-gray-300 text-lg" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-black uppercase text-gray-400">
                        {product.category}
                      </span>
                      <h3 className="font-bold text-zinc-950 text-sm leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                        Sizes:{" "}
                        {product.sizes.length > 0
                          ? product.sizes.join(", ")
                          : "Standard"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-gray-50 rounded-xl p-2.5 text-center">
                    <div>
                      <p className="text-[9px] font-bold uppercase text-gray-400">
                        Selling
                      </p>
                      <p className="text-xs font-black text-zinc-900 mt-0.5">
                        Rs. {product.price.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase text-emerald-600">
                        Instructor
                      </p>
                      <p className="text-xs font-black text-emerald-700 mt-0.5">
                        Rs. {product.instructor_price.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase text-gray-400">
                        Margin
                      </p>
                      <p className="text-xs font-bold text-emerald-700 mt-0.5">
                        +Rs. {margin.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                    <button
                      onClick={() => openEditModal(product)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-100 text-gray-700 hover:bg-zinc-900 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FaEdit className="text-xs" /> Edit Product
                    </button>
                    <button
                      onClick={() => handleDelete(product)}
                      className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                      title="Delete Product"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                <FaBoxOpen className="text-dojo-green" />
                {editingId ? "Edit" : "Add"} Store Product
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 space-y-4 overflow-y-auto text-sm"
            >
              {/* Product Image Upload & URL */}
              <div className="flex items-center gap-4 bg-gray-50 border border-gray-200 p-3.5 rounded-2xl">
                <div className="h-20 w-20 rounded-xl bg-white border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                  {form.image && !previewImgError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.image}
                      alt="Product preview"
                      onError={() => setPreviewImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FaImage className="text-2xl text-gray-300" />
                  )}
                </div>

                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 bg-dojo-black hover:bg-black text-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors">
                      <FaUpload className="text-[10px] text-dojo-green" />
                      <span>
                        {uploadingImg ? "Processing..." : "Upload Image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImg}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          void handleProductImageUpload(f);
                        }}
                        className="hidden"
                      />
                    </label>

                    {form.image && (
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...form, image: "" });
                          setPreviewImgError(false);
                        }}
                        className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={form.image.startsWith("data:") ? "" : form.image}
                    onChange={(e) => {
                      setPreviewImgError(false);
                      setForm({ ...form, image: e.target.value });
                    }}
                    placeholder="Or paste image URL (https://... or /store/gi.jpg)"
                    className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Product Name *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Seishinwakai Karate Gi"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Official Selling Price (Rs.) *
                  </label>
                  <input
                    required
                    min={0}
                    type="number"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: Number(e.target.value) })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold outline-none focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Instructor Price (Rs.) *
                  </label>
                  <input
                    required
                    min={0}
                    type="number"
                    value={form.instructor_price}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        instructor_price: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-emerald-700 outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5 text-xs font-bold text-emerald-800 flex justify-between">
                <span>Instructor Margin per Unit</span>
                <span>Rs. {liveMargin.toLocaleString()}</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Sizes (comma-separated, leave blank if one size)
                </label>
                <input
                  type="text"
                  placeholder="e.g. S, M, L, XL or 140cm, 150cm, 160cm"
                  value={form.sizesText}
                  onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 cursor-pointer"
                >
                  {editingId ? "Save Changes" : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
