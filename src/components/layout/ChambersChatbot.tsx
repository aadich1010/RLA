import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  MessageSquare,
  RotateCcw,
  Scale,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  generateChatbotReply,
  type ChatbotActionLink,
  type ChatbotContextState,
} from "@/lib/chatbot/chambers-assistant";
import { cn } from "@/lib/utils/cn";
import type { ResolvedFirmConfig } from "@/types";

interface ChatMessage {
  id: string;
  sender: "assistant" | "user";
  text: string;
  timestamp: string;
  actions?: ChatbotActionLink[];
  suggestions?: string[];
}

interface ChambersChatbotProps {
  config: ResolvedFirmConfig;
  isStandalone?: boolean;
}

const INITIAL_SUGGESTIONS = [
  "Practice Areas",
  "Free Legal Drafts (EN / اردو)",
  "Track My Case",
  "Office Hours & Consultation",
] as const;

function formatCurrentTime(): string {
  try {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function createWelcomeMessage(firmName: string): ChatMessage {
  return {
    id: "welcome-msg",
    sender: "assistant",
    text: `Assalam-o-Alaikum! Welcome to **${firmName}** (Lahore, Pakistan).\n\nI can answer questions in **English, Roman Urdu, or اردو** based on our website — including practice areas, 18 free bilingual legal drafts, court case tracking, and consultations. How may I assist you?`,
    timestamp: formatCurrentTime(),
    suggestions: [...INITIAL_SUGGESTIONS],
  };
}

/**
 * Safely renders lightweight **bold** emphasis and newlines without innerHTML.
 */
function renderFormattedText(text: string): ReactNode {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx} className="block">
        {parts.map((part, partIdx) => {
          if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
              <strong key={partIdx} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={partIdx}>{part}</span>;
        })}
        {line === "" ? "\u00A0" : null}
      </span>
    );
  });
}

export function ChambersChatbot({
  config,
  isStandalone = false,
}: ChambersChatbotProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [contextState, setContextState] = useState<ChatbotContextState>({});
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(config.firmName),
  ]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isTyping, open]);

  useEffect(() => {
    if (open) {
      const focusTimer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(focusTimer);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  function sendMessage(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: "user",
      text: trimmed,
      timestamp: formatCurrentTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const currentContext = contextState;

    replyTimerRef.current = window.setTimeout(() => {
      const reply = generateChatbotReply(trimmed, config, currentContext);
      setContextState({ lastTopic: reply.topic ?? currentContext.lastTopic });

      const assistantMsg: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: "assistant",
        text: reply.text,
        timestamp: formatCurrentTime(),
        actions: reply.actions,
        suggestions: reply.suggestions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
      replyTimerRef.current = null;
    }, 220);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(input);
  }

  function handleResetChat() {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setIsTyping(false);
    setContextState({});
    setMessages([createWelcomeMessage(config.firmName)]);
  }

  function handleNavigateAction(href: string) {
    navigate(href);
    if (window.innerWidth < 768) {
      setOpen(false);
    }
  }

  return (
    <div
      data-rla-editor-ui="true"
      data-chambers-chatbot="true"
      className={cn(
        "fixed right-3 z-40 flex flex-col items-end sm:right-4",
        isStandalone
          ? "bottom-[4.5rem]"
          : "bottom-3 sm:bottom-4"
      )}
    >
      {/* Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Rehmat Law Associates Legal Assistant"
          className="mb-3 flex h-[min(540px,calc(100svh-7.5rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-sm border border-champagne/45 bg-ivory text-midnight shadow-[0_24px_60px_-14px_rgba(10,17,40,0.65)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-champagne/30 bg-midnight px-4 py-3 text-ivory">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/55 bg-navy text-champagne">
                <Scale className="h-4 w-4" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-midnight bg-emerald-400"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-semibold tracking-wide text-ivory">
                  RLA Legal Assistant
                </p>
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-champagne">
                  Online &bull; English &amp; اردو
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ivory/70 transition-colors hover:bg-white/10 hover:text-champagne"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close legal assistant"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ivory/70 transition-colors hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Privacy Guard Banner */}
          <div className="flex items-center gap-2 border-b border-midnight/10 bg-white px-3.5 py-2 text-[10.5px] leading-snug text-mutedslate">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-champagne"
              aria-hidden="true"
            />
            <span>
              Public website guide &bull; Please do not share passwords, CNIC, or
              sensitive personal data here.
            </span>
          </div>

          {/* Message List */}
          <div
            ref={scrollContainerRef}
            className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.sender === "user";
              const isLast = idx === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col",
                    isUser ? "items-end" : "items-start"
                  )}
                >
                  <div
                    dir="auto"
                    className={cn(
                      "max-w-[88%] rounded-sm px-3.5 py-2.5 text-[12.5px] leading-relaxed shadow-sm",
                      isUser
                        ? "bg-midnight text-ivory"
                        : "border border-midnight/10 bg-white text-midnight"
                    )}
                  >
                    <div className="space-y-0.5">
                      {renderFormattedText(msg.text)}
                    </div>

                    {/* Action Links */}
                    {!isUser && msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-midnight/10 pt-2.5">
                        {msg.actions.map((action) => (
                          <button
                            key={`${msg.id}-${action.href}-${action.label}`}
                            type="button"
                            onClick={() => handleNavigateAction(action.href)}
                            className="inline-flex items-center gap-1 rounded-sm border border-champagne/60 bg-midnight px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-champagne transition-colors hover:bg-navy hover:text-ivory"
                          >
                            <span>{action.label}</span>
                            <ArrowUpRight
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {msg.timestamp && (
                    <span className="mt-1 px-1 text-[9.5px] text-mutedslate/80">
                      {msg.timestamp}
                    </span>
                  )}

                  {/* Quick Suggestions under latest assistant reply */}
                  {!isUser &&
                    isLast &&
                    !isTyping &&
                    msg.suggestions &&
                    msg.suggestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((chip) => (
                          <button
                            key={`${msg.id}-${chip}`}
                            type="button"
                            onClick={() => sendMessage(chip)}
                            className="rounded-full border border-midnight/15 bg-white px-2.5 py-1 text-[11px] font-medium text-midnight transition-colors hover:border-champagne hover:bg-champagne/15"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-1 rounded-sm border border-midnight/10 bg-white px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-champagne [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-champagne [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-champagne" />
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-midnight/10 bg-white p-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              dir="auto"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, Roman Urdu, or اردو..."
              maxLength={400}
              aria-label="Type your message to the legal assistant"
              className="flex-1 rounded-sm border border-midnight/15 bg-ivory/60 px-3 py-2 text-xs text-midnight placeholder:text-mutedslate/70 focus:border-champagne focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne/25"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-midnight text-champagne transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Compact Circular Icon-Only Chatbot Launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={
          open
            ? "Close Rehmat Law Associates Legal Assistant"
            : "Open Rehmat Law Associates Legal Assistant"
        }
        title={open ? "Close Legal Assistant" : "RLA Legal Assistant"}
        className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-champagne/70 bg-midnight text-champagne shadow-[0_10px_28px_-6px_rgba(10,17,40,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:border-champagne hover:bg-navy hover:shadow-[0_14px_32px_-6px_rgba(197,160,89,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <span className="relative flex items-center justify-center">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-midnight"
            />
          </span>
        )}
      </button>
    </div>
  );
}
