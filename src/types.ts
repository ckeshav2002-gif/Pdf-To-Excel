export interface ExtractedTable {
  tableName: string;
  rows: string[][];
}

export interface ProcessedFile {
  id: string;
  name: string;
  size: number;
  status: "idle" | "processing" | "success" | "error";
  tables: ExtractedTable[];
  error?: string;
}
