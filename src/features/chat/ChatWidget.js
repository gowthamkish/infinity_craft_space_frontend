import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Box,
  Fab,
  Paper,
  Typography,
  InputBase,
  IconButton,
  Tooltip,
  Slide,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import { useLocation } from "react-router-dom";
import { useChat } from "./useChat";
import ChatMessage from "./ChatMessage";

/* ── Aria lady avatar — inline SVG, Indian-inspired ─────────────── */
function AriaAvatar({ size = 34, ring = false }) {
  return (
    <Box sx={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      overflow: "hidden",
      ...(ring ? { border: "2px solid rgba(255,255,255,0.6)", boxShadow: "0 0 0 2px rgba(15, 148, 136,0.5)" } : {}),
    }}>
      <Box
        component="img"
        src="/assets/aria-avatar.jpg"
        alt="Aria"
        sx={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top" }}
      />
    </Box>
  );
}

// Mobile-only sx scope (<=768px); desktop styles stay byte-identical.
const MQ_MOBILE = "@media (max-width:768px)";

const PANEL_WIDTH  = 370;
const PANEL_HEIGHT = 540;

export default function ChatWidget() {
  const { pathname } = useLocation();
  const theme    = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [open,  setOpen]  = useState(false);
  const [input, setInput] = useState("");
  const messagesEndRef    = useRef(null);
  const inputRef          = useRef(null);

  const { messages, isStreaming, activeTool, sendMessage, clearHistory } = useChat();

  useEffect(() => {
    // Scroll the messages container only — scrollIntoView also scrolls the
    // window toward this fixed panel, yanking the page to the bottom.
    const end = messagesEndRef.current;
    const box = end?.parentElement;
    if (open && box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    // Only autofocus where there's a real keyboard — on touch devices it
    // raises the on-screen keyboard before the user has read anything.
    if (open && window.matchMedia?.("(pointer: fine)").matches) {
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 150);
    }
  }, [open]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isStreaming) return;
    sendMessage(input.trim());
    setInput("");
  }, [input, isStreaming, sendMessage]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  // Keep checkout and admin clear of the FAB/panel so it never covers
  // form fields or CTAs (admin product form, 2026-12-31 screenshots).
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) return null;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  const PRIMARY      = theme.palette.primary.main;
  const PRIMARY_DARK = theme.palette.primary.dark;
  const canSend      = !!input.trim() && !isStreaming;

  return (
    <>
      {/* ── FAB ──────────────────────────────────────────────────── */}
      {!open && (
        <Tooltip title="Chat with Aria" placement="left">
          <Fab
            onClick={() => setOpen(true)}
            aria-label="Open chat assistant"
            sx={{
              position: "fixed",
              bottom: { xs: 76, sm: 32 },
              right:  { xs: 16,  sm: 32 },
              // <=768: sit above sticky CTAs (76px) + home-indicator safe area
              [MQ_MOBILE]: {
                bottom: pathname.startsWith("/product/")
                  ? "calc(88px + env(safe-area-inset-bottom))"
                  : "calc(76px + env(safe-area-inset-bottom))",
                right: "calc(16px + env(safe-area-inset-right))",
              },
              zIndex: theme.zIndex.snackbar - 1,
              background: `linear-gradient(135deg, ${PRIMARY}, ${PRIMARY_DARK})`,
              color: "white",
              width: 56, height: 56,
              boxShadow: "0 4px 20px rgba(123, 30, 43,0.4)",
              "&:hover": {
                background: `linear-gradient(135deg, ${PRIMARY_DARK}, #4a0f19)`,
                boxShadow: "0 6px 24px rgba(123, 30, 43,0.5)",
                transform: "scale(1.06)",
              },
              transition: "all 200ms cubic-bezier(0.4,0,0.2,1)",
              p: 0, overflow: "hidden",
            }}
          >
            <AriaAvatar size={56} />
          </Fab>
        </Tooltip>
      )}

      {/* ── Panel ────────────────────────────────────────────────── */}
      <Slide direction="up" in={open} mountOnEnter unmountOnExit>
        <Paper
          elevation={isMobile ? 0 : 10}
          sx={{
            position: "fixed",
            bottom:   isMobile ? 0    : 32,
            right:    isMobile ? 0    : 32,
            left:     isMobile ? 0    : "auto",
            top:      isMobile ? 0    : "auto",
            width:    isMobile ? "100%" : PANEL_WIDTH,
            height:   isMobile ? "100%" : PANEL_HEIGHT,
            zIndex:   theme.zIndex.snackbar + 10,
            display:  "flex",
            flexDirection: "column",
            borderRadius: isMobile ? 0 : "20px",
            overflow: "hidden",
            // single clean border — no border on mobile (edge-to-edge)
            border: isMobile ? "none" : `1px solid rgba(123, 30, 43,0.15)`,
            // Full-screen panel tracks the dynamic viewport (browser chrome);
            // floating panel (600-768) can never overflow a landscape phone
            [MQ_MOBILE]: isMobile
              ? { height: "100dvh" }
              : { maxWidth: "calc(100vw - 64px)", maxHeight: "calc(100dvh - 64px)" },
          }}
        >
          {/* ── Header ─────────────────────────────────────────── */}
          <Box
            sx={{
              px: 2,
              py: 1.5,
              background: `linear-gradient(135deg, ${PRIMARY} 0%, ${PRIMARY_DARK} 100%)`,
              color: "white",
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              flexShrink: 0,
              // iOS status-bar safe area
              pt: isMobile ? "max(1.25rem, env(safe-area-inset-top))" : 1.5,
            }}
          >
            <AriaAvatar size={38} ring />

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, fontSize: "0.9rem", lineHeight: 1.2 }} noWrap>
                Aria — Craft Assistant
              </Typography>
              <Typography sx={{ opacity: 0.8, fontSize: "0.7rem", lineHeight: 1 }}>
                {isStreaming ? "Typing…" : "Online · Usually replies instantly"}
              </Typography>
            </Box>

            <Tooltip title="Clear conversation">
              <IconButton size="small" onClick={clearHistory} aria-label="Clear chat"
                sx={{ color: "rgba(255,255,255,0.8)", "&:hover": { color: "white", bgcolor: "rgba(255,255,255,0.1)" }, [MQ_MOBILE]: { minWidth: 40, minHeight: 40 } }}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title="Close">
              <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close chat"
                sx={{ color: "rgba(255,255,255,0.8)", "&:hover": { color: "white", bgcolor: "rgba(255,255,255,0.1)" }, [MQ_MOBILE]: { minWidth: 40, minHeight: 40 } }}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {/* ── Messages ───────────────────────────────────────── */}
          <Box sx={{
            flex: 1,
            overflowY: "auto",
            px: { xs: 1.5, sm: 1.5 },
            [MQ_MOBILE]: { px: 2 },
            py: 1.5,
            bgcolor: "#f7f4ee",
            display: "flex",
            flexDirection: "column",
            "&::-webkit-scrollbar": { width: 4 },
            "&::-webkit-scrollbar-thumb": { bgcolor: "rgba(0,0,0,0.12)", borderRadius: 2 },
          }}>
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                activeTool={msg.status === "streaming" ? activeTool : null}
              />
            ))}
            <div ref={messagesEndRef} />
          </Box>

          {/* ── Input area ─────────────────────────────────────── */}
          <Box sx={{
            px: 1.5,
            pt: 1,
            pb: isMobile ? "max(0.75rem, env(safe-area-inset-bottom))" : 0.75,
            bgcolor: "background.paper",
            flexShrink: 0,
            borderTop: "1px solid rgba(0,0,0,0.08)",
          }}>
            {/* Single rounded container — replaces TextField to avoid double-border */}
            <Box sx={{
              display: "flex",
              alignItems: "flex-end",
              gap: 0.75,
              border: `1.5px solid`,
              borderColor: "rgba(0,0,0,0.15)",
              borderRadius: "14px",
              bgcolor: "#fff",
              px: 1.5,
              py: 0.75,
              transition: "border-color 150ms",
              "&:focus-within": {
                borderColor: PRIMARY,
                boxShadow: `0 0 0 3px rgba(123, 30, 43,0.1)`,
              },
            }}>
              <InputBase
                inputRef={inputRef}
                fullWidth
                multiline
                maxRows={isMobile ? 5 : 4}
                placeholder="Ask about products, orders, delivery…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isStreaming}
                inputProps={{ "aria-label": "Type your message" }}
                sx={{
                  fontSize: { xs: "1rem", sm: "0.875rem" },
                  [MQ_MOBILE]: { fontSize: "1rem" },
                  lineHeight: 1.5,
                  flex: 1,
                  "& .MuiInputBase-input": {
                    p: 0,
                    "&::placeholder": { color: "rgba(0,0,0,0.38)", opacity: 1 },
                  },
                }}
              />
              <IconButton
                onClick={handleSend}
                disabled={!canSend}
                size="small"
                aria-label="Send message"
                sx={{
                  flexShrink: 0,
                  width: 34,
                  height: 34,
                  [MQ_MOBILE]: { width: 40, height: 40 },
                  mb: 0.25,
                  background: canSend
                    ? `linear-gradient(135deg, ${PRIMARY}, ${PRIMARY_DARK})`
                    : "transparent",
                  color: canSend ? "white" : "rgba(0,0,0,0.26)",
                  borderRadius: "10px",
                  transition: "all 150ms",
                  "&:hover": { transform: canSend ? "scale(1.08)" : "none" },
                }}
              >
                <SendIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Box>

            {/* Branding */}
            <Typography sx={{ fontSize: "0.62rem", color: "rgba(0,0,0,0.35)", mt: 0.6, textAlign: "center", [MQ_MOBILE]: { fontSize: "0.6875rem" } }}>
              Powered by Claude AI · Responses may not always be accurate
            </Typography>
          </Box>
        </Paper>
      </Slide>
    </>
  );
}
