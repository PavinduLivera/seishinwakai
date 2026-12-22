"use client";

import { useMemo, useRef, useState } from "react";
import {
  FaFileExcel,
  FaDownload,
  FaUpload,
  FaCheckCircle,
  FaExclamationTriangle,
  FaUserPlus,
  FaSyncAlt,
  FaTrashAlt,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  GradingEvent,
  GradingResult,
  Player,
  getBeltBadgeStyle,
} from "@/lib/types";
import {
  RawCandidateRow,
  buildCandidateImportPreview,
  downloadCandidatesTemplate,
  parseCandidatesExcelFile,
} from "@/lib/excelCandidates";

interface ImportCandidatesModalProps {
  selectedEvent: GradingEvent;
  players: Player[];
  eventResults: GradingResult[];
  onClose: () => void;
  onImportConfirm: (payload: {
    newPlayers: Player[];
    resultsToSave: GradingResult[];
    autoPromote: boolean;
  }) => void;
}

export default function ImportCandidatesModal({
  selectedEvent,
  players,
  eventResults,
  onClose,
  onImportConfirm,
}: ImportCandidatesModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [rawRows, setRawRows] = useState<RawCandidateRow[] | null>(null);
  const [parseError, setParseError] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  // Import behavior options
  const [autoCreatePlayers, setAutoCreatePlayers] = useState(true);
  const [updateExistingCandidates, setUpdateExistingCandidates] = useState(false);
  const [autoPromote, setAutoPromote] = useState(true);

  const preview = useMemo(() => {
    if (!rawRows) return null;
    return buildCandidateImportPreview({
      rawRows,
      selectedEvent,
      existingPlayers: players,
      existingEventResults: eventResults,
      autoCreatePlayers,
      updateExistingCandidates,
    });
  }, [
    rawRows,
    selectedEvent,
    players,
    eventResults,
    autoCreatePlayers,
    updateExistingCandidates,
  ]);

  const handleFile = async (file: File) => {
    setParseError("");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["xlsx", "xls", "csv"].includes(ext)) {
      setParseError("Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) file.");
      return;
    }

    try {
      const parsed = await parseCandidatesExcelFile(file);
      if (parsed.length === 0) {
        setParseError("No candidate rows were found in the first sheet of this file.");
        setRawRows(null);
        setFileName("");
        return;
      }
      setFileName(file.name);
      setRawRows(parsed);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to read the Excel file."
      );
      setRawRows(null);
      setFileName("");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const resetFile = () => {
    setFileName("");
    setRawRows(null);
    setParseError("");
  };

  const handleConfirmImport = () => {
    if (!preview || preview.readyToImportCount === 0) return;

    const newPlayers: Player[] = [];
    const resultsToSave: GradingResult[] = [];

    for (const row of preview.rows) {
      if (
        (row.action === "create" ||
          row.action === "create_with_new_player" ||
          row.action === "update") &&
        row.candidateResult
      ) {
        if (row.newPlayer) {
          newPlayers.push(row.newPlayer);
        }
        resultsToSave.push(row.candidateResult);
      }
    }

    onImportConfirm({
      newPlayers,
      resultsToSave,
      autoPromote,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
              <FaFileExcel className="text-dojo-green" />
              Import Candidates from <span className="text-dojo-green">Excel</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Target Event: <span className="text-white font-semibold">{selectedEvent.title}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
          >
            <IoMdClose className="text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto text-sm">
          {/* Template Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <div className="space-y-1">
              <p className="font-bold text-emerald-950 text-xs uppercase tracking-wider">
                Need the Excel format?
              </p>
              <p className="text-xs text-emerald-800">
                Download our sample <code>.xlsx</code> template (includes valid belt ranks &amp; dojo names).
                Supports flexible headers like <strong>Membership No</strong>, <strong>Name</strong>,{" "}
                <strong>Dojo</strong>, <strong>Previous Belt</strong>, <strong>Applied Belt</strong>,{" "}
                <strong>Kihon</strong>, <strong>Shitei Kata</strong>, <strong>Sentei Kata</strong>,{" "}
                <strong>Kumite</strong>, <strong>Result</strong>, <strong>Certificate No</strong>, and{" "}
                <strong>Remarks</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadCandidatesTemplate}
              className="inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
            >
              <FaDownload /> Template (.xlsx)
            </button>
          </div>

          {/* File Dropzone or Loaded File Bar */}
          {!rawRows ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? "border-dojo-green bg-green-50"
                  : "border-gray-300 bg-gray-50 hover:border-zinc-900 hover:bg-gray-100/70"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="mx-auto w-12 h-12 rounded-2xl bg-dojo-green/10 text-dojo-green flex items-center justify-center text-xl mb-3">
                <FaUpload />
              </div>
              <p className="font-black text-zinc-900">
                Click to upload or drag &amp; drop Excel file
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Supports <code>.xlsx</code>, <code>.xls</code>, and <code>.csv</code> files (reads the first sheet)
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900 text-white px-4 py-3 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <FaFileExcel className="text-dojo-green text-lg shrink-0" />
                <div className="truncate">
                  <p className="font-bold text-xs truncate">{fileName}</p>
                  <p className="text-[11px] text-zinc-400">
                    {rawRows.length} row{rawRows.length === 1 ? "" : "s"} detected
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold cursor-pointer"
                >
                  Change File
                </button>
                <button
                  type="button"
                  onClick={resetFile}
                  title="Clear File"
                  className="p-2 rounded-lg bg-zinc-800 hover:bg-red-600 text-zinc-300 hover:text-white cursor-pointer transition-colors"
                >
                  <FaTrashAlt className="text-xs" />
                </button>
              </div>
            </div>
          )}

          {parseError && (
            <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
              <FaExclamationTriangle className="text-sm shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Import Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="flex items-start gap-2.5 p-3 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={autoCreatePlayers}
                onChange={(e) => setAutoCreatePlayers(e.target.checked)}
                className="h-4 w-4 accent-dojo-green mt-0.5 shrink-0"
              />
              <div>
                <span className="block text-xs font-bold text-zinc-800">
                  Auto-register new players
                </span>
                <span className="text-[11px] text-gray-500">
                  Add unknown rows to Players list automatically
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={updateExistingCandidates}
                onChange={(e) => setUpdateExistingCandidates(e.target.checked)}
                className="h-4 w-4 accent-dojo-green mt-0.5 shrink-0"
              />
              <div>
                <span className="block text-xs font-bold text-zinc-800">
                  Update existing candidates
                </span>
                <span className="text-[11px] text-gray-500">
                  Overwrite results if already in this event
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={autoPromote}
                onChange={(e) => setAutoPromote(e.target.checked)}
                className="h-4 w-4 accent-dojo-green mt-0.5 shrink-0"
              />
              <div>
                <span className="block text-xs font-bold text-zinc-800">
                  Auto-promote belts
                </span>
                <span className="text-[11px] text-gray-500">
                  Update player belt for Pass / Provisional Pass rows
                </span>
              </div>
            </label>
          </div>

          {/* Preview Summary & Table */}
          {preview && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-green-50 border border-green-100 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-green-600">
                    Ready to Import
                  </p>
                  <p className="text-xl font-black text-green-700">
                    {preview.readyToImportCount}
                  </p>
                </div>
                <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-blue-600">
                    New Players
                  </p>
                  <p className="text-xl font-black text-blue-700">
                    {preview.newPlayersCount}
                  </p>
                </div>
                <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-amber-600">
                    Skipped
                  </p>
                  <p className="text-xl font-black text-amber-700">
                    {preview.skippedCount}
                  </p>
                </div>
                <div className="bg-red-50 border border-red-100 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-red-600">
                    Errors
                  </p>
                  <p className="text-xl font-black text-red-700">
                    {preview.errorCount}
                  </p>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="max-h-72 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-gray-100 text-[10px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-200 z-10">
                      <tr>
                        <th className="p-2.5 w-12">Row</th>
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Belt Progression</th>
                        <th className="p-2.5 text-center">Kihon</th>
                        <th className="p-2.5 text-center">Shitei Kata</th>
                        <th className="p-2.5 text-center">Sentei Kata</th>
                        <th className="p-2.5 text-center">Kumite</th>
                        <th className="p-2.5">Result</th>
                        <th className="p-2.5">Import Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {preview.rows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={
                            row.action === "error"
                              ? "bg-red-50/50"
                              : row.action === "skip_duplicate"
                              ? "bg-amber-50/40 opacity-75"
                              : "bg-white"
                          }
                        >
                          <td className="p-2.5 font-mono text-gray-400">
                            #{row.rowNumber}
                          </td>
                          <td className="p-2.5">
                            <div className="font-bold text-zinc-900">
                              {row.candidateResult?.player_name ?? row.rawName}
                            </div>
                            <div className="text-[11px] text-gray-500 font-mono">
                              {row.candidateResult?.reg_no || row.rawRegNo || "Auto Reg"}
                              {row.candidateResult?.dojo_name
                                ? ` • ${row.candidateResult.dojo_name}`
                                : ""}
                            </div>
                          </td>
                          <td className="p-2.5">
                            {row.candidateResult ? (
                              <div className="flex flex-col gap-1">
                                <span className="text-[10px] text-gray-400">
                                  From: {row.candidateResult.previous_belt}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full w-fit ${getBeltBadgeStyle(
                                    row.candidateResult.applied_belt
                                  )}`}
                                >
                                  Target: {row.candidateResult.applied_belt}
                                </span>
                              </div>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="p-2.5 text-center font-mono text-zinc-700">
                            {row.candidateResult?.kihon || "—"}
                          </td>
                          <td className="p-2.5 text-center">
                            <span className="font-mono font-bold text-zinc-700 block">
                              {row.candidateResult?.shitei_kata || "—"}
                            </span>
                            {row.candidateResult?.shitei_kata_name && (
                              <span className="text-[10px] text-gray-400 block">
                                {row.candidateResult.shitei_kata_name}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-center">
                            <span className="font-mono font-bold text-zinc-700 block">
                              {row.candidateResult?.sentei_kata || "—"}
                            </span>
                            {row.candidateResult?.sentei_kata_name && (
                              <span className="text-[10px] text-gray-400 block">
                                {row.candidateResult.sentei_kata_name}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-center font-mono text-zinc-700">
                            {row.candidateResult?.kumite || "—"}
                          </td>
                          <td className="p-2.5">
                            {row.candidateResult ? (
                              <span className="uppercase text-[10px] font-black px-2 py-0.5 rounded-full bg-gray-100 text-zinc-800 whitespace-nowrap">
                                {row.candidateResult.result === "provisional_pass"
                                  ? "Provisional Pass"
                                  : row.candidateResult.result}
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="p-2.5">
                            {row.action === "create" && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                                <FaCheckCircle /> Ready
                              </span>
                            )}
                            {row.action === "create_with_new_player" && (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                  <FaUserPlus /> New Player
                                </span>
                                <p className="text-[10px] text-blue-600">{row.note}</p>
                              </div>
                            )}
                            {row.action === "update" && (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                                  <FaSyncAlt /> Update
                                </span>
                                <p className="text-[10px] text-purple-600">{row.note}</p>
                              </div>
                            )}
                            {row.action === "skip_duplicate" && (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                  Skipped
                                </span>
                                {row.note && (
                                  <p className="text-[10px] text-amber-700">{row.note}</p>
                                )}
                              </div>
                            )}
                            {row.action === "error" && (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                  <FaExclamationTriangle /> Error
                                </span>
                                {row.error && (
                                  <p className="text-[10px] text-red-600 font-medium">
                                    {row.error}
                                  </p>
                                )}
                              </div>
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
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200 shrink-0">
          <p className="text-[11px] text-gray-500">
            {preview
              ? `${preview.readyToImportCount} valid row${
                  preview.readyToImportCount === 1 ? "" : "s"
                } will be imported${
                  preview.errorCount > 0
                    ? ` (${preview.errorCount} error row${
                        preview.errorCount === 1 ? "" : "s"
                      } ignored)`
                    : ""
                }.`
              : "Upload an Excel or CSV file to preview candidates before importing."}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!preview || preview.readyToImportCount === 0}
              onClick={handleConfirmImport}
              className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Import {preview ? preview.readyToImportCount : 0} Candidate
              {preview && preview.readyToImportCount === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
