"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FaCheck, FaTimes, FaClock, FaEye, FaQrcode, FaUserTie, FaUserGraduate, FaShoppingCart } from "react-icons/fa";
import { IoMdRefresh, IoMdClose } from "react-icons/io";
import {
  DemoAdminUser,
  getDemoAdminUser,
  getInstructors,
  getOrders,
  isChiefInstructor,
  updateOrderStatus,
} from "@/lib/adminStore";
import { InstructorAccount, StoreOrder, OrderStatus } from "@/lib/types";
import { buildInstructorQrValue } from "@/lib/qrIdentity";
import QrCodeCard from "@/app/components/QrCodeCard";

export default function AdminOrdersPage() {
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterBranch, setFilterBranch] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterInstructor, setFilterInstructor] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [instructorQrOpen, setInstructorQrOpen] = useState(false);

  const isChief = isChiefInstructor(currentUser);

  const loadOrders = () => {
    const user = getDemoAdminUser();
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;
    setCurrentUser(user);

    const allOrders = getOrders();
    const allInstructors = getInstructors();

    setOrders(
      chief || !branch
        ? allOrders
        : allOrders.filter(
            (o) =>
              o.dojo_branch === branch ||
              (user?.instructor_id && o.instructor_id === user.instructor_id)
          )
    );
    setInstructors(
      chief
        ? allInstructors
        : allInstructors.filter((ins) => ins.id === user?.instructor_id)
    );
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    const updated = updateOrderStatus(orderId, newStatus);
    setOrders(updated);
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder({ ...selectedOrder, status: newStatus });
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = filterStatus === "all" || order.status === filterStatus;
    const matchesBranch =
      filterBranch === "all" || order.dojo_branch === filterBranch;
    const resolvedType = order.order_type ?? "player";
    const matchesType = filterType === "all" || resolvedType === filterType;
    const matchesInstructor =
      filterInstructor === "all" ||
      order.instructor_code === filterInstructor ||
      order.sensei_name === filterInstructor;
    return matchesStatus && matchesBranch && matchesType && matchesInstructor;
  });

  const uniqueBranches = Array.from(new Set(orders.map((o) => o.dojo_branch)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 uppercase tracking-tight italic">
            Store <span className="text-dojo-red">Orders</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
            Review and update dojo equipment & uniform orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/order-gear"
            className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
          >
            <FaShoppingCart /> New Instructor Order
          </Link>
          <button
            onClick={() => setInstructorQrOpen(true)}
            className="inline-flex items-center justify-center gap-2 bg-dojo-black hover:bg-zinc-800 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
          >
            <FaQrcode className="text-amber-400" />{" "}
            {isChief ? "Instructor QR IDs" : "My QR ID Card"}
          </button>
          <button
            onClick={loadOrders}
            className="inline-flex items-center justify-center gap-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <IoMdRefresh className="text-base" /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 sm:gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="w-full sm:w-auto">
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            Order Type
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 font-semibold outline-none focus:border-zinc-900"
          >
            <option value="all">All Buyers</option>
            <option value="player">Player / Parent Orders</option>
            <option value="instructor">Instructor Orders</option>
          </select>
        </div>
        <div className="w-full sm:w-auto">
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            Status Filter
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 font-semibold outline-none focus:border-zinc-900"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="w-full sm:w-auto">
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            Branch Filter
          </label>
          <select
            value={filterBranch}
            onChange={(e) => setFilterBranch(e.target.value)}
            className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 font-semibold outline-none focus:border-zinc-900"
          >
            <option value="all">All Dojos</option>
            {uniqueBranches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        {isChief && (
          <div className="w-full sm:w-auto">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              Ordered By Instructor
            </label>
            <select
              value={filterInstructor}
              onChange={(e) => setFilterInstructor(e.target.value)}
              className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 font-semibold outline-none focus:border-zinc-900"
            >
              <option value="all">All Instructors</option>
              {instructors.map((ins) => (
                <option key={ins.id} value={ins.instructor_code}>
                  {ins.instructor_code} — {ins.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white text-center py-20 rounded-2xl border border-gray-100 text-gray-400 font-medium">
          No orders found matching the criteria.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    <th className="p-4">Ordered By &amp; Date</th>
                    <th className="p-4">Dojo &amp; Sensei</th>
                    <th className="p-4">Items Ordered</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm font-medium text-gray-700">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {order.order_type === "instructor" ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                              <FaUserTie /> Instructor • {order.instructor_code || "ID"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              <FaUserGraduate /> Player
                              {order.player_reg_no ? ` • ${order.player_reg_no}` : ""}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-gray-900 hover:underline">
                          {order.player_name}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {order.contact_number}
                        </div>
                        <div className="text-[10px] text-gray-400 mt-1">
                          {new Date(order.created_at).toLocaleString("en-US", {
                            timeZone: "Asia/Colombo",
                          })}
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="text-gray-900">{order.dojo_branch}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Sensei: {order.sensei_name}
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="space-y-1 max-w-xs">
                          {order.items.slice(0, 2).map((item, i) => (
                            <div
                              key={i}
                              className="text-xs bg-gray-100 px-2 py-1 rounded text-zinc-800 flex justify-between gap-2"
                            >
                              <span className="truncate max-w-[150px]">
                                {item.name}{" "}
                                {item.size !== "N/A" ? `(${item.size})` : ""}
                              </span>
                              <span className="font-bold">x{item.qty}</span>
                            </div>
                          ))}
                          {order.items.length > 2 && (
                            <div className="text-[10px] text-gray-400 font-bold pl-2">
                              + {order.items.length - 2} more items
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="p-4 font-bold text-gray-900">
                        <div>Rs. {Number(order.total_amount).toLocaleString()}</div>
                        {order.pricing_tier === "instructor" && (
                          <span className="text-[9px] font-black uppercase text-amber-700">
                            Instructor Price
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${
                            order.status === "completed"
                              ? "bg-green-100 text-green-700"
                              : order.status === "cancelled"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="p-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            title="View Details"
                            className="p-2 bg-gray-100 text-gray-600 hover:bg-zinc-950 hover:text-white rounded-lg transition-all cursor-pointer"
                          >
                            <FaEye className="text-xs" />
                          </button>
                          {isChief && order.status !== "completed" && (
                            <button
                              onClick={() => handleStatusChange(order.id, "completed")}
                              title="Mark as Completed"
                              className="p-2 bg-green-50 text-green-600 hover:bg-green-600 hover:text-white rounded-lg transition-all cursor-pointer"
                            >
                              <FaCheck className="text-xs" />
                            </button>
                          )}
                          {isChief && order.status !== "cancelled" && (
                            <button
                              onClick={() => handleStatusChange(order.id, "cancelled")}
                              title="Mark as Cancelled"
                              className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all cursor-pointer"
                            >
                              <FaTimes className="text-xs" />
                            </button>
                          )}
                          {isChief && order.status !== "pending" && (
                            <button
                              onClick={() => handleStatusChange(order.id, "pending")}
                              title="Reset to Pending"
                              className="p-2 bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white rounded-lg transition-all cursor-pointer"
                            >
                              <FaClock className="text-xs" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4 cursor-pointer"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="mb-1">
                      {order.order_type === "instructor" ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <FaUserTie /> Instructor • {order.instructor_code || "ID"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          <FaUserGraduate /> Player
                          {order.player_reg_no ? ` • ${order.player_reg_no}` : ""}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900 text-base">
                      {order.player_name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {order.contact_number}
                    </p>
                  </div>
                  <span
                    className={`text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-full ${
                      order.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : order.status === "cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl space-y-1 text-xs">
                  <p className="text-gray-600">
                    Dojo: <span className="font-bold text-zinc-950">{order.dojo_branch}</span>
                  </p>
                  <p className="text-gray-600">
                    Sensei: <span className="font-bold text-zinc-950">{order.sensei_name}</span>
                  </p>
                  <p className="text-gray-600">
                    Items: <span className="font-bold text-zinc-950">{order.items.length} items</span>
                  </p>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                  <div>
                    <p className="text-[10px] text-gray-400 font-bold uppercase">
                      Total Amount
                    </p>
                    <p className="text-base font-black text-zinc-950">
                      Rs. {Number(order.total_amount).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <FaEye /> View
                    </button>
                    {isChief && order.status !== "completed" && (
                      <button
                        onClick={() => handleStatusChange(order.id, "completed")}
                        className="p-2 bg-green-50 text-green-600 rounded-lg"
                      >
                        <FaCheck className="text-xs" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-zinc-950 text-white p-5 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black uppercase tracking-tight italic">
                  Order <span className="text-dojo-red">Details</span>
                </h2>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  ID: {selectedOrder.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 hover:bg-white/10 rounded-full text-white transition-colors cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-sm font-medium">
              <div className="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block mb-1">
                    Current Status
                  </span>
                  <span
                    className={`text-xs font-black uppercase tracking-wider px-3 py-1.5 rounded-full ${
                      selectedOrder.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : selectedOrder.status === "cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 font-bold uppercase block mb-1">
                    Date & Time
                  </span>
                  <span className="text-xs text-zinc-800 font-bold">
                    {new Date(selectedOrder.created_at).toLocaleString("en-US", {
                      timeZone: "Asia/Colombo",
                    })}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-[10px] text-gray-400 font-bold uppercase mb-1">
                    {selectedOrder.order_type === "instructor"
                      ? "Ordered By (Instructor Account)"
                      : "Ordered By (Student Member)"}
                  </h4>
                  <p className="font-bold text-gray-900">
                    {selectedOrder.player_name}
                  </p>
                  {(selectedOrder.instructor_code || selectedOrder.player_reg_no) && (
                    <p className="font-mono text-[11px] font-bold text-dojo-green mt-0.5">
                      {selectedOrder.order_type === "instructor"
                        ? `Instructor ID: ${selectedOrder.instructor_code}`
                        : `Member No: ${selectedOrder.player_reg_no}`}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-0.5">
                    {selectedOrder.contact_number}
                  </p>
                </div>
                <div>
                  <h4 className="text-[10px] text-gray-400 font-bold uppercase mb-1">
                    Dojo & Pricing Tier
                  </h4>
                  <p className="font-bold text-gray-900">
                    {selectedOrder.dojo_branch}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Sensei: {selectedOrder.sensei_name}
                  </p>
                  <span
                    className={`inline-block mt-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                      selectedOrder.pricing_tier === "instructor"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {selectedOrder.pricing_tier === "instructor"
                      ? "Instructor Pricing"
                      : "Standard Player Price"}
                  </span>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-xs text-amber-900">
                  <span className="font-bold uppercase text-[10px] block text-amber-700 mb-0.5">
                    Order Note
                  </span>
                  {selectedOrder.notes}
                </div>
              )}

              <div>
                <h4 className="text-[10px] text-gray-400 font-bold uppercase mb-2">
                  Ordered Items
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedOrder.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100"
                    >
                      <div>
                        <p className="font-bold text-gray-900 text-xs sm:text-sm">
                          {item.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Size: <span className="font-bold text-zinc-950">{item.size}</span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-gray-900">
                          x{item.qty}
                        </p>
                        <p className="text-xs text-gray-500">
                          Rs. {Number(item.price).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <span className="text-base font-black text-gray-900">
                  Total Amount
                </span>
                <span className="text-xl font-black text-dojo-red">
                  Rs. {Number(selectedOrder.total_amount).toLocaleString()}
                </span>
              </div>
            </div>

            {isChief && (
              <div className="bg-gray-50 p-4 border-t border-gray-100 flex flex-wrap gap-2 justify-end">
                {selectedOrder.status !== "pending" && (
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, "pending")}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1 bg-amber-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-amber-600 transition-colors cursor-pointer"
                  >
                    <FaClock /> Mark Pending
                  </button>
                )}
                {selectedOrder.status !== "cancelled" && (
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, "cancelled")}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1 bg-red-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-red-700 transition-colors cursor-pointer"
                  >
                    <FaTimes /> Cancel Order
                  </button>
                )}
                {selectedOrder.status !== "completed" && (
                  <button
                    onClick={() => handleStatusChange(selectedOrder.id, "completed")}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1 bg-green-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-green-700 transition-colors cursor-pointer"
                  >
                    <FaCheck /> Complete Order
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Instructor QR ID Cards Modal */}
      {instructorQrOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                  <FaQrcode className="text-amber-400" /> Instructor{" "}
                  <span className="text-amber-400">QR ID Cards</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Scan or enter these IDs on the Store page to unlock Instructor Pricing.
                </p>
              </div>
              <button
                onClick={() => setInstructorQrOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 gap-4">
              {instructors.map((ins) => (
                <QrCodeCard
                  key={ins.id}
                  badgeLabel="Instructor ID • Special Store Price"
                  code={ins.instructor_code}
                  name={ins.name}
                  subtitle={`${ins.rank} • ${ins.dojo_name}`}
                  qrPayload={buildInstructorQrValue(ins.instructor_code)}
                  accent="amber"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
