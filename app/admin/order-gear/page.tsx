"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaShoppingCart,
  FaPlus,
  FaMinus,
  FaTrash,
  FaUserTie,
  FaCheckCircle,
  FaSearch,
  FaImage,
  FaWhatsapp,
  FaArrowRight,
} from "react-icons/fa";
import {
  DemoAdminUser,
  getDemoAdminUser,
  getInstructors,
  getStoreProducts,
  saveOrder,
} from "@/lib/adminStore";
import {
  InstructorAccount,
  OrderItem,
  StoreOrder,
  StoreProduct,
} from "@/lib/types";

interface CartLine {
  key: string;
  productId: number;
  name: string;
  size: string;
  qty: number;
  instructorPrice: number;
  sellingPrice: number;
}

export default function AdminOrderGearPage() {
  const [user, setUser] = useState<DemoAdminUser | null>(null);
  const [instructorAccount, setInstructorAccount] =
    useState<InstructorAccount | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedSizes, setSelectedSizes] = useState<Record<number, string>>({});
  const [sizeErrors, setSizeErrors] = useState<Record<number, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const [cart, setCart] = useState<CartLine[]>([]);
  const [contactPhone, setContactPhone] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [placedOrder, setPlacedOrder] = useState<StoreOrder | null>(null);

  useEffect(() => {
    const activeUser = getDemoAdminUser();
    setUser(activeUser);
    setProducts(getStoreProducts());

    if (activeUser) {
      const matched = getInstructors().find(
        (ins) =>
          (activeUser.instructor_id && ins.id === activeUser.instructor_id) ||
          (activeUser.instructor_code &&
            ins.instructor_code.toUpperCase() ===
              activeUser.instructor_code.toUpperCase()) ||
          ins.email.toLowerCase() === activeUser.email.toLowerCase()
      );
      if (matched) {
        setInstructorAccount(matched);
        setContactPhone(matched.phone);
      }
    }
  }, []);

  const categories = Array.from(new Set(products.map((p) => p.category)));

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    const matchesCat =
      categoryFilter === "all" || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const addToOrder = (product: StoreProduct) => {
    const hasSizes = product.sizes && product.sizes.length > 0;
    const size = selectedSizes[product.id];
    if (hasSizes && !size) {
      setSizeErrors((prev) => ({ ...prev, [product.id]: true }));
      return;
    }

    const finalSize = hasSizes ? size : "N/A";
    const key = `${product.id}::${finalSize}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          size: finalSize,
          qty: 1,
          instructorPrice: product.instructor_price,
          sellingPrice: product.price,
        },
      ];
    });
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const removeLine = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const instructorTotal = cart.reduce(
    (sum, item) => sum + item.instructorPrice * item.qty,
    0
  );
  const officialSellingTotal = cart.reduce(
    (sum, item) => sum + item.sellingPrice * item.qty,
    0
  );
  const totalMargin = Math.max(0, officialSellingTotal - instructorTotal);
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);

  const handlePlaceOrder = (e: React.FormEvent, openWhatsApp = false) => {
    e.preventDefault();
    if (cart.length === 0 || !user) return;

    const year = new Date().getFullYear();
    const orderId = `ORD-${year}-${String(Date.now()).slice(-4)}`;
    const instructorCode =
      instructorAccount?.instructor_code ||
      user.instructor_code ||
      "SWK-INS-001";
    const instructorName = instructorAccount?.name || user.name;
    const dojoBranch =
      instructorAccount?.dojo_name ||
      user.dojo_name ||
      "Hombo Dojo - Piliyandala";
    const phone = contactPhone.trim() || instructorAccount?.phone || "—";

    const items: OrderItem[] = cart.map((c) => ({
      name: c.name,
      size: c.size,
      qty: c.qty,
      price: c.instructorPrice,
      regular_price: c.sellingPrice,
    }));

    const newOrder: StoreOrder = {
      id: orderId,
      order_type: "instructor",
      pricing_tier: "instructor",
      instructor_id: instructorAccount?.id || user.instructor_id,
      instructor_code: instructorCode,
      player_name: instructorName,
      contact_number: phone,
      dojo_branch: dojoBranch,
      sensei_name: instructorName,
      items,
      total_amount: instructorTotal,
      status: "pending",
      notes: orderNote.trim() || undefined,
      created_at: new Date().toISOString(),
    };

    saveOrder(newOrder);
    // Notify topbar bell immediately in same tab
    window.dispatchEvent(new Event("storage"));

    if (openWhatsApp) {
      const phoneNumber = "94774488092";
      let msg = `🥋 *INSTRUCTOR GEAR ORDER (Instructor Price)*%0a%0a`;
      msg += `*Order ID:* ${orderId}%0a`;
      msg += `*Instructor:* ${instructorName} (${instructorCode})%0a`;
      msg += `*Dojo Branch:* ${dojoBranch}%0a`;
      msg += `*Contact:* ${phone}%0a%0a`;
      msg += `*🛒 Items:*%0a`;
      items.forEach((it, idx) => {
        const sz = it.size !== "N/A" ? ` (Size: ${it.size})` : "";
        msg += `${idx + 1}. ${it.name}${sz} — ${it.qty} x Rs.${it.price.toLocaleString()}%0a`;
      });
      msg += `%0a*Instructor Total Payable: Rs. ${instructorTotal.toLocaleString()}*`;
      msg += `%0a*(Official Selling Value: Rs. ${officialSellingTotal.toLocaleString()})*`;
      if (orderNote.trim()) {
        msg += `%0a*Note:* ${encodeURIComponent(orderNote.trim())}`;
      }
      window.open(`https://wa.me/${phoneNumber}?text=${msg}`, "_blank");
    }

    setPlacedOrder(newOrder);
    setCart([]);
    setOrderNote("");
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c0f0d] text-white p-6 rounded-3xl border border-zinc-800 shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 bg-amber-400 text-zinc-950 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
              <FaUserTie /> Instructor Pricing Active
            </span>
            {(instructorAccount?.instructor_code || user?.instructor_code) && (
              <span className="font-mono text-xs text-emerald-400 font-bold">
                {instructorAccount?.instructor_code || user?.instructor_code}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Order Dojo Gear
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Ordering directly as{" "}
            <strong className="text-white">
              {instructorAccount?.name || user?.name}
            </strong>{" "}
            ({instructorAccount?.dojo_name || user?.dojo_name}). Your order is automatically tagged to your account for the Chief Instructor.
          </p>
        </div>

        <Link
          href="/admin/orders"
          className="relative z-10 inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-full text-xs font-semibold transition-colors shrink-0 self-start sm:self-center"
        >
          View My Orders <FaArrowRight className="text-[10px]" />
        </Link>
      </div>

      {/* Order Confirmation Banner */}
      {placedOrder && (
        <div className="bg-[#e3f7ea] border border-[#b9e8ca] text-[#045c26] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <FaCheckCircle className="text-dojo-green text-lg shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold">
                Order {placedOrder.id} submitted to Chief Instructor!
              </p>
              <p className="text-xs mt-0.5 opacity-85">
                Placed under {placedOrder.player_name} ({placedOrder.instructor_code}) •{" "}
                <strong>Rs. {placedOrder.total_amount.toLocaleString()}</strong> (Instructor Price)
              </p>
            </div>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 bg-dojo-green hover:bg-[#048436] text-white px-4 py-2 rounded-xl text-xs font-semibold shrink-0 self-start sm:self-center"
          >
            Track in Orders →
          </Link>
        </div>
      )}

      {/* Main Split: Products Catalog (8 cols) + Live Order Cart (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Products Catalog */}
        <div className="xl:col-span-8 space-y-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-3 bg-white p-3.5 rounded-2xl border border-gray-200/70 shadow-xs">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xs" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search uniforms, gloves, guards, t-shirts..."
                className="w-full pl-9 pr-3 py-2 bg-[#f4f6f8] border border-gray-200 rounded-xl text-sm outline-none focus:border-dojo-green focus:bg-white"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 bg-[#f4f6f8] border border-gray-200 rounded-xl text-xs font-semibold text-zinc-700 outline-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const margin = product.price - product.instructor_price;
              const hasSizeErr = sizeErrors[product.id];

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-3xl border border-gray-200/70 shadow-xs overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative h-40 bg-gray-100 overflow-hidden">
                      {product.image && !failedImages[product.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={product.name}
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [product.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 gap-1">
                          <FaImage className="text-2xl" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">
                            {product.category}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 space-y-3">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          {product.category}
                        </span>
                        <h3 className="text-sm font-semibold text-zinc-950 leading-snug mt-0.5">
                          {product.name}
                        </h3>
                      </div>

                      {/* Dual Pricing Box */}
                      <div className="space-y-1.5">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-dojo-green block">
                            Instructor Price
                          </span>
                          <p className="text-xl font-bold text-dojo-green leading-none">
                            Rs. {product.instructor_price.toLocaleString()}
                          </p>
                        </div>

                        <div className="flex items-center justify-between bg-[#f4f6f8] border border-gray-200/80 rounded-xl px-3 py-1.5 text-[11px]">
                          <span className="text-zinc-500">
                            Selling Price:{" "}
                            <strong className="text-zinc-900">
                              Rs. {product.price.toLocaleString()}
                            </strong>
                          </span>
                          {margin > 0 && (
                            <span className="font-bold text-[#047a32]">
                              +Rs. {margin.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 space-y-2.5">
                    {product.sizes && product.sizes.length > 0 && (
                      <div>
                        <select
                          value={selectedSizes[product.id] || ""}
                          onChange={(e) => {
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }));
                            setSizeErrors((prev) => ({
                              ...prev,
                              [product.id]: false,
                            }));
                          }}
                          className={`w-full p-2 rounded-xl border text-xs font-semibold outline-none cursor-pointer ${
                            hasSizeErr
                              ? "border-dojo-red bg-red-50 text-dojo-red"
                              : "border-gray-200 bg-[#f4f6f8] text-zinc-800 focus:border-zinc-900"
                          }`}
                        >
                          <option value="" disabled>
                            Select Size
                          </option>
                          {product.sizes.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        {hasSizeErr && (
                          <p className="text-[10px] font-bold text-dojo-red mt-1">
                            Please select a size
                          </p>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => addToOrder(product)}
                      className="w-full bg-[#101311] hover:bg-black text-white py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FaPlus className="text-[10px] text-dojo-green" /> Add to Order
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Sticky Instructor Order Cart */}
        <div className="xl:col-span-4 xl:sticky xl:top-24 bg-white rounded-3xl border border-gray-200/70 shadow-xs overflow-hidden">
          <div className="px-5 py-4 bg-[#f8f9fb] border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-950 flex items-center gap-2">
              <FaShoppingCart className="text-dojo-green" />
              Your Instructor Order
            </h2>
            <span className="text-[11px] font-bold bg-[#e3f7ea] text-[#047a32] px-2.5 py-0.5 rounded-full">
              {totalQty} item{totalQty === 1 ? "" : "s"}
            </span>
          </div>

          <form onSubmit={(e) => handlePlaceOrder(e, false)} className="p-5 space-y-4">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-400 space-y-2">
                <FaShoppingCart className="text-3xl mx-auto text-gray-200" />
                <p>Select items from the catalog to build your instructor order.</p>
              </div>
            ) : (
              <>
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {cart.map((line) => (
                    <div
                      key={line.key}
                      className="bg-[#f4f6f8] rounded-2xl p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-900 truncate">
                          {line.name}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          {line.size !== "N/A" ? `Size: ${line.size} • ` : ""}
                          <strong className="text-dojo-green">
                            Rs. {line.instructorPrice.toLocaleString()}
                          </strong>{" "}
                          (Sell: Rs. {line.sellingPrice.toLocaleString()})
                        </p>
                      </div>

                      <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-lg border border-gray-200 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(line.key, -1)}
                          className="text-zinc-500 hover:text-dojo-red cursor-pointer"
                        >
                          <FaMinus className="text-[9px]" />
                        </button>
                        <span className="text-xs font-bold w-4 text-center">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(line.key, 1)}
                          className="text-zinc-500 hover:text-dojo-green cursor-pointer"
                        >
                          <FaPlus className="text-[9px]" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeLine(line.key)}
                        className="p-1.5 text-zinc-400 hover:text-dojo-red cursor-pointer"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-2 border-t border-gray-100 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                      Contact Number *
                    </label>
                    <input
                      required
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="0771234567"
                      className="w-full px-3 py-2 bg-[#f4f6f8] border border-gray-200 rounded-xl font-semibold outline-none focus:border-dojo-green focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                      Note for Chief Instructor (Optional)
                    </label>
                    <input
                      type="text"
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="e.g. Need before Saturday class"
                      className="w-full px-3 py-2 bg-[#f4f6f8] border border-gray-200 rounded-xl outline-none focus:border-dojo-green focus:bg-white"
                    />
                  </div>
                </div>

                {/* Totals */}
                <div className="bg-[#f8f9fb] border border-gray-200/80 rounded-2xl p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-zinc-500">
                    <span>Official Selling Value</span>
                    <span>Rs. {officialSellingTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[#047a32] font-semibold">
                    <span>Instructor Margin</span>
                    <span>+Rs. {totalMargin.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-gray-200">
                    <span className="font-bold text-zinc-900">
                      Instructor Payable
                    </span>
                    <span className="text-xl font-bold text-zinc-950">
                      Rs. {instructorTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="submit"
                    className="w-full bg-dojo-green hover:bg-[#048436] text-white font-semibold text-xs py-3.5 rounded-xl transition-colors cursor-pointer shadow-sm"
                  >
                    Place Instructor Order Directly
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handlePlaceOrder(e, true)}
                    className="w-full bg-[#101311] hover:bg-black text-white font-semibold text-xs py-3 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <FaWhatsapp className="text-dojo-green text-sm" /> Place &amp; Notify on WhatsApp
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
