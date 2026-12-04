"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/services/api";
import { ChatCategory, ThemeMode, UserDto } from "@/types/chat";

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  token: string;
  user: UserDto;
  onUpdated: (user: UserDto) => void;
}

export function applyThemeOverride(theme: ThemeMode) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (theme === "system") {
    try {
      localStorage.removeItem("color-scheme");
    } catch {}
    if (meta) meta.setAttribute("content", "light dark");
  } else {
    try {
      localStorage.setItem("color-scheme", theme);
    } catch {}
    if (meta) meta.setAttribute("content", theme);
  }
}

export function SettingsDialog({
  open,
  onClose,
  token,
  user,
  onUpdated,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [chatbotName, setChatbotName] = useState(user.preferences.chatbotName);
  const [theme, setTheme] = useState<ThemeMode>(user.preferences.theme);
  const [defaultCategory, setDefaultCategory] = useState<ChatCategory>(
    user.preferences.defaultCategory
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setChatbotName(user.preferences.chatbotName);
      setTheme(user.preferences.theme);
      setDefaultCategory(user.preferences.defaultCategory);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, user]);

  // Fallback for browsers lacking <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      applyThemeOverride(theme);
      const updated = await api.updatePreferences(token, {
        chatbotName,
        theme,
        defaultCategory,
      });
      onUpdated(updated);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-2xl p-6 shadow-2xl border"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-color)",
        color: "var(--text-primary)",
      }}
    >
      <div className="flex items-center justify-between mb-5">
        <h1 id="settings-title" className="text-lg font-bold">
          Personalization Settings
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="p-1.5 rounded-lg hover:opacity-80"
          style={{ backgroundColor: "var(--bg-muted)" }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label htmlFor="chatbot-name" className="block text-sm font-medium mb-1">
            Chatbot Name
          </label>
          <input
            id="chatbot-name"
            type="text"
            autoFocus
            required
            maxLength={40}
            value={chatbotName}
            onChange={(e) => setChatbotName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-color)",
            }}
          />
        </div>

        <div>
          <span className="block text-sm font-medium mb-1.5">Theme Preference</span>
          <div className="grid grid-cols-3 gap-2">
            {(["system", "light", "dark"] as ThemeMode[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setTheme(opt)}
                className={`py-2 px-3 rounded-lg border text-sm font-medium capitalize transition ${
                  theme === opt ? "ring-2 ring-blue-500" : "opacity-80"
                }`}
                style={{
                  backgroundColor:
                    theme === opt ? "var(--bg-muted)" : "var(--bg-canvas)",
                  borderColor: "var(--border-color)",
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="default-cat" className="block text-sm font-medium mb-1">
            Default Chat Category
          </label>
          <select
            id="default-cat"
            value={defaultCategory}
            onChange={(e) => setDefaultCategory(e.target.value as ChatCategory)}
            className="w-full px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-color)",
            }}
          >
            <option value="CASUAL">Casual</option>
            <option value="PROFESSIONAL">Professional</option>
            <option value="CREATIVE">Creative</option>
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ backgroundColor: "var(--bg-muted)" }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
