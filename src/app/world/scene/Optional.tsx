"use client";

import { Component, type ReactNode } from "react";

/**
 * Round anything the world can do without that has its own file: Steven's model, the plane, the bridge's lamps, a
 * sign's picture. If the file doesn't arrive (a phone in a tunnel, or the site redeployed since the page was opened),
 * it is left out, or `fallback` stands in. Without this the failure takes the whole page down (WorldCanvas.tsx).
 *
 * It isn't tried again: the bundler and the loaders remember a failure until the page is reloaded.
 */
export default class Optional extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    render() {
        return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
    }
}
