import { useState, useRef, useEffect, useCallback } from "react";
import { Upload, FileText, Search, Loader2, CheckCircle, AlertCircle, BookOpen, WifiOff, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { checkOllamaStatus, generateAnswer, buildRAGPrompt, buildSummaryPrompt, buildFollowUpPrompt } from "@/lib/ollama";
import {
  processDocument,
  searchChunks,
  getDocuments,
  removeDocument,
  getRepresentativePassages,
  type LocalDocument,
  type SearchResult,
} from "@/lib/local-rag";
import { extractKnowledgeGraph, type KnowledgeGraph } from "@/lib/knowledge-graph";
import SetupGuide from "@/components/SetupGuide";
import { PassageCard } from "@/components/PassageCard";
import { FollowUpQuestions } from "@/components/FollowUpQuestions";
import { ChatHistory, type ChatMessage } from "@/components/ChatHistory";
import { KnowledgeGraphSection } from "@/components/KnowledgeGraph";

const MAX_HISTORY_TURNS = 4;

const Index = () => {
  const [documents, setDocuments] = useState<LocalDocument[]>([]);
  const [chunks, setChunks] = useState<SearchResult[]>([]);
  const [answer, setAnswer] = useState("");
  const [query, setQuery] = useState("");
  const [isQuerying, setIsQuerying] = useState(false);
  const [queryStage, setQueryStage] = useState<"searching" | "analyzing" | "generating" | "follow-up" | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [ollamaAvailable, setOllamaAvailable] = useState<boolean | null>(null);
  const [embeddingProgress, setEmbeddingProgress] = useState<{ current: number; total: number } | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState("");
  const [knowledgeGraph, setKnowledgeGraph] = useState<KnowledgeGraph | null>(null);
  const [isExtractingGraph, setIsExtractingGraph] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDocuments(getDocuments());
    checkOllamaStatus().then(setOllamaAvailable);
  }, []);

  const refreshDocs = useCallback(() => {
    setDocuments([...getDocuments()]);
  }, []);

  async function uploadFile(file: File) {
    if (!file.name.endsWith(".pdf")) {
      toast.error("Please select a PDF file");
      return;
    }
    if (!ollamaAvailable) {
      toast.error("Ollama is not running. Please start Ollama first.");
      return;
    }

    setIsUploading(true);
    try {
      const doc = await processDocument(file, (current, total) => {
        setEmbeddingProgress({ current, total });
        refreshDocs();
      });

      setEmbeddingProgress(null);
      refreshDocs();

      if (doc.status === "ready") {
        toast.success(`"${file.name}" processed — ${doc.chunk_count} sections indexed`);
      } else {
        toast.error(`Processing failed: ${doc.error_message}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  function handleRemoveDoc(docId: string) {
    removeDocument(docId);
    refreshDocs();
    toast.success("Document removed");
  }

  async function handleQuery(overrideQuery?: string) {
    const q = (overrideQuery ?? query).trim();
    if (!q || isQuerying) return;
    if (!ollamaAvailable) {
      toast.error("Ollama is not running. Please start Ollama first.");
      return;
    }

    setIsQuerying(true);
    setChunks([]);
    setAnswer("");
    setFollowUpQuestions([]);
    setQueryStage("searching");

    try {
      const matchedChunks = await searchChunks(q, 3, 0.3);

      if (matchedChunks.length === 0) {
        setAnswer("No relevant document sections found for your query.");
        setQueryStage(null);
        setIsQuerying(false);
        return;
      }

      setChunks(matchedChunks);
      setQueryStage("analyzing");

      const context = matchedChunks
        .map((c) => c.content)
        .join("\n\n---\n\n");

      // Build history (last N turns)
      const recentHistory = chatHistory.slice(-MAX_HISTORY_TURNS * 2);

      const prompt = buildRAGPrompt(context, q, recentHistory);
      setQueryStage("generating");
      const generatedAnswer = await generateAnswer(prompt);
      setAnswer(generatedAnswer);

      // Update chat history
      setChatHistory((prev) => [
        ...prev,
        { role: "user", content: q },
        { role: "assistant", content: generatedAnswer },
      ]);

      // Generate follow-up questions
      setQueryStage("follow-up");
      try {
        const followUpRaw = await generateAnswer(buildFollowUpPrompt(context, q, generatedAnswer));
        const questions = followUpRaw
          .split("\n")
          .map((l) => l.replace(/^\d+[.)]\s*/, "").replace(/^[-•]\s*/, "").trim())
          .filter((l) => l.length > 10 && l.endsWith("?"))
          .slice(0, 3);
        setFollowUpQuestions(questions);
      } catch {
        // Follow-ups are optional, don't fail the query
      }
    } catch (err: any) {
      toast.error(err.message || "Query failed");
    } finally {
      setIsQuerying(false);
      setQueryStage(null);
    }
  }

  function handleFollowUp(question: string) {
    setQuery(question);
    handleQuery(question);
  }

  async function handleSummarize() {
    if (!ollamaAvailable || isSummarizing) return;
    setIsSummarizing(true);
    setSummary("");

    try {
      const passages = getRepresentativePassages(undefined, 8);
      if (passages.length === 0) {
        toast.error("No documents available to summarize.");
        setIsSummarizing(false);
        return;
      }

      const context = passages.join("\n\n---\n\n");
      const prompt = buildSummaryPrompt(context);
      const result = await generateAnswer(prompt);
      setSummary(result);
    } catch (err: any) {
      toast.error(err.message || "Summary generation failed");
    } finally {
      setIsSummarizing(false);
    }
  }

  function handleNewConversation() {
    setChatHistory([]);
    setChunks([]);
    setAnswer("");
    setFollowUpQuestions([]);
    setSummary("");
    setQuery("");
  }

  async function handleExtractGraph() {
    if (!ollamaAvailable || isExtractingGraph) return;
    setIsExtractingGraph(true);
    try {
      const graph = await extractKnowledgeGraph();
      setKnowledgeGraph(graph);
    } catch (err: any) {
      toast.error(err.message || "Knowledge graph extraction failed");
    } finally {
      setIsExtractingGraph(false);
    }
  }

  function handleConceptClick(label: string) {
    const question = `Explain ${label}`;
    setQuery(question);
    handleQuery(question);
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case "processing":
      case "embedding":
        return <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />;
      case "ready":
        return <CheckCircle className="h-3.5 w-3.5 text-primary" />;
      case "error":
        return <AlertCircle className="h-3.5 w-3.5 text-destructive" />;
      default:
        return <FileText className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };

  const readyDocs = documents.filter((d) => d.status === "ready");
  const hasDocuments = documents.length > 0;
  const multipleDocuments = readyDocs.length > 1;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-primary" />
            <h1 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">
              Document Research Assistant
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {chatHistory.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleNewConversation}
                className="text-xs"
              >
                New Conversation
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowGuide(!showGuide)}
              className="text-xs text-muted-foreground"
            >
              {showGuide ? "Hide Guide" : "Setup Guide"}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {showGuide && (
          <SetupGuide ollamaAvailable={ollamaAvailable} onClose={() => setShowGuide(false)} />
        )}

        {ollamaAvailable === false && (
          <div className="flex items-center gap-3 p-4 border border-destructive bg-destructive/10 rounded-md">
            <WifiOff className="h-5 w-5 text-destructive flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-destructive">Ollama is not running</p>
              <p className="text-xs text-muted-foreground mt-1">
                Please install and start Ollama to use the AI features. Run{" "}
                <code className="font-mono-data bg-muted px-1 py-0.5 rounded text-foreground">ollama pull llama3</code> and{" "}
                <code className="font-mono-data bg-muted px-1 py-0.5 rounded text-foreground">ollama pull nomic-embed-text</code> to download required models.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="flex-shrink-0"
              onClick={() => checkOllamaStatus().then(setOllamaAvailable)}
            >
              Retry
            </Button>
          </div>
        )}

        {embeddingProgress && (
          <div className="flex items-center gap-3 p-4 border border-primary bg-primary/5 rounded-md">
            <Loader2 className="h-5 w-5 animate-spin text-primary flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Processing document sections</p>
              <p className="text-xs text-muted-foreground font-mono-data mt-1">
                {embeddingProgress.current} / {embeddingProgress.total} sections
              </p>
              <div className="w-full bg-muted rounded-full h-1.5 mt-2">
                <div
                  className="bg-primary h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${(embeddingProgress.current / embeddingProgress.total) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Upload area */}
        <section>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleFileChange}
          />
          <div
            className={`border-2 border-dashed rounded-md p-8 text-center cursor-pointer transition-colors ${
              isDragOver
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50 hover:bg-card"
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            {isUploading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground font-mono-data">Processing PDF...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-foreground font-medium">
                  Drop PDFs here or click to upload
                </p>
                <p className="text-xs text-muted-foreground">
                  Upload multiple documents to search across all of them
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Document list */}
        {hasDocuments && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">
                Documents ({documents.length})
              </h2>
              {readyDocs.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSummarize}
                  disabled={isSummarizing}
                  className="text-xs gap-1.5"
                >
                  {isSummarizing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Summarize Document{multipleDocuments ? "s" : ""}
                </Button>
              )}
            </div>
            <div className="space-y-1.5">
              {documents.map((doc) => (
                <div key={doc.id} className="flex items-center gap-2.5 py-2 px-3 bg-card border border-border rounded text-sm">
                  {statusIcon(doc.status)}
                  <span className="truncate flex-1 text-foreground">{doc.filename}</span>
                  {(doc.status === "processing" || doc.status === "embedding") && (
                    <span className="text-xs text-muted-foreground font-mono-data">
                      {doc.status === "embedding" ? "indexing..." : "extracting..."}
                    </span>
                  )}
                  {doc.chunk_count ? (
                    <span className="score-badge">{doc.chunk_count} sections</span>
                  ) : null}
                  {doc.status === "error" && (
                    <span className="text-xs text-destructive">failed</span>
                  )}
                  {doc.status === "ready" && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleRemoveDoc(doc.id); }}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                      title="Remove document"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Summary */}
        {summary && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground mb-3">
              Document Summary
            </h2>
            <div className="bg-card border border-border rounded-md p-6">
              <div className="font-serif-gen text-base leading-relaxed text-foreground whitespace-pre-wrap">
                {summary}
              </div>
            </div>
          </section>
        )}

        {/* Knowledge Graph */}
        {readyDocs.length > 0 && (
          <KnowledgeGraphSection
            graph={knowledgeGraph}
            isExtracting={isExtractingGraph}
            onExtract={handleExtractGraph}
            onConceptClick={handleConceptClick}
            hasDocuments={readyDocs.length > 0}
          />
        )}

        {/* Chat history */}
        {chatHistory.length > 2 && <ChatHistory messages={chatHistory.slice(0, -2)} />}

        {/* Query input */}
        {readyDocs.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground mb-3">
              Ask a Question
            </h2>
            <div className="flex gap-2">
              <Input
                placeholder={
                  multipleDocuments
                    ? "Ask about any of the uploaded documents..."
                    : "What would you like to know about the document?"
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleQuery()}
                className="text-sm bg-card"
                disabled={isQuerying}
              />
              <Button onClick={() => handleQuery()} disabled={isQuerying || !query.trim()}>
                {isQuerying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
          </section>
        )}

        {/* Progress */}
        {isQuerying && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground font-mono-data">
              {queryStage === "searching" && "Searching documents..."}
              {queryStage === "analyzing" && "Analyzing relevant passages..."}
              {queryStage === "generating" && "Generating answer..."}
              {queryStage === "follow-up" && "Thinking of related questions..."}
              {!queryStage && "Processing..."}
            </p>
          </div>
        )}

        {/* Answer */}
        {answer && !isQuerying && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground mb-3">
              Answer
            </h2>
            <div className="bg-card border border-border rounded-md p-6">
              <div className="font-serif-gen text-base leading-relaxed text-foreground whitespace-pre-wrap">
                {answer}
              </div>
            </div>
          </section>
        )}

        {/* Follow-up questions */}
        {followUpQuestions.length > 0 && !isQuerying && (
          <FollowUpQuestions questions={followUpQuestions} onSelect={handleFollowUp} />
        )}

        {/* Relevant passages */}
        {chunks.length > 0 && !isQuerying && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground mb-3">
              Relevant Passages ({chunks.length})
            </h2>
            <div className="space-y-3">
              {chunks.map((chunk, idx) => (
                <PassageCard
                  key={chunk.id}
                  chunk={chunk}
                  index={idx}
                  query={query}
                  showDocName={multipleDocuments}
                />
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {!hasDocuments && !isUploading && (
          <div className="text-center py-16">
            <FileText className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">
              Upload a PDF document to get started
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
