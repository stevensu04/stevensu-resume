"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Copies `text` to the clipboard, trying three ways in order:
 *  1. navigator.clipboard, which needs a secure context and a focused document. Embedded
 *     browsers and some privacy settings refuse it with NotAllowedError.
 *  2. A hidden textarea and document.execCommand("copy"), which works in most of those.
 *  3. Selecting the code block itself (`targetId`), so the reader only has to press Cmd/Ctrl+C.
 * The button only says "Copied" when 1 or 2 really succeeded.
 */
async function writeToClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // fall through to the legacy path
    }

    const previous = document.activeElement as HTMLElement | null;
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    let ok = false;
    try {
        ok = document.execCommand("copy");
    } catch {
        ok = false;
    }
    area.remove();
    previous?.focus();
    return ok;
}

function selectText(targetId: string) {
    const el = document.getElementById(targetId);
    const selection = window.getSelection();
    if (!el || !selection) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
}

export default function CopyButton({ text, label, targetId }: { text: string; label: string; targetId: string }) {
    const [state, setState] = useState<"idle" | "copied" | "selected">("idle");
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => () => clearTimeout(timer.current), []);

    async function copy() {
        if (await writeToClipboard(text)) {
            setState("copied");
        } else {
            selectText(targetId);
            setState("selected");
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), state === "selected" ? 4000 : 2000);
    }

    return (
        <>
            <button
                type="button"
                onClick={copy}
                aria-label={`Copy ${label}`}
                className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
                {state === "copied" ? "Copied" : state === "selected" ? "Selected: press Cmd/Ctrl+C" : "Copy"}
            </button>
            <span className="sr-only" role="status">
                {state === "copied" ? "Copied to the clipboard" : state === "selected" ? "Text selected, press Control or Command C to copy" : ""}
            </span>
        </>
    );
}
