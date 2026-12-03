// Small adjustments to the runtime-owned UI that give BG Studio its own feel.
// Each hook owns one DOM patch and fully undoes it on unmount.

import { useEffect, useLayoutEffect } from "react";

import { useToolcraftDispatch } from "@/toolcraft/runtime/react";

import { appIdentity } from "./app-identity";
import studioIcon from "./assets/bg-studio-icon.svg";
import { ditherTargets } from "./dither-settings";
import styles from "./dither-preview.module.css";
import { effectPresets, effectTargets } from "./effect-presets";

const controlsPanelSelector = '[data-panel-type="controls"]';
const clickResetTargets = new Set<string>([effectTargets.strength, effectTargets.texture, ditherTargets.contrast]);

export function useStudioChrome(currentLook: unknown) {
  useRoundedZoomReadout();
  useLookArrowKeys(currentLook);
  useSliderValueClickReset();
  useStudioBranding();
  useDockedControlsPanel();
}

/** Shows whole-percent zoom in the toolbar while canvas state keeps the exact value. */
function useRoundedZoomReadout() {
  useLayoutEffect(() => {
    const toolbar = document.querySelector('[data-toolcraft-inspect-toolbar="true"]');
    if (!toolbar) return;

    function roundReadout() {
      const number = toolbar?.querySelector("span[data-panel-drag-ignore]")?.firstChild;
      if (number?.nodeType !== Node.TEXT_NODE) return;

      const fractional = /^(\d+\.\d+)(%?)$/.exec(number.nodeValue ?? "");
      if (fractional) number.nodeValue = Math.round(Number(fractional[1])) + fractional[2];
    }

    roundReadout();
    const observer = new MutationObserver(roundReadout);
    observer.observe(toolbar, { characterData: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
}

/** Up/Down on the closed Look select steps through looks without opening the menu. */
function useLookArrowKeys(currentLook: unknown) {
  const dispatch = useToolcraftDispatch();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!(event.target instanceof HTMLElement)) return;

      const trigger = event.target.closest('[role="combobox"][aria-expanded="false"]');
      if (!trigger?.closest(`[data-toolcraft-control-target="${effectTargets.preset}"]`)) return;

      event.preventDefault();
      event.stopPropagation();

      const currentIndex = effectPresets.findIndex(({ id }) => id === currentLook);
      const nextLook = effectPresets[currentIndex + (event.key === "ArrowDown" ? 1 : -1)];
      if (nextLook) {
        dispatch({ type: "controls.setValue", target: effectTargets.preset, value: nextLook.id });
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [currentLook, dispatch]);
}

/** Clicking the value of selected sliders resets them instead of opening the value editor. */
function useSliderValueClickReset() {
  const dispatch = useToolcraftDispatch();

  useEffect(() => {
    function handlePointer(event: MouseEvent) {
      if (event.button !== 0 || !(event.target instanceof HTMLElement)) return;
      const target = event.target
        .closest('button[aria-label^="Edit "]')
        ?.closest<HTMLElement>("[data-toolcraft-control-target]")
        ?.dataset.toolcraftControlTarget;
      if (!target || !clickResetTargets.has(target)) return;
      // Keyboard activation (detail 0) keeps opening the editor.
      if (event.type === "click" && event.detail === 0) return;

      // The built-in value editor can activate on release as well as click.
      event.stopPropagation();
      if (event.type === "click") {
        event.preventDefault();
        dispatch({ type: "controls.resetTargets", targets: [target], label: "Reset slider value" });
      }
    }

    const pointerEvents = ["pointerup", "mouseup", "click"] as const;
    for (const eventName of pointerEvents) document.addEventListener(eventName, handlePointer, true);
    return () => {
      for (const eventName of pointerEvents) document.removeEventListener(eventName, handlePointer, true);
    };
  }, [dispatch]);
}

/** Sets the page title and puts the app icon in front of the controls panel title. */
function useStudioBranding() {
  useEffect(() => {
    document.title = appIdentity.title;

    const panel = document.querySelector(controlsPanelSelector);
    const icon = document.createElement("img");
    icon.src = studioIcon;
    icon.alt = "";
    icon.width = 18;
    icon.height = 18;
    icon.draggable = false;
    icon.className = styles.panelIcon;

    function placeIcon() {
      const title = panel?.querySelector('[data-slot="properties-panel-header"] > p');
      if (!title || icon.parentElement === title) return;
      title.classList.add(styles.panelTitle);
      title.prepend(icon);
    }

    placeIcon();
    // The runtime can remount the header when resetting controls.
    const observer = new MutationObserver(placeIcon);
    if (panel) observer.observe(panel, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      icon.parentElement?.classList.remove(styles.panelTitle);
      icon.remove();
    };
  }, []);
}

/** Docks the controls panel to the right edge once the runtime has measured the viewport. */
function useDockedControlsPanel() {
  const dispatch = useToolcraftDispatch();

  useEffect(() => {
    // Two frames: the runtime panel measures itself during the first.
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        dispatch({ type: "panels.update", panelId: "controls", patch: { snapEdge: "right", offset: { x: 0, y: 0 } } });
      });
    });
    return () => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, [dispatch]);
}

/** Width the docked controls panel covers on wide viewports, including its gap. */
export function getControlsPanelInset(viewportWidth: number): number {
  if (viewportWidth < 760) return 0;
  const panel = document.querySelector(controlsPanelSelector);
  return (panel?.getBoundingClientRect().width || 308) + 12;
}
