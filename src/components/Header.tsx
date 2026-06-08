import React from "react";
import { TableProperties, FileSpreadsheet } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center text-white font-bold text-sm">
              T
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900 tracking-tight flex items-center">
                Tabula PDF <span className="text-indigo-600 ml-2 font-medium text-xs px-2 py-0.5 bg-indigo-50 rounded border border-indigo-100">to Excel</span>
              </h1>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                AI-powered row and column extractor. Zero fluff.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-slate-400 text-xs font-mono bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
            <FileSpreadsheet className="h-3.5 w-3.5 text-slate-400" />
            <span>XLSX GENERATOR v1.0</span>
          </div>
        </div>
      </div>
    </header>
  );
}
