import React, { useState, useRef } from "react";
import { motion } from "motion/react";
import { UploadCloud, FileText, AlertCircle } from "lucide-react";

interface UploadAreaProps {
  onFileSelected: (file: File, base64: string) => void;
  isProcessing: boolean;
}

export function UploadArea({ onFileSelected, isProcessing }: UploadAreaProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (file.type !== "application/pdf") {
      setError("Please select a valid PDF file. Other formats are not supported.");
      return;
    }
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Extract base64 part
      const base64String = result.split(",")[1];
      onFileSelected(file, base64String);
    };
    reader.onerror = () => {
      setError("Failed to read PDF file.");
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        id="drop-area"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`relative group border-2 border-dashed rounded-xl p-10 text-center transition-all duration-300 cursor-pointer overflow-hidden ${
          isDragActive
            ? "border-indigo-500 bg-indigo-50/40"
            : "border-slate-200 hover:border-slate-300 bg-slate-50/30 hover:bg-slate-50/80"
        } ${isProcessing ? "opacity-60 pointer-events-none" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,application/pdf"
          onChange={handleChange}
          disabled={isProcessing}
          id="pdf-file-selector"
        />

        {/* Dynamic Background Pulse */}
        {isDragActive && (
          <motion.div
            layoutId="drag-glow"
            className="absolute inset-0 bg-indigo-500/5 mix-blend-overlay pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}

        <div className="flex flex-col items-center justify-center space-y-4">
          <div className={`p-4 rounded-full transition-colors duration-300 ${
            isDragActive ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
          }`}>
            <UploadCloud className="h-8 w-8 animate-pulse" />
          </div>

          <div className="space-y-1.5 max-w-sm">
            <p className="text-sm font-semibold text-slate-800">
              Drag & drop your PDF table here
            </p>
            <p className="text-xs text-slate-500 font-sans">
              or click to browse your local files
            </p>
          </div>

          <div className="pt-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 font-sans group-hover:bg-white group-hover:shadow-sm transition-all duration-200">
              Select PDF Document
            </span>
          </div>

          <div className="text-[10px] text-slate-400 font-sans space-y-0.5">
            <p>• Extract only grid architectures, tables & listings</p>
            <p>• Combines fragmented tables from multiple pages</p>
          </div>
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 flex items-start gap-2 text-rose-600 bg-rose-50 border border-rose-100 p-3 rounded-xl text-xs"
          id="upload-error-indicator"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Selection Error</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
