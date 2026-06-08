import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FileText,
  Loader2,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Clock,
  ArrowRight,
  RefreshCw,
  TableProperties
} from "lucide-react";
import { Header } from "./components/Header";
import { UploadArea } from "./components/UploadArea";
import { TablePreview } from "./components/TablePreview";
import { ProcessedFile, ExtractedTable } from "./types";

// High fidelity mock database for local testing & interactive demonstration
const DEMO_TABLES: ExtractedTable[] = [
  {
    tableName: "Sales Ledger Q2",
    rows: [
      ["Transaction Date", "Client Account Name", "Market Region", "Product Category", "Order Revenue ID", "Tax Surcharge Rate", "Clearing Status"],
      ["2026-04-02", "Globex Corporation", "North America", "Software Enterprise License", "12500.00", "0.08", "Cleared & Paid"],
      ["2026-04-15", "Acme Industries", "Europe", "Architect Service Consulting", "4200.00", "0.15", "Pending Processing"],
      ["2026-04-20", "Initech Tech LLC", "North America", "SaaS Cloud Subscriptions", "890.50", "0.08", "Cleared & Paid"],
      ["2026-05-02", "Stark Logistics Industries", "Asia-Pacific", "Industrial Hardware Order", "64300.00", "0.05", "Cleared & Paid"],
      ["2026-05-18", "Soylent Logistics Co", "Europe", "Contract Professional Services", "3500.00", "0.15", "Settlement Dispute"],
      ["2026-06-01", "Wayne Defensive Enterprises", "North America", "Enterprise Infrastructure SLA", "28000.00", "0.08", "Cleared & Paid"]
    ]
  },
  {
    tableName: "Corporate Employee Census",
    rows: [
      ["Personnel ID", "Full Staff Name", "Operating Department", "Assigned Office Space", "Corporate Hire Date", "Security Role Clearance"],
      ["EMP-1029", "Sarah G. Jenkins", "Cloud Engineering", "San Francisco HQ", "2021-03-15", "L3 - Senior Staff"],
      ["EMP-1042", "Markus Fletcher", "Product Design Systems", "London Office East", "2022-06-01", "L2 - Lead Architect"],
      ["EMP-1051", "Akira K. Sato", "Information Systems Security", "Tokyo Hub Central", "2023-01-10", "L4 - Chief SecOps"],
      ["EMP-1065", "Elena Rodriguez", "Global Customer Success", "Madrid Branch", "2023-09-18", "L1 - Account Manager"],
      ["EMP-1088", "David Junior Chen", "Core Services Engineering", "San Francisco HQ", "2024-02-29", "L0 - Associate Developer"]
    ]
  }
];

const LOADER_MESSAGES = [
  "Connecting with secure Gemini API gateways...",
  "Uploading base64 document payload...",
  "Isolating structured grid boundaries from prose text...",
  "Correlating columns & grid lines alignment...",
  "Scanning multi-page PDF continuities...",
  "Resolving table header alignment geometries...",
  "Assembling final spreadsheet cells..."
];

export default function App() {
  const [processedFile, setProcessedFile] = useState<ProcessedFile | null>(null);
  const [loaderMessageIndex, setLoaderMessageIndex] = useState<number>(0);
  const [elapsedTimer, setElapsedTimer] = useState<number>(0);

  // Rotate messages during processing to provide feedback
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (processedFile && processedFile.status === "processing") {
      interval = setInterval(() => {
        setLoaderMessageIndex((prev) => (prev + 1) % LOADER_MESSAGES.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [processedFile?.status]);

  // Handle Elapsed Seconds counter
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (processedFile && processedFile.status === "processing") {
      setElapsedTimer(0);
      timer = setInterval(() => {
        setElapsedTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [processedFile?.status]);

  // Handle direct file selection
  const handleFileSelected = async (file: File, base64: string) => {
    // Scaffold initial processing stats
    const initialFileState: ProcessedFile = {
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: file.size,
      status: "processing",
      tables: []
    };
    setProcessedFile(initialFileState);
    setLoaderMessageIndex(0);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          pdfBase64: base64,
          fileName: file.name
        })
      });

      if (!response.ok) {
        let errorMsg = "Extraction services rejected the document.";
        try {
          const errRes = await response.json();
          errorMsg = errRes.error || errorMsg;
        } catch {
          // Fallback to text
        }
        throw new Error(errorMsg);
      }

      const parsedJSON = await response.json();

      if (!parsedJSON.tables || !Array.isArray(parsedJSON.tables)) {
        throw new Error("Extractor returned incomplete table list geometries.");
      }

      setProcessedFile((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          status: "success",
          tables: parsedJSON.tables
        };
      });
    } catch (e: any) {
      console.error(e);
      setProcessedFile((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          status: "error",
          error: e.message || "A network exception disrupted the extraction sequence."
        };
      });
    }
  };

  // Callback to support direct verified cell modifications
  const handleUpdateTables = (updatedTables: ExtractedTable[]) => {
    setProcessedFile((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        tables: updatedTables
      };
    });
  };

  // Enable demo data instantly
  const loadDemoData = () => {
    setProcessedFile({
      id: "demo-sample-uuid",
      name: "Acme_Q2_Financial_Quarterly.pdf",
      size: 485291, // ~485KB
      status: "success",
      tables: DEMO_TABLES
    });
  };

  // Reset/Clear file to choose another PDF
  const clearActiveFile = () => {
    setProcessedFile(null);
    setElapsedTimer(0);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-850 antialiased selection:bg-indigo-100 selection:text-indigo-900" id="main-application-frame">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Descriptive Jumbotron (Only visible in idle state) */}
        {!processedFile && (
          <div className="text-center max-w-xl mx-auto space-y-3 pt-4 pb-2">
            <h2 className="text-2xl font-bold text-slate-950 tracking-tight sm:text-3xl leading-tight">
              Instantly Convert PDF Tables <br />To Formatted <span className="text-indigo-600 font-semibold">Excel Sheets</span>
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto font-sans leading-relaxed">
              Drop any PDF containing invoices, rosters, statements, or ledgers. 
              Our service isolates rows, formats headers, merges multi-page fragments, 
              and prepares a verified download.
            </p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* STATE 1: Idle state (Upload & Demo Controls) */}
          {!processedFile && (
            <motion.div
              key="idle-state"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6 max-w-4xl mx-auto"
            >
              <UploadArea
                onFileSelected={handleFileSelected}
                isProcessing={false}
              />

              <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-xs">
                <div className="flex items-center space-x-3">
                  <div className="bg-amber-50 p-2 rounded-lg text-amber-600">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-800">
                      No PDF on hand?
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Explore the visual editor and download spreadsheets using pre-populated sample files.
                    </p>
                  </div>
                </div>
                <button
                  onClick={loadDemoData}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-sm"
                  id="trigger-demo-button"
                >
                  <span>Evaluate Demo Data</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STATE 2: Loading Extraction State */}
          {processedFile && processedFile.status === "processing" && (
            <motion.div
              key="loading-state"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="max-w-md mx-auto bg-white border border-slate-250 rounded-xl p-8 shadow-xs text-center space-y-6"
              id="extraction-loading-indicator"
            >
              <div className="relative w-14 h-14 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-slate-100" />
                <motion.div
                  className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                />
                <div className="absolute inset-3.5 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  Extracting Table Geometries
                </h3>
                <p className="text-xs text-slate-500 font-sans max-w-xs mx-auto h-8 flex items-center justify-center font-medium">
                  {LOADER_MESSAGES[loaderMessageIndex]}
                </p>
              </div>

              {/* Progress & File Metadata pill */}
              <div className="bg-slate-50 border border-slate-200 rounded p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="bg-rose-50 text-rose-600 p-2 rounded">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {processedFile.name}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {formatFileSize(processedFile.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-mono shrink-0 self-start sm:self-center bg-white border border-slate-200 px-2.5 py-1 rounded">
                  <Clock className="h-3.5 w-3.5 text-slate-400 animate-pulse" />
                  <span>{elapsedTimer}s elapsed</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 max-w-sm mx-auto leading-relaxed font-sans">
                Wait up to 15 seconds. Gemini compiles and parses table layouts directly into raw structured formats.
              </div>
            </motion.div>
          )}

          {/* STATE 3: Success or Error View Area */}
          {processedFile && processedFile.status !== "processing" && (
            <motion.div
              key="completed-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
               {/* Back navigation and status strip */}
              <div className="flex items-center justify-between bg-white px-5 py-3.5 border border-slate-200 rounded shadow-xs">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className={`p-2 rounded shrink-0 ${
                    processedFile.status === "success" ? "bg-indigo-50 text-indigo-600" : "bg-rose-50 text-rose-600"
                  }`}>
                    {processedFile.status === "success" ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <AlertCircle className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400 font-mono truncate uppercase tracking-widest font-semibold flex items-center gap-1">
                      <span>File Output</span>
                      <span>•</span>
                      <span className={processedFile.status === "success" ? "text-indigo-600" : "text-rose-600"}>
                        {processedFile.status === "success" ? "Done" : "Fault"}
                      </span>
                    </p>
                    <h3 className="text-sm font-bold text-slate-800 truncate">
                      {processedFile.name}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={clearActiveFile}
                  className="inline-flex items-center space-x-1 px-3.5 py-2 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded text-xs font-semibold transition-all border border-slate-200 bg-white cursor-pointer"
                  id="reset-extractor-btn"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Choose Another PDF</span>
                </button>
              </div>

              {/* Status conditional rendering */}
              {processedFile.status === "success" ? (
                <TablePreview
                  tables={processedFile.tables}
                  fileName={processedFile.name}
                  onUpdateTables={handleUpdateTables}
                />
              ) : (
                <div className="max-w-xl mx-auto bg-white border border-slate-100 rounded-2xl p-8 shadow-sm text-center space-y-4">
                  <div className="bg-rose-50 text-rose-600 p-4 rounded-full inline-flex items-center justify-center">
                    <AlertCircle className="h-8 w-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-slate-800">
                      Extraction Protocol Interrupted
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto font-sans leading-relaxed">
                      {processedFile.error || "The service timed out resolving table formats."}
                    </p>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={clearActiveFile}
                      className="px-5 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 text-xs font-semibold cursor-pointer shadow-sm transition-colors"
                    >
                      Clear File & Retry
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modern, architectural human footer */}
      <footer className="mt-auto border-t border-slate-100 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-sans">
          <p>© 2026 PDF Table Extractor. All Designed By Aishwarya K G.</p>
          <div className="flex space-x-4">
            <span className="hover:text-slate-600 cursor-pointer">Security Standards</span>
            <span>•</span>
            <span className="hover:text-slate-600 cursor-pointer">Model Specifications</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
