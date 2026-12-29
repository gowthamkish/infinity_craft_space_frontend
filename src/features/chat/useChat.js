/**
 * useChat — manages message state and streams tokens from the chat SSE endpoint.
 *
 * The chat endpoint is POST /api/chat, which responds with an SSE stream.
 * We use fetch + ReadableStream instead of EventSource because EventSource
 * only supports GET, and we need to POST the message history.
 */

import { useState, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import api from "../../api/axios";
import { getAccessToken } from "../../api/tokenStore";
import { v4 as uuid } from "uuid";
import { fetchUserCart } from "../cartSlice";

// Must use VITE_BASE_URL (same origin the axios instance targets locally) so
// the _csrf cookie set by that origin is sent back correctly on this fetch.
// VITE_API_URL points to the production Render URL; using it from a localhost
// dev session puts the CSRF cookie on a different origin and causes 403s.
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const CHAT_URL = `${API_BASE}/api/chat`;

// Ensure the _csrf cookie is set on the same origin as CHAT_URL.
// We fetch directly (not through the axios instance) so that the cookie is
// issued by and sent back to exactly the same origin — no cross-origin mismatch.
async function ensureCsrf() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/csrf-token`, {
      credentials: "include",
    });
    if (res.ok) {
      const { csrfToken } = await res.json();
      if (csrfToken) sessionStorage.setItem("_csrf_token", csrfToken);
    }
  } catch {
    /* proceed — backend will reject with 403 if truly broken */
  }
}

// The login lives in an httpOnly cookie, but browsers that block cross-site cookies (iOS Safari, some
// privacy settings) never send it — the rest of the site falls back to a Bearer header, so chat must too.
function getBearerHeader() {
  const t = getAccessToken(); // memory-only token (never web storage)
  return t ? { Authorization: `Bearer ${t}` } : {};
}

// The access token lasts 2 hours. The shared API client renews it on a 401, but chat uses a plain fetch and would
// silently be treated as a guest after expiry. So while the customer is logged in, make one cheap authenticated
// call every so often — the API client refreshes the session if it has expired.
let lastSessionCheck = 0;
async function keepSessionFresh() {
  if (Date.now() - lastSessionCheck < 10 * 60 * 1000) return;
  try {
    await api.get("/api/auth/profile");
    lastSessionCheck = Date.now();
  } catch {
    /* not logged in or offline — chat still works as a guest */
  }
}

// POST to the chat endpoint, retrying once on CSRF 403.
async function chatFetch(history, signal) {
  const doFetch = () =>
    fetch(CHAT_URL, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": getCsrfToken(),
        ...getBearerHeader(),
      },
      body: JSON.stringify({ messages: history, sessionId: SESSION_ID }),
      signal,
    });

  let res = await doFetch();

  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    if (body.error === "Invalid CSRF token") {
      // Flush stale token, re-fetch, retry once
      sessionStorage.removeItem("_csrf_token");
      await ensureCsrf();
      res = await doFetch();
    }
  }

  return res;
}

// Stable session ID for the lifetime of this browser session
const SESSION_ID = uuid();

// Reads the same token the axios interceptor writes (sessionStorage._csrf_token)
function getCsrfToken() {
  try {
    return sessionStorage.getItem("_csrf_token") || "";
  } catch {
    return "";
  }
}

export function useChat() {
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((s) => !!s.auth?.user);
  const [messages, setMessages] = useState([
    {
      id: uuid(),
      role: "assistant",
      content:
        "Hi! I'm Aria, your Infinity Craft Space assistant 🌸 How can I help you today? You can ask me about our products, customization options, delivery, or anything else!",
      status: "done",
    },
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeTool, setActiveTool] = useState(null);
  const abortRef = useRef(null);

  const sendMessage = useCallback(
    async (text) => {
      if (isStreaming || !text.trim()) return;

      await ensureCsrf();
      if (isLoggedIn) await keepSessionFresh();

      const userMsg = {
        id: uuid(),
        role: "user",
        content: text.trim(),
        status: "done",
      };
      const assistantId = uuid();
      const assistantMsg = {
        id: assistantId,
        role: "assistant",
        content: "",
        status: "streaming",
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsStreaming(true);

      // Build the history array Claude needs (only role + content)
      const history = [...messages, userMsg]
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content }));

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const res = await chatFetch(history, ctrl.signal);

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }

        // iOS Safari may have res.body === null or no getReader support
        const canStream =
          res.body != null && typeof res.body.getReader === "function";

        const processSSELines = (rawText) => {
          const lines = rawText.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const event = JSON.parse(line.slice(6));
              if (event.type === "text") {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + event.text }
                      : m,
                  ),
                );
              } else if (event.type === "tool_start") {
                setActiveTool(event.tool);
              } else if (event.type === "tool_end") {
                setActiveTool(null);
              } else if (event.type === "action_done") {
                if (event.action === "cart_updated") dispatch(fetchUserCart());
              } else if (event.type === "done") {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, status: "done" } : m,
                  ),
                );
              } else if (event.type === "error") {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content: event.message || "Something went wrong.",
                          status: "error",
                        }
                      : m,
                  ),
                );
              }
            } catch {
              /* malformed SSE line */
            }
          }
        };

        if (canStream) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            // Parse complete SSE lines
            const lines = buffer.split("\n");
            buffer = lines.pop(); // keep last incomplete line
            processSSELines(lines.join("\n"));
          }

          // Flush any remaining buffer content
          if (buffer) processSSELines(buffer);
        } else {
          // Fallback for browsers without ReadableStream support (older iOS Safari)
          const rawText = await res.text();
          processSSELines(rawText);
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    "Sorry, I couldn't connect right now. Please try again.",
                  status: "error",
                }
              : m,
          ),
        );
      } finally {
        setIsStreaming(false);
        setActiveTool(null);
        abortRef.current = null;
      }
    },
    [isStreaming, messages, isLoggedIn],
  );

  const clearHistory = useCallback(() => {
    setMessages([
      {
        id: uuid(),
        role: "assistant",
        content: "Hi! I'm Aria 🌸 How can I help you today?",
        status: "done",
      },
    ]);
  }, []);

  const abort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    messages,
    isStreaming,
    activeTool,
    sendMessage,
    clearHistory,
    abort,
  };
}
