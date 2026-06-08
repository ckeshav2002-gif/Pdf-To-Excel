import React, { useState } from "react";
import { motion } from "motion/react";
import * as XLSX from "xlsx";
import {
  FileSpreadsheet,
  Download,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Trash,
  HelpCircle,
  FolderOpen
} from "lucide-react";
import { ExtractedTable } from "../types";

interface TablePreviewProps {
  tables: ExtractedTable[];
  fileName: string;
  onUpdateTables: (updatedTables: ExtractedTable[]) => void;
}

export function TablePreview({ tables, fileName, onUpdateTables }: TablePreviewProps) {
  const [activeTableIndex, setActiveTableIndex] = useState<number>(0);
  const [editingCell, setEditingCell] = useState<{ rowIndex: number; colIndex: number } | null>(null);
  const [cellInputValue, setCellInputValue] = useState<string>("");
  const [filterQuery, setFilterQuery] = useState<string>("");
  const [customFileName, setCustomFileName] = useState<string>(
    fileName.replace(/\.[^/.]+$/, "") + "_tables"
  );
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [titleInputValue, setTitleInputValue] = useState<string>("");

  if (!tables || tables.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-8 text-center" id="empty-preview-wrapper">
        <HelpCircle className="h-10 w-10 text-slate-400 mx-auto mb-3" />
        <p className="text-slate-600 font-medium">No Tables Extracted</p>
        <p className="text-xs text-slate-400 mt-1">Upload a PDF to view and verify table outputs.</p>
      </div>
    );
  }

  const activeTable = tables[activeTableIndex] || tables[0];

  // Helper safety: find max column size in the table to display correctly
  const maxColsCount = Math.max(...activeTable.rows.map((r) => r.length), 1);

  // Table update dispatcher
  const updateActiveTable = (updatedRows: string[][], customTitle?: string) => {
    const updated = [...tables];
    updated[activeTableIndex] = {
      tableName: customTitle ?? activeTable.tableName,
      rows: updatedRows,
    };
    onUpdateTables(updated);
  };

  // Cell Editing Handlers
  const startEditingCell = (rowIndex: number, colIndex: number, currentValue: string) => {
    setEditingCell({ rowIndex, colIndex });
    setCellInputValue(currentValue);
  };

  const saveCellEdit = () => {
    if (!editingCell) return;
    const { rowIndex, colIndex } = editingCell;
    const updatedRows = activeTable.rows.map((row, rIdx) => {
      if (rIdx === rowIndex) {
        // Enforce column array structure matches or expands
        const updatedRow = [...row];
        while (updatedRow.length <= colIndex) {
          updatedRow.push("");
        }
        updatedRow[colIndex] = cellInputValue;
        return updatedRow;
      }
      return row;
    });
    updateActiveTable(updatedRows);
    setEditingCell(null);
  };

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      saveCellEdit();
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  };

  // Row operations
  const addRow = () => {
    // Generate new empty row matching columns count
    const emptyRow = Array(maxColsCount).fill("");
    const updatedRows = [...activeTable.rows, emptyRow];
    updateActiveTable(updatedRows);
  };

  const deleteRow = (rowIndex: number) => {
    if (activeTable.rows.length <= 1) return; // Retain at least 1 row
    const updatedRows = activeTable.rows.filter((_, idx) => idx !== rowIndex);
    updateActiveTable(updatedRows);
  };

  // Column operations
  const addColumn = () => {
    const updatedRows = activeTable.rows.map((row) => [...row, ""]);
    updateActiveTable(updatedRows);
  };

  const deleteColumn = (colIndex: number) => {
    if (maxColsCount <= 1) return;
    const updatedRows = activeTable.rows.map((row) =>
      row.filter((_, idx) => idx !== colIndex)
    );
    updateActiveTable(updatedRows);
    setEditingCell(null);
  };

  // Start Header/Title editing
  const startEditingTitle = () => {
    setTitleInputValue(activeTable.tableName);
    setIsEditingTitle(true);
  };

  const saveTitleEdit = () => {
    const cleanTitle = titleInputValue.trim() || `Table_${activeTableIndex + 1}`;
    updateActiveTable(activeTable.rows, cleanTitle);
    setIsEditingTitle(false);
  };

  // Filtered rows for UI preview (does not destroy source unless edited)
  const filteredRows = activeTable.rows.filter((row, idx) => {
    if (idx === 0) return true; // Always show headers
    if (!filterQuery) return true;
    return row.some((cell) => cell.toLowerCase().includes(filterQuery.toLowerCase()));
  });

  // Export handlers
  const exportActiveTableExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      // Generate clean sheet data
      const ws = XLSX.utils.aoa_to_sheet(activeTable.rows);
      // Clean sheet name within Excel limit of 31 chars
      const sheetName = activeTable.tableName.replace(/[\\/?*[\]]/g, "").substring(0, 30) || "Sheet1";
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, `${customFileName}_${sheetName}.xlsx`);
    } catch (err: any) {
      alert("Error generating Excel: " + err.message);
    }
  };

  const exportAllTablesAsSingleExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      tables.forEach((table, index) => {
        const ws = XLSX.utils.aoa_to_sheet(table.rows);
        // Eliminate invalid characters in sheet name
        const rawName = table.tableName.replace(/[\\/?*[\]]/g, "").trim();
        const sheetName = rawName.substring(0, 30) || `Sheet ${index + 1}`;
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      });
      XLSX.writeFile(wb, `${customFileName}.xlsx`);
    } catch (err: any) {
      alert("Error generating composite Excel workbook: " + err.message);
    }
  };

  return (
    <div className="space-y-6" id="table-verification-section">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
        <div className="flex-1 space-y-1">
          <label className="text-xs text-slate-400 font-semibold font-sans uppercase tracking-wider block">
            Export Filename
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-550 w-full max-w-md font-sans"
              value={customFileName}
              onChange={(e) => setCustomFileName(e.target.value)}
              placeholder="Output file name"
              id="export-filename-field"
            />
            <span className="text-xs text-slate-400 font-mono">.xlsx</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:self-end">
          <button
            onClick={exportActiveTableExcel}
            className="inline-flex items-center space-x-1 px-4 py-2 bg-slate-100 text-slate-700 font-medium rounded hover:bg-slate-200 transition-colors text-xs border border-slate-200 cursor-pointer"
            id="export-current-sheet-btn"
          >
            <Download className="h-3.5 w-3.5" />
            <span>XLSX Active Sheet</span>
          </button>
          <button
            onClick={exportAllTablesAsSingleExcel}
            className="inline-flex items-center space-x-1.5 px-4.5 py-2 bg-indigo-600 text-white font-semibold rounded hover:bg-indigo-700 transition-colors shadow-xs text-xs cursor-pointer"
            id="export-all-sheets-btn"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download All Sheets (.xlsx)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Side: Table Navigation and Stats */}
        <div className="lg:col-span-1 space-y-3">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest px-2 font-sans">
            Extracted Listings ({tables.length})
          </h3>
          <div className="space-y-1.5 max-h-[450px] overflow-y-auto pr-1" id="tables-list-sidebar">
            {tables.map((table, idx) => {
              const columnsCount = Math.max(...table.rows.map((r) => r.length), 0);
              const rowsCount = table.rows.length;
              const isActive = idx === activeTableIndex;

              return (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveTableIndex(idx);
                    setEditingCell(null);
                  }}
                  className={`w-full text-left p-3.5 rounded border transition-all flex items-start space-x-3 group ${
                    isActive
                      ? "bg-indigo-50/50 border-indigo-200 text-indigo-900 shadow-xs"
                      : "bg-white border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs"
                  }`}
                  id={`table-tab-${idx}`}
                >
                  <div className={`p-2 rounded shrink-0 ${
                    isActive ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400 group-hover:bg-slate-200"
                  }`}>
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate group-hover:text-indigo-900">
                      {table.tableName}
                    </p>
                    <div className="flex items-center space-x-2 mt-1 text-[10px] text-slate-400 font-sans font-mono">
                      <span>{rowsCount} Rows</span>
                      <span>•</span>
                      <span>{columnsCount} Cols</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Spreadsheet View and Interactive Actions */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded border border-slate-200 shadow-xs overflow-hidden">
            {/* Active Table Title Bar */}
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                {isEditingTitle ? (
                  <div className="flex items-center space-x-1.5">
                    <input
                      type="text"
                      className="px-2.5 py-1 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                      value={titleInputValue}
                      onChange={(e) => setTitleInputValue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveTitleEdit()}
                      autoFocus
                    />
                    <button
                      onClick={saveTitleEdit}
                      className="px-2 py-1 bg-indigo-600 text-white rounded text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setIsEditingTitle(false)}
                      className="px-2 py-1 bg-slate-200 text-slate-600 rounded text-xs font-medium hover:bg-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center space-x-1.5 group/header">
                    <h4 className="text-sm font-semibold text-slate-800" id="current-table-title">
                      {activeTable.tableName}
                    </h4>
                    <button
                      onClick={startEditingTitle}
                      className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      title="Edit sheet tab title"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <span className="text-[10px] bg-slate-100 text-slate-500 font-mono font-bold px-2 py-0.5 rounded-full uppercase">
                  Sheet {activeTableIndex + 1}
                </span>
              </div>

              {/* Utility Row Commands */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={addRow}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold border border-slate-200 transition-colors"
                  title="Insert blank row at the end"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Row</span>
                </button>
                <button
                  onClick={addColumn}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold border border-slate-200 transition-colors"
                  title="Insert blank column to the right"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Col</span>
                </button>
              </div>
            </div>

            {/* Quick Filter Bar */}
            <div className="px-5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
              <input
                type="text"
                placeholder="Search rows in active view..."
                className="w-full text-xs bg-slate-50 border border-slate-200 hover:bg-slate-100/30 px-3 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white max-w-xs font-sans transition-all"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
              />
              <span className="text-[10px] text-slate-400 font-mono font-sans pr-1">
                Double-click cells to edit contents.
              </span>
            </div>

            {/* Core Spreadsheet Visual Grid */}
            <div className="overflow-x-auto overflow-y-auto max-h-[500px]" id="spreadsheet-container">
              <table className="w-full border-collapse text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 select-none">
                    <th className="w-8 border-r border-slate-200 bg-slate-150 p-2 text-center text-[10px] text-slate-400 font-mono">
                      #
                    </th>
                    {Array.from({ length: maxColsCount }).map((_, colIdx) => (
                      <th
                        key={colIdx}
                        className="py-2.5 px-3 font-semibold text-slate-600 bg-slate-50 font-sans border-r border-slate-200 relative group/col"
                      >
                        <div className="flex items-center justify-between">
                          <span>COL {String.fromCharCode(65 + (colIdx % 26))}{(colIdx >= 26) ? Math.floor(colIdx/26) : ""}</span>
                          <button
                            onClick={() => deleteColumn(colIdx)}
                            className="bg-transparent hover:text-rose-600 text-slate-300 opacity-0 group-hover/col:opacity-100 transition-opacity p-0.5 rounded cursor-pointer"
                            title="Delete this column"
                          >
                            <Trash className="h-3 w-3" />
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredRows.map((row, rIdx) => {
                    const actualRowIndex = activeTable.rows.indexOf(row);
                    return (
                      <tr
                        key={rIdx}
                        className="hover:bg-slate-50/50 transition-colors group/row"
                      >
                        {/* Row Index */}
                        <td className="border-r border-slate-200 bg-slate-50/20 p-2 text-center text-[10px] text-slate-400 font-mono select-none">
                          {actualRowIndex + 1}
                        </td>

                        {/* Col Cells */}
                        {Array.from({ length: maxColsCount }).map((_, cIdx) => {
                          const cellValue = row[cIdx] || "";
                          const isHeaderRow = actualRowIndex === 0;
                          const isEditingState =
                            editingCell &&
                            editingCell.rowIndex === actualRowIndex &&
                            editingCell.colIndex === cIdx;

                          return (
                            <td
                              key={cIdx}
                              onDoubleClick={() => startEditingCell(actualRowIndex, cIdx, cellValue)}
                              className={`px-3 py-2 border-r border-slate-200 min-w-[120px] relative max-w-[280px] truncate ${
                                isHeaderRow
                                  ? "font-semibold text-slate-800 bg-slate-50/10"
                                  : "text-slate-600 font-sans"
                              }`}
                              title="Double click to edit cell content"
                            >
                              {isEditingState ? (
                                <input
                                  type="text"
                                  className="absolute inset-0 px-2 py-0.5 text-xs border border-indigo-500 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans w-full"
                                  value={cellInputValue}
                                  onChange={(e) => setCellInputValue(e.target.value)}
                                  onBlur={saveCellEdit}
                                  onKeyDown={handleCellKeyDown}
                                  autoFocus
                                />
                              ) : (
                                <span className={cellValue === "" ? "italic text-slate-300" : ""}>
                                  {cellValue === "" ? "(empty)" : cellValue}
                                </span>
                              )}
                            </td>
                          );
                        })}

                        {/* Row Actions */}
                        <td className="px-2 text-center border-l border-slate-200">
                          <button
                            onClick={() => deleteRow(actualRowIndex)}
                            className="text-slate-300 hover:text-rose-500 opacity-0 group-hover/row:opacity-100 transition-opacity p-1 rounded"
                            title="Delete this row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Sheet Metadata footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-5 py-3.5 flex justify-between items-center text-[10px] text-slate-400 font-mono tracking-wide">
              <span>{activeTable.rows.length} rows processed in sheet</span>
              <div className="flex items-center space-x-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
                <span className="text-slate-500 font-sans font-medium">TABLE READY FOR DOWNLOAD</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
