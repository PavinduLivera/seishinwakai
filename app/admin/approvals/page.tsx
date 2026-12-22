"use client";

import { useEffect, useState } from "react";
import {
  FaUserCheck,
  FaCheck,
  FaTimes,
  FaPhoneAlt,
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
} from "react-icons/fa";
import {
  approveStudentRequest,
  getApprovalRequests,
  rejectStudentRequest,
} from "@/lib/adminStore";
import { ApprovalRequest } from "@/lib/types";

export default function AdminApprovalsPage() {
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [notice, setNotice] = useState<string>("");

  useEffect(() => {
    setRequests(getApprovalRequests());
  }, []);

  const handleApprove = (req: ApprovalRequest) => {
    const { requests: updated, createdPlayer } = approveStudentRequest(req.id);
    setRequests(updated);
    if (createdPlayer) {
      setNotice(
        `Approved ${createdPlayer.full_name} — assigned Member No ${createdPlayer.reg_no} and added to Active Members.`
      );
    }
  };

  const handleReject = (req: ApprovalRequest) => {
    if (confirm(`Reject membership request from "${req.full_name}"?`)) {
      setRequests(rejectStudentRequest(req.id));
    }
  };

  const filtered = requests.filter(
    (r) => statusFilter === "all" || r.status === statusFilter
  );

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-gray-200/70 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-tight">
            Approval Requests
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Review new student membership applications and approve them into Active Members.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold bg-[#e3f7ea] text-[#047a32] px-3.5 py-2 rounded-full">
            {pendingCount} Pending
          </span>
          <span className="text-xs font-semibold bg-gray-100 text-zinc-600 px-3.5 py-2 rounded-full">
            {approvedCount} Approved
          </span>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 bg-[#e3f7ea] border border-[#b9e8ca] text-[#047a32] px-5 py-3.5 rounded-2xl text-xs font-semibold">
          <span className="flex items-center gap-2">
            <FaCheckCircle className="text-sm shrink-0" /> {notice}
          </span>
          <button
            onClick={() => setNotice("")}
            className="text-[#047a32] hover:text-zinc-950 cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "pending", label: `Pending (${pendingCount})` },
          { key: "approved", label: `Approved (${approvedCount})` },
          { key: "rejected", label: "Rejected" },
          { key: "all", label: `All (${requests.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === tab.key
                ? "bg-[#101311] text-white"
                : "bg-white border border-gray-200 text-zinc-600 hover:bg-gray-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Requests List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200/70 p-14 text-center text-sm text-zinc-400">
          No approval requests in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl border border-gray-200/70 shadow-xs p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-950">
                      {req.full_name}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {req.gender} • Guardian: {req.guardian_name || "—"}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                      req.status === "approved"
                        ? "bg-[#e3f7ea] text-[#047a32]"
                        : req.status === "rejected"
                        ? "bg-red-50 text-dojo-red"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                <div className="bg-[#f4f6f8] rounded-2xl p-3.5 space-y-1.5 text-xs text-zinc-600">
                  <p className="flex items-center gap-2">
                    <FaBuilding className="text-dojo-green shrink-0" />
                    <span className="font-semibold text-zinc-900">
                      {req.dojo_name}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <FaPhoneAlt className="text-zinc-400 shrink-0" />
                    <span>{req.phone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <FaCalendarAlt className="text-zinc-400 shrink-0" />
                    <span>DOB: {req.dob || "—"}</span>
                  </p>
                  {req.previous_experience && (
                    <p className="text-[11px] text-zinc-500 pt-1">
                      Experience: {req.previous_experience}
                    </p>
                  )}
                  {req.approved_reg_no && (
                    <p className="font-mono text-xs font-bold text-dojo-green pt-1">
                      Assigned Member No: {req.approved_reg_no}
                    </p>
                  )}
                </div>
              </div>

              {req.status === "pending" && (
                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <button
                    onClick={() => handleApprove(req)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-dojo-green hover:bg-[#048436] text-white py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FaCheck /> Approve &amp; Add Member
                  </button>
                  <button
                    onClick={() => handleReject(req)}
                    className="inline-flex items-center justify-center gap-1.5 bg-red-50 hover:bg-dojo-red text-dojo-red hover:text-white py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FaTimes /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
