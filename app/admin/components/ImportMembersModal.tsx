"use client";

import { useRef, useState } from "react";
import {
  FaCheckCircle,
  FaDownload,
  FaExclamationTriangle,
  FaFileExcel,
  FaUpload,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  MemberImportPreview,
  RawMemberExcelRow,
  buildMembersImportPreview,
  downloadMembersExcelTemplate,
  parseMembersExcelFile,
} from "@/lib/excelMembers";
import { Member } from "@/lib/types";

interface ImportMembersModalProps {
  existingMembers: Member[];
  feeYear: string;
  onClose: () => void;
  onImportConfirm: (membersToSave: Member[]) => void;
}

export default function ImportMembersModal({
  existingMembers,
  feeYear,
  onClose,
  onImportConfirm,
}: ImportMembersModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [rawRows, setRawRows] = useState<RawMemberExcelRow[]>([]);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [parseError, setParseError] = useState("");
  const [preview, setPreview] = useState<MemberImportPreview | null>(null);

  const regeneratePreview = (
    rows: RawMemberExcelRow[],
    shouldUpdate: boolean
  ) => {
    setPreview(
      buildMembersImportPreview(rows, existingMembers, {
        updateExisting: shouldUpdate,
        feeYear,
      })
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setParseError("");
    setFileName(file.name);

    try {
      const parsed = await parseMembersExcelFile(file);
      setRawRows(parsed);
      regeneratePreview(parsed, updateExisting);
    } catch (err) {
      setRawRows([]);
      setPreview(null);
      setParseError(
        err instanceof Error ? err.message : "Could not read Excel file."
      );
    }
  };

  const handleToggleUpdate = (checked: boolean) => {
    setUpdateExisting(checked);
    if (rawRows.length > 0) {
      regeneratePreview(rawRows, checked);
    }
  };

  const readyMembers =
    preview?.rows
      .filter((r) => (r.action === "create" || r.action === "update") && r.member)
      .map((r) => r.member!) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
              <FaFileExcel className="text-dojo-green" /> Bulk Import Members
              from Excel
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Upload your existing Members list (.xlsx, .xls, or .csv) — auto-syncs straight to Supabase
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
          >
            <IoMdClose className="text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1 text-sm">
          {/* Step 1: Download Template + Upload Box */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Step 1 • Optional Template
                </span>
                <h3 className="font-bold text-zinc-900 mt-0.5">
                  Download Ready Excel Template
                </h3>
                <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                  Includes all Member columns (JKS No, Calling Name, Certificate Name, DOB, School, Belt, Emergency Contact, Annual Fee) plus a Reference tab with valid Belt Ranks &amp; Dojo names.
                </p>
              </div>
              <button
                type="button"
                onClick={downloadMembersExcelTemplate}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-emerald-100 text-[#047a32] border border-emerald-300 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <FaDownload /> Download Excel Template (.xlsx)
              </button>
            </div>

            <div className="bg-gray-50 border-2 border-dashed border-gray-300 hover:border-dojo-green rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2.5 transition-colors">
              <FaUpload className="text-2xl text-dojo-green" />
              <div>
                <p className="font-bold text-zinc-900 text-xs sm:text-sm">
                  {fileName ? `Selected: ${fileName}` : "Step 2 • Upload Excel or CSV"}
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Leave Membership No blank to auto-assign JKS numbers, or keep your existing JKS0001... numbers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-black text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                <FaFileExcel className="text-dojo-green" />
                {fileName ? "Choose Different File" : "Select Excel / CSV File"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Duplicate Handling Toggle */}
          <label className="flex items-center gap-2.5 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={updateExisting}
              onChange={(e) => handleToggleUpdate(e.target.checked)}
              className="h-4 w-4 accent-dojo-green"
            />
            <span className="font-semibold text-zinc-800">
              Update existing records if Membership Number already exists{" "}
              <span className="text-gray-400 font-normal">
                (leave unchecked to safely skip duplicates)
              </span>
            </span>
          </label>

          {parseError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2">
              <FaExclamationTriangle className="shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Preview Summary & Table */}
          {preview && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="px-3 py-1 rounded-full bg-green-100 text-green-800">
                  New Members: {preview.createCount}
                </span>
                {preview.updateCount > 0 && (
                  <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                    Updates: {preview.updateCount}
                  </span>
                )}
                {preview.skippedCount > 0 && (
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800">
                    Skipped Duplicates: {preview.skippedCount}
                  </span>
                )}
                {preview.errorCount > 0 && (
                  <span className="px-3 py-1 rounded-full bg-red-100 text-red-700">
                    Errors: {preview.errorCount}
                  </span>
                )}
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="max-h-72 overflow-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-gray-50 sticky top-0 border-b border-gray-200 text-[10px] uppercase tracking-wider text-gray-500">
                      <tr>
                        <th className="p-2.5">Row</th>
                        <th className="p-2.5">ID</th>
                        <th className="p-2.5">Member Name</th>
                        <th className="p-2.5">Dojo &amp; Belt</th>
                        <th className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {preview.rows.map((row) => (
                        <tr key={row.rowNumber} className="hover:bg-gray-50/70">
                          <td className="p-2.5 font-mono text-gray-400">
                            #{row.rowNumber}
                          </td>
                          <td className="p-2.5 font-mono font-bold text-zinc-800">
                            {row.rawRegNo}
                          </td>
                          <td className="p-2.5">
                            <p className="font-bold text-zinc-900">
                              {row.rawName}
                            </p>
                            {row.member?.school_name && (
                              <p className="text-[10px] text-blue-700 truncate max-w-[200px]">
                                {row.member.school_name}
                              </p>
                            )}
                          </td>
                          <td className="p-2.5">
                            {row.member ? (
                              <>
                                <p className="font-semibold text-zinc-800">
                                  {row.member.dojo_name}
                                </p>
                                <p className="text-[10px] text-gray-500">
                                  {row.member.current_belt}
                                  {!row.member.is_association_member
                                    ? " • Non-Member"
                                    : ""}
                                </p>
                              </>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="p-2.5">
                            {row.action === "create" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-bold text-[10px]">
                                <FaCheckCircle className="text-[9px]" /> Ready
                                {row.note ? ` (${row.note})` : ""}
                              </span>
                            )}
                            {row.action === "update" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px]">
                                Update
                              </span>
                            )}
                            {row.action === "skip_duplicate" && (
                              <span className="text-amber-700 text-[10px] font-semibold">
                                Skipped: {row.note}
                              </span>
                            )}
                            {row.action === "error" && (
                              <span className="text-red-600 text-[10px] font-bold">
                                Error: {row.error}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-gray-100 bg-gray-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <p className="text-[11px] text-gray-500">
            Photos can be captured/uploaded anytime later by editing a member.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-200/80 hover:bg-gray-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={readyMembers.length === 0}
              onClick={() => onImportConfirm(readyMembers)}
              className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
            >
              Import {readyMembers.length} Member
              {readyMembers.length === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
