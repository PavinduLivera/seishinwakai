"use client";

import { useEffect, useState } from "react";
import {
  FaShoppingCart,
  FaPlus,
  FaMinus,
  FaTrash,
  FaWhatsapp,
  FaTimes,
  FaSearch,
  FaArrowLeft,
  FaQrcode,
  FaUserTie,
  FaUserGraduate,
  FaCheckCircle,
  FaSignOutAlt,
  FaLock,
  FaExclamationCircle,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  authenticateInstructor,
  getDemoAdminUser,
  getInstructors,
  getLoggedInInstructor,
  getPlayers,
  getStoreProducts,
  saveOrder,
  setLoggedInInstructor,
} from "@/lib/adminStore";
import {
  InstructorAccount,
  OrderItem,
  Player,
  StoreOrder,
  StoreProduct,
} from "@/lib/types";
import { resolveStoreBuyerIdentity } from "@/lib/qrIdentity";
import QrScannerModal from "../components/QrScannerModal";

interface CartItem {
  cartId: number;
  productId: number;
  name: string;
  size: string;
  qty: number;
  standardPrice: number;
  instructorPrice: number;
}

export default function StorePage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);

  // Logged-in Instructor Account (persisted in localStorage)
  const [loggedInInstructor, setLoggedInInstructorState] =
    useState<InstructorAccount | null>(null);

  // Instructor Login Modal state
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Cart & Storefront state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<Record<number, string>>({});
  const [sizeErrors, setSizeErrors] = useState<Record<number, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "form">("cart");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Player / Parent identification inside Checkout Drawer
  const [memberNoInput, setMemberNoInput] = useState("");
  const [verifiedPlayer, setVerifiedPlayer] = useState<Player | null>(null);
  const [playerVerifyError, setPlayerVerifyError] = useState("");
  const [contactNumber, setContactNumber] = useState("");

  // QR Scanner context: either logging in an Instructor OR identifying a Student during checkout
  const [scannerMode, setScannerMode] = useState<"instructor" | "player" | null>(
    null
  );
  const [lastOrderBanner, setLastOrderBanner] = useState<string>("");

  useEffect(() => {
    const syncStore = () => {
      const liveInstructors = getInstructors();
      setProducts(getStoreProducts());
      setPlayers(getPlayers());
      setInstructors(liveInstructors);

      let activeInstructor = getLoggedInInstructor();
      if (!activeInstructor) {
        const portalUser = getDemoAdminUser();
        if (portalUser?.instructor_id || portalUser?.instructor_code) {
          activeInstructor =
            liveInstructors.find(
              (ins) =>
                ins.id === portalUser.instructor_id ||
                ins.instructor_code === portalUser.instructor_code
            ) ?? null;
        }
      }
      if (activeInstructor) {
        setLoggedInInstructorState(activeInstructor);
        setContactNumber((prev) => prev || activeInstructor!.phone);
      }
    };
    syncStore();
    window.addEventListener("storage", syncStore);
    return () => window.removeEventListener("storage", syncStore);
  }, []);

  const isInstructorMode = loggedInInstructor !== null;

  // --- Instructor Account Login / Logout ---
  const handleInstructorLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const { instructor, error } = authenticateInstructor(
      loginIdentifier,
      loginPassword
    );
    if (error || !instructor) {
      setLoginError(error || "Invalid credentials.");
      return;
    }
    setLoggedInInstructorState(instructor);
    setVerifiedPlayer(null);
    setContactNumber(instructor.phone);
    setLoginModalOpen(false);
    setLoginIdentifier("");
    setLoginPassword("");
  };

  const handleInstructorLogout = () => {
    setLoggedInInstructor(null);
    setLoggedInInstructorState(null);
    setContactNumber(verifiedPlayer?.phone || "");
  };

  // --- Student Member Identification (for Player / Parent checkout) ---
  const handleVerifyPlayer = (rawCode?: string) => {
    const code = (rawCode ?? memberNoInput).trim();
    const { buyer, error } = resolveStoreBuyerIdentity(
      code,
      players,
      instructors
    );
    if (error || !buyer) {
      setPlayerVerifyError(
        error || "Student Member Number not found. Please check and try again."
      );
      return;
    }
    if (buyer.type === "instructor") {
      setPlayerVerifyError(
        "That is an Instructor ID. Please use 'Instructor Login' at the top of the store to log in with your Instructor account."
      );
      return;
    }
    setVerifiedPlayer(buyer.player);
    setMemberNoInput(buyer.player.reg_no);
    setContactNumber(buyer.player.phone);
    setPlayerVerifyError("");
  };

  const handleQrScanned = (decodedText: string) => {
    const mode = scannerMode;
    setScannerMode(null);

    if (mode === "instructor") {
      const { buyer, error } = resolveStoreBuyerIdentity(
        decodedText,
        players,
        instructors
      );
      if (error || !buyer || buyer.type !== "instructor") {
        setLoginError(
          error || "That QR code is not a valid active Instructor QR ID."
        );
        return;
      }
      setLoggedInInstructor(buyer.instructor);
      setLoggedInInstructorState(buyer.instructor);
      setVerifiedPlayer(null);
      setContactNumber(buyer.instructor.phone);
      setLoginModalOpen(false);
      setLoginError("");
      return;
    }

    if (mode === "player") {
      setMemberNoInput(decodedText);
      handleVerifyPlayer(decodedText);
    }
  };

  // --- Products & Cart ---
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSizeChange = (productId: number, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
    setSizeErrors((prev) => ({ ...prev, [productId]: false }));
  };

  const addToCart = (product: StoreProduct) => {
    const hasSizes = product.sizes && product.sizes.length > 0;
    const size = selectedSizes[product.id];

    if (hasSizes && !size) {
      setSizeErrors((prev) => ({ ...prev, [product.id]: true }));
      return;
    }

    const finalSize = hasSizes ? size : "N/A";

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && item.size === finalSize
      );
      if (existing) {
        return prev.map((item) =>
          item.cartId === existing.cartId
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          cartId: Date.now() + Math.floor(Math.random() * 1000),
          productId: product.id,
          name: product.name,
          size: finalSize,
          qty: 1,
          standardPrice: product.price,
          instructorPrice: product.instructor_price,
        },
      ];
    });

    setCheckoutStep("cart");
    setIsCartOpen(true);
  };

  const updateQty = (cartId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cartId === cartId) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const removeFromCart = (cartId: number) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const getActiveUnitPrice = (item: CartItem) =>
    isInstructorMode ? item.instructorPrice : item.standardPrice;

  const cartTotal = cart.reduce(
    (sum, item) => sum + getActiveUnitPrice(item) * item.qty,
    0
  );
  const sellingCartTotal = cart.reduce(
    (sum, item) => sum + item.standardPrice * item.qty,
    0
  );
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const canSubmitOrder = isInstructorMode
    ? Boolean(loggedInInstructor && contactNumber.trim())
    : Boolean(verifiedPlayer && contactNumber.trim());

  const submitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitOrder) {
      if (!isInstructorMode && !verifiedPlayer) {
        setPlayerVerifyError(
          "Please enter your Student Member Number or scan the Student QR first."
        );
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const year = new Date().getFullYear();
      const orderId = `ORD-${year}-${String(Date.now()).slice(-4)}`;

      const orderItems: OrderItem[] = cart.map((item) => ({
        name: item.name,
        size: item.size,
        qty: item.qty,
        price: getActiveUnitPrice(item),
        regular_price: item.standardPrice,
      }));

      const isInstructor = Boolean(loggedInInstructor);
      const buyerName = isInstructor
        ? loggedInInstructor!.name
        : verifiedPlayer!.full_name;
      const dojoBranch = isInstructor
        ? loggedInInstructor!.dojo_name
        : verifiedPlayer!.dojo_name;
      const senseiName = isInstructor
        ? loggedInInstructor!.name
        : verifiedPlayer!.sensei_name;

      const newOrder: StoreOrder = {
        id: orderId,
        order_type: isInstructor ? "instructor" : "player",
        pricing_tier: isInstructor ? "instructor" : "standard",
        player_id: isInstructor ? undefined : verifiedPlayer!.id,
        player_reg_no: isInstructor ? undefined : verifiedPlayer!.reg_no,
        instructor_id: isInstructor ? loggedInInstructor!.id : undefined,
        instructor_code: isInstructor
          ? loggedInInstructor!.instructor_code
          : undefined,
        player_name: buyerName,
        contact_number: contactNumber.trim(),
        dojo_branch: dojoBranch,
        sensei_name: senseiName,
        items: orderItems,
        total_amount: cartTotal,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      saveOrder(newOrder);

      // Build WhatsApp Order Message
      const phoneNumber = "94774488092";
      let message = isInstructor
        ? "🥋 *INSTRUCTOR STORE ORDER (Instructor Price)*%0a%0a"
        : "🥋 *PLAYER STORE ORDER*%0a%0a";

      message += `*Order ID:* ${orderId}%0a`;
      if (isInstructor) {
        message += `*Instructor ID:* ${loggedInInstructor!.instructor_code}%0a`;
        message += `*Instructor:* ${buyerName} (${loggedInInstructor!.rank})%0a`;
      } else {
        message += `*Member No:* ${verifiedPlayer!.reg_no}%0a`;
        message += `*Student:* ${buyerName} (${verifiedPlayer!.current_belt})%0a`;
      }
      message += `*Contact:* ${contactNumber.trim()}%0a`;
      message += `*Dojo:* ${dojoBranch}%0a`;
      if (!isInstructor) {
        message += `*Sensei:* ${senseiName}%0a`;
      }

      message += `%0a*🛒 Order Summary:*%0a`;
      orderItems.forEach((item, index) => {
        const sizeText = item.size !== "N/A" ? ` (Size: ${item.size})` : "";
        message += `${index + 1}. ${item.name}${sizeText} - ${item.qty} x Rs.${item.price.toLocaleString()}%0a`;
      });

      message += `%0a*Total Payable: Rs. ${cartTotal.toLocaleString()}*`;
      if (isInstructor) {
        message += `%0a*(Official Selling Value: Rs. ${sellingCartTotal.toLocaleString()})*`;
      }
      message += `%0a%0aPlease confirm my order.`;

      window.open(`https://wa.me/${phoneNumber}?text=${message}`, "_blank");

      setCart([]);
      setIsCartOpen(false);
      setCheckoutStep("cart");
      setLastOrderBanner(
        `Order ${orderId} placed under ${
          isInstructor
            ? `Instructor ${loggedInInstructor!.instructor_code} (${buyerName})`
            : `Member ${verifiedPlayer!.reg_no} (${buyerName})`
        } — Rs. ${cartTotal.toLocaleString()}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 pt-24">
      {/* Header & Controls */}
      <div className="max-w-7xl mx-auto px-6 mb-10 space-y-5">
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6">
          <div>
            <h4 className="text-red-600 font-black uppercase tracking-[0.4em] text-[10px] mb-3">
              Official Gear
            </h4>
            <h1 className="text-4xl md:text-5xl font-black text-black uppercase italic tracking-tighter">
              Dojo <span className="text-green-600">Store</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Search */}
            <div className="relative flex-1 md:w-72 md:flex-none">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FaSearch className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-full border border-gray-200 bg-white focus:border-red-600 focus:ring-2 focus:ring-red-100 outline-none transition-all text-sm font-medium"
              />
            </div>

            {/* Subtle Instructor Login Button (hidden once logged in) */}
            {!isInstructorMode && (
              <button
                type="button"
                onClick={() => {
                  setLoginError("");
                  setLoginModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-full border border-gray-200 bg-white hover:border-zinc-900 text-zinc-700 hover:text-black text-xs font-bold transition-all cursor-pointer shrink-0"
              >
                <FaUserTie className="text-zinc-500" /> Instructor Login
              </button>
            )}

            {/* Cart Icon */}
            <button
              onClick={() => {
                setIsCartOpen(true);
                setCheckoutStep("cart");
              }}
              className="relative bg-zinc-900 text-white p-4 rounded-full shadow-xl hover:bg-red-600 transition-all active:scale-95 shrink-0 cursor-pointer"
            >
              <FaShoppingCart className="text-xl" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] font-bold h-6 w-6 flex items-center justify-center rounded-full border-2 border-white shadow-sm">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Slim Logged-in Instructor Account Bar (ONLY shown when an Instructor is logged in) */}
        {loggedInInstructor && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-dojo-black text-white px-5 py-3.5 rounded-2xl shadow-md border border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-400/20 text-amber-300 shrink-0">
                <FaUserTie className="text-base" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-zinc-950 px-2 py-0.5 rounded-full">
                    Instructor Account
                  </span>
                  <span className="font-mono text-xs text-zinc-300 font-bold">
                    {loggedInInstructor.instructor_code}
                  </span>
                </div>
                <p className="text-sm font-black mt-0.5">
                  {loggedInInstructor.name}{" "}
                  <span className="text-xs font-medium text-zinc-400">
                    • {loggedInInstructor.dojo_name}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleInstructorLogout}
              className="inline-flex items-center justify-center gap-2 bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors self-start sm:self-center"
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        )}

        {/* Order Success Notification */}
        {lastOrderBanner && (
          <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 text-emerald-900 px-5 py-3.5 rounded-2xl text-xs sm:text-sm font-bold shadow-sm">
            <span className="flex items-center gap-2">
              <FaCheckCircle className="text-emerald-600 text-base shrink-0" />
              {lastOrderBanner}
            </span>
            <button
              onClick={() => setLastOrderBanner("")}
              className="p-1 text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <FaTimes />
            </button>
          </div>
        )}
      </div>

      {/* Products Grid */}
      <div className="max-w-7xl mx-auto px-6">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <FaSearch className="text-4xl mx-auto mb-4 opacity-50" />
            <p className="font-bold">
              No products found for &ldquo;{searchQuery}&rdquo;
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const hasError = sizeErrors[product.id];
              const margin = product.price - product.instructor_price;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col group"
                >
                  {/* Image Box */}
                  <div className="relative h-56 w-full bg-gray-100 overflow-hidden">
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
                      <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                        <span className="text-xs font-bold uppercase tracking-widest">
                          {product.category}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Details Box */}
                  <div className="p-5 flex flex-col flex-grow justify-between">
                    <div>
                      <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                        {product.category}
                      </span>
                      <h3 className="text-base font-bold text-gray-900 mb-2 leading-tight line-clamp-2">
                        {product.name}
                      </h3>

                      {isInstructorMode ? (
                        <div className="mb-4 space-y-2">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
                              Your Instructor Price
                            </span>
                            <p className="text-emerald-700 font-black text-xl leading-tight">
                              Rs. {product.instructor_price.toLocaleString()}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                            <div>
                              <span className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">
                                Selling Price
                              </span>
                              <span className="text-xs font-black text-zinc-900">
                                Rs. {product.price.toLocaleString()}
                              </span>
                            </div>
                            {margin > 0 && (
                              <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                +Rs. {margin.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-red-600 font-black text-lg mb-4">
                          Rs. {product.price.toLocaleString()}
                        </p>
                      )}
                    </div>

                    <div>
                      {/* Size Selector */}
                      {product.sizes && product.sizes.length > 0 && (
                        <div className="mb-4">
                          <select
                            className={`w-full p-2.5 border rounded-lg text-sm text-gray-700 outline-none transition-all cursor-pointer ${
                              hasError
                                ? "border-red-500 bg-red-50 focus:ring-2 focus:ring-red-100 ring-2 ring-red-200"
                                : "border-gray-200 focus:border-zinc-900"
                            }`}
                            value={selectedSizes[product.id] || ""}
                            onChange={(e) =>
                              handleSizeChange(product.id, e.target.value)
                            }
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
                          {hasError && (
                            <p className="text-red-600 text-[10px] font-bold mt-1.5 animate-pulse">
                              * Please select a size first!
                            </p>
                          )}
                        </div>
                      )}

                      <button
                        onClick={() => addToCart(product)}
                        className="w-full bg-zinc-900 text-white hover:bg-black font-black text-xs uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================== */}
      {/* INSTRUCTOR ACCOUNT LOGIN MODAL             */}
      {/* ========================================== */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-dojo-black text-white p-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                  <FaUserTie className="text-amber-400" /> Instructor{" "}
                  <span className="text-amber-400">Login</span>
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Sign in to view Instructor Prices &amp; Official Selling Prices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleInstructorLoginSubmit}
              className="p-6 space-y-4 text-sm"
            >
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Instructor ID or Email *
                </label>
                <input
                  required
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => {
                    setLoginIdentifier(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="e.g. SWK-INS-003 or pavindu@seishinwakai.lk"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Password *
                </label>
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="Enter your password"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                />
              </div>

              {loginError && (
                <p className="flex items-center gap-2 text-xs font-bold text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">
                  <FaExclamationCircle className="shrink-0" /> {loginError}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-dojo-black hover:bg-black text-white font-black text-xs uppercase tracking-widest py-3.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <FaLock className="text-amber-400" /> Sign In as Instructor
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-gray-200" />
                <span className="shrink mx-3 text-[10px] font-bold uppercase text-gray-400">
                  or
                </span>
                <div className="flex-grow border-t border-gray-200" />
              </div>

              <button
                type="button"
                onClick={() => setScannerMode("instructor")}
                className="w-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs uppercase tracking-wider py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <FaQrcode className="text-sm" /> Login with Instructor QR
              </button>

              {/* Demo Credentials Hint */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-[11px] text-gray-500 space-y-1">
                <p className="font-bold text-zinc-700 uppercase text-[10px]">
                  Demo Instructor Login:
                </p>
                <p className="font-mono">
                  ID: <strong className="text-zinc-900">SWK-INS-003</strong> (or{" "}
                  <strong className="text-zinc-900">SWK-INS-001</strong>)
                </p>
                <p className="font-mono">
                  Password: <strong className="text-zinc-900">instructor123</strong>
                </p>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* OVERLAY & CART / CHECKOUT DRAWER           */}
      {/* ========================================== */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsCartOpen(false)}
          />

          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-white z-10">
              <div className="flex items-center gap-3">
                {checkoutStep === "form" && (
                  <button
                    onClick={() => setCheckoutStep("cart")}
                    disabled={isSubmitting}
                    className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <FaArrowLeft className="text-sm" />
                  </button>
                )}
                <div>
                  <h2 className="text-xl font-black uppercase italic tracking-tight">
                    {checkoutStep === "cart"
                      ? "Your Cart"
                      : isInstructorMode
                      ? "Instructor Order"
                      : "Student Verification"}
                  </h2>
                  {isInstructorMode && (
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-600">
                      Instructor Pricing Active
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                disabled={isSubmitting}
                className="p-2 bg-gray-100 hover:bg-red-50 hover:text-red-600 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
              >
                <FaTimes />
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto">
              {checkoutStep === "cart" ? (
                <div className="p-6 space-y-4">
                  {cart.length === 0 ? (
                    <div className="h-40 flex flex-col items-center justify-center text-gray-400 space-y-4">
                      <FaShoppingCart className="text-6xl text-gray-200" />
                      <p className="font-medium text-sm">Your cart is empty.</p>
                    </div>
                  ) : (
                    cart.map((item) => {
                      const activePrice = getActiveUnitPrice(item);
                      return (
                        <div
                          key={item.cartId}
                          className="flex gap-4 items-center bg-gray-50 p-3 rounded-xl border border-gray-100"
                        >
                          <div className="flex-1">
                            <h4 className="text-sm font-bold text-gray-900 line-clamp-2">
                              {item.name}
                            </h4>
                            {item.size !== "N/A" && (
                              <span className="text-[10px] bg-zinc-200 text-zinc-800 px-2 py-0.5 rounded font-bold uppercase mt-1 inline-block">
                                Size: {item.size}
                              </span>
                            )}
                            <p
                              className={`font-bold text-sm mt-1 ${
                                isInstructorMode
                                  ? "text-emerald-700"
                                  : "text-red-600"
                              }`}
                            >
                              Rs. {activePrice.toLocaleString()}
                            </p>
                            {isInstructorMode && (
                              <p className="text-[10px] text-gray-500 font-semibold">
                                Selling Price: Rs.{" "}
                                {item.standardPrice.toLocaleString()}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-3 bg-white px-2 py-1 rounded-lg border border-gray-200 shadow-sm">
                            <button
                              onClick={() => updateQty(item.cartId, -1)}
                              className="text-gray-500 hover:text-red-600 cursor-pointer"
                            >
                              <FaMinus className="text-[10px]" />
                            </button>
                            <span className="text-xs font-bold w-4 text-center">
                              {item.qty}
                            </span>
                            <button
                              onClick={() => updateQty(item.cartId, 1)}
                              className="text-gray-500 hover:text-green-600 cursor-pointer"
                            >
                              <FaPlus className="text-[10px]" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.cartId)}
                            className="text-gray-400 hover:text-red-600 p-2 cursor-pointer"
                          >
                            <FaTrash className="text-sm" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="p-6 space-y-5">
                  {isInstructorMode && loggedInInstructor ? (
                    /* Logged-in Instructor Checkout */
                    <form
                      id="checkout-form"
                      onSubmit={submitOrder}
                      className="space-y-4"
                    >
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-zinc-950">
                          <FaUserTie /> Instructor Account Order
                        </span>
                        <p className="font-mono text-xs font-bold text-gray-600 pt-1">
                          Instructor ID: {loggedInInstructor.instructor_code}
                        </p>
                        <p className="text-base font-black text-zinc-950">
                          {loggedInInstructor.name}
                        </p>
                        <p className="text-xs text-gray-600">
                          Dojo:{" "}
                          <span className="font-bold text-zinc-900">
                            {loggedInInstructor.dojo_name}
                          </span>
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                          Contact Number *
                        </label>
                        <input
                          required
                          type="tel"
                          disabled={isSubmitting}
                          value={contactNumber}
                          onChange={(e) => setContactNumber(e.target.value)}
                          placeholder="e.g. 077 123 4567"
                          className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-zinc-900 focus:bg-white text-sm font-bold"
                        />
                      </div>
                    </form>
                  ) : !verifiedPlayer ? (
                    /* Player / Parent Student Identification */
                    <div className="space-y-4">
                      <div className="bg-gray-50 border border-gray-200 p-4 rounded-2xl space-y-3">
                        <div className="flex items-center gap-2 text-zinc-900">
                          <FaUserGraduate className="text-dojo-green" />
                          <h3 className="text-xs font-black uppercase tracking-wider">
                            Identify Student Member
                          </h3>
                        </div>
                        <p className="text-xs text-gray-500">
                          Enter the student&apos;s Member Number or scan their Seishinwakai QR ID card to place your order.
                        </p>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={memberNoInput}
                            onChange={(e) => {
                              setMemberNoInput(e.target.value);
                              setPlayerVerifyError("");
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleVerifyPlayer();
                              }
                            }}
                            placeholder="e.g. SWK-2026-001"
                            className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-gray-300 text-xs font-mono font-bold text-zinc-900 outline-none focus:border-dojo-green"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyPlayer()}
                            className="px-4 py-2.5 rounded-xl bg-dojo-green hover:bg-green-700 text-white text-xs font-black uppercase cursor-pointer"
                          >
                            Verify
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setScannerMode("player")}
                          className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <FaQrcode className="text-dojo-green text-sm" /> Scan
                          Student QR Card
                        </button>

                        {playerVerifyError && (
                          <p className="text-xs text-red-600 font-bold">
                            {playerVerifyError}
                          </p>
                        )}
                      </div>

                      <div className="text-[11px] text-gray-400 text-center">
                        Demo Student Member No:{" "}
                        <button
                          type="button"
                          onClick={() => handleVerifyPlayer("SWK-2026-001")}
                          className="font-mono font-bold text-zinc-700 underline cursor-pointer"
                        >
                          SWK-2026-001
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Verified Player Checkout Form */
                    <form
                      id="checkout-form"
                      onSubmit={submitOrder}
                      className="space-y-4"
                    >
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-dojo-green text-white">
                            <FaUserGraduate /> Verified Student
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setVerifiedPlayer(null);
                              setMemberNoInput("");
                              setContactNumber("");
                            }}
                            className="text-[11px] font-bold text-gray-600 hover:text-red-600 underline cursor-pointer"
                          >
                            Change Student
                          </button>
                        </div>
                        <p className="font-mono text-xs font-bold text-gray-600 pt-1">
                          Member No: {verifiedPlayer.reg_no}
                        </p>
                        <p className="text-base font-black text-zinc-950">
                          {verifiedPlayer.full_name}
                        </p>
                        <p className="text-xs text-gray-600">
                          Dojo:{" "}
                          <span className="font-bold text-zinc-900">
                            {verifiedPlayer.dojo_name}
                          </span>
                        </p>
                        <p className="text-xs text-gray-600">
                          Sensei:{" "}
                          <span className="font-bold text-zinc-900">
                            {verifiedPlayer.sensei_name}
                          </span>
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                          Parent / Student Contact Number *
                        </label>
                        <input
                          required
                          type="tel"
                          disabled={isSubmitting}
                          value={contactNumber}
                          onChange={(e) => setContactNumber(e.target.value)}
                          placeholder="e.g. 077 123 4567"
                          className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-zinc-900 focus:bg-white text-sm font-bold"
                        />
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Footer Area */}
            {cart.length > 0 && (
              <div className="p-6 bg-gray-50 border-t border-gray-100 z-10">
                <div className="space-y-1 mb-5">
                  {isInstructorMode && (
                    <div className="flex justify-between items-center text-xs font-bold text-gray-500">
                      <span>Official Selling Total</span>
                      <span>Rs. {sellingCartTotal.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-500 uppercase">
                      {isInstructorMode ? "Instructor Payable" : "Subtotal"}
                    </span>
                    <span className="text-2xl font-black text-gray-900">
                      Rs. {cartTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                {checkoutStep === "cart" ? (
                  <button
                    onClick={() => setCheckoutStep("form")}
                    className="w-full bg-zinc-900 hover:bg-black text-white font-black text-sm uppercase tracking-widest py-4 rounded-xl transition-colors shadow-lg cursor-pointer"
                  >
                    Proceed to Order
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={isSubmitting || !canSubmitOrder}
                    className={`w-full text-white font-black text-sm uppercase tracking-widest py-4 rounded-xl flex items-center justify-center gap-3 transition-colors shadow-lg ${
                      isSubmitting || !canSubmitOrder
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-green-600 hover:bg-green-700 shadow-green-200 cursor-pointer"
                    }`}
                  >
                    <FaWhatsapp className="text-xl" />
                    {isSubmitting
                      ? "Processing Order..."
                      : "Place Order via WhatsApp"}
                  </button>
                )}
                <p className="text-center text-[10px] text-gray-400 font-medium mt-3">
                  Payment will be collected at the Dojo.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Scanner Modal */}
      {scannerMode && (
        <QrScannerModal
          title={
            scannerMode === "instructor"
              ? "Scan Instructor QR ID"
              : "Scan Student Member QR"
          }
          subtitle={
            scannerMode === "instructor"
              ? "Scan your Instructor QR card to sign into your Instructor Account."
              : "Scan the student's Member QR card to auto-fill checkout details."
          }
          onScanSuccess={handleQrScanned}
          onClose={() => setScannerMode(null)}
        />
      )}
    </div>
  );
}
