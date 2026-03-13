import * as pdfjsLib from "pdfjs-dist";
import { generateEmbedding } from "./ollama";

// Set the worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;

export interface LocalChunk {
  id: string;
  content: string;
  chunk_index: number;
  document_id: string;
  embedding: number[];
}

export interface LocalDocument {
  id: string;
  filename: string;
  status: "processing" | "embedding" | "ready" | "error";
  chunk_count: number | null;
  error_message?: string;
  uploaded_at: string;
  chunks: LocalChunk[];
}

// In-memory store
let documents: LocalDocument[] = [];

export function getDocuments(): LocalDocument[] {
  return documents;
}

export function getReadyChunks(): (LocalChunk & { document_filename: string })[] {
  return documents
    .filter((d) => d.status === "ready")
    .flatMap((d) => d.chunks.map((c) => ({ ...c, document_filename: d.filename })));
}

export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item: any) => item.str)
      .join(" ");
    pages.push(text);
  }

  return pages.join("\n\n");
}

export function chunkText(text: string, maxChars = 700): string[] {
  const chunks: string[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  let current = "";

  for (const sentence of sentences) {
    if (current.length + sentence.length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current += (current ? " " : "") + sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  // Fallback for text without sentence boundaries
  if (chunks.length === 0 && text.length > 0) {
    for (let i = 0; i < text.length; i += maxChars) {
      chunks.push(text.slice(i, i + maxChars));
    }
  }

  return chunks;
}

export async function processDocument(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<LocalDocument> {
  const docId = crypto.randomUUID();
  const doc: LocalDocument = {
    id: docId,
    filename: file.name,
    status: "processing",
    chunk_count: null,
    uploaded_at: new Date().toISOString(),
    chunks: [],
  };

  documents = [doc, ...documents];

  try {
    // Extract text
    const text = await extractTextFromPdf(file);
    if (!text.trim()) {
      doc.status = "error";
      doc.error_message = "Could not extract text from PDF. It may be image-based.";
      return doc;
    }

    // Chunk
    const textChunks = chunkText(text);
    doc.chunk_count = textChunks.length;
    doc.status = "embedding";

    // Generate embeddings
    const localChunks: LocalChunk[] = [];
    for (let i = 0; i < textChunks.length; i++) {
      onProgress?.(i, textChunks.length);
      const embedding = await generateEmbedding(textChunks[i]);
      localChunks.push({
        id: `${docId}-chunk-${i}`,
        content: textChunks[i],
        chunk_index: i,
        document_id: docId,
        embedding,
      });
    }
    onProgress?.(textChunks.length, textChunks.length);

    doc.chunks = localChunks;
    doc.status = "ready";
    return doc;
  } catch (err: any) {
    doc.status = "error";
    doc.error_message = err.message || "Processing failed";
    return doc;
  }
}

export function removeDocument(docId: string) {
  documents = documents.filter((d) => d.id !== docId);
}

export function getRepresentativePassages(docId?: string, count = 8): string[] {
  const docs = docId
    ? documents.filter((d) => d.id === docId && d.status === "ready")
    : documents.filter((d) => d.status === "ready");
  
  const allChunks = docs.flatMap((d) => d.chunks);
  if (allChunks.length === 0) return [];
  
  // Sample evenly across the document
  const step = Math.max(1, Math.floor(allChunks.length / count));
  const sampled: string[] = [];
  for (let i = 0; i < allChunks.length && sampled.length < count; i += step) {
    sampled.push(allChunks[i].content);
  }
  return sampled;
}

// Cosine similarity
function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export interface SearchResult {
  id: string;
  content: string;
  chunk_index: number;
  similarity: number;
  document_filename: string;
}

export async function searchChunks(
  query: string,
  topK = 3,
  threshold = 0.3
): Promise<SearchResult[]> {
  const queryEmbedding = await generateEmbedding(query);
  const allChunks = getReadyChunks();

  const scored = allChunks.map((chunk) => ({
    id: chunk.id,
    content: chunk.content,
    chunk_index: chunk.chunk_index,
    similarity: cosineSimilarity(queryEmbedding, chunk.embedding),
    document_filename: chunk.document_filename,
  }));

  // Sort by similarity descending, take top K above threshold
  const top = scored
    .filter((s) => s.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);

  // Deduplicate near-identical passages (>80% text overlap)
  const deduped: SearchResult[] = [];
  for (const item of top) {
    const isDuplicate = deduped.some((existing) => {
      const shorter = Math.min(existing.content.length, item.content.length);
      const overlap = longestCommonSubstringLength(existing.content, item.content);
      return overlap / shorter > 0.8;
    });
    if (!isDuplicate) deduped.push(item);
  }

  // For passages with similar scores (within 0.05), preserve document order
  return deduped.sort((a, b) => {
    if (Math.abs(a.similarity - b.similarity) < 0.05) {
      return a.chunk_index - b.chunk_index;
    }
    return b.similarity - a.similarity;
  });
}

function longestCommonSubstringLength(a: string, b: string): number {
  const maxLen = Math.min(a.length, b.length, 200); // cap for performance
  const sa = a.slice(0, 200).toLowerCase();
  const sb = b.slice(0, 200).toLowerCase();
  let best = 0;
  const table = new Uint16Array((sa.length + 1) * (sb.length + 1));
  const cols = sb.length + 1;
  for (let i = 1; i <= sa.length; i++) {
    for (let j = 1; j <= sb.length; j++) {
      if (sa[i - 1] === sb[j - 1]) {
        const val = table[(i - 1) * cols + (j - 1)] + 1;
        table[i * cols + j] = val;
        if (val > best) best = val;
      }
    }
  }
  return best;
}
