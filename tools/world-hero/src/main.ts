import type { LandmarkConfig, ThemeMode, WorldHeroConfig } from './types';
import { WorldHeroController } from './world';

function readCurrentTheme(): ThemeMode {
  if (document.documentElement.dataset.theme === 'dark') return 'dark';
  if (document.body?.classList.contains('dark')) return 'dark';
  return 'light';
}

function readConfig(): WorldHeroConfig | null {
  const el = document.getElementById('world-hero-config');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as WorldHeroConfig;
  } catch {
    return null;
  }
}

function showFallback(stage: HTMLElement, message: string): void {
  stage.dataset.worldState = 'fallback';
  const note = stage.querySelector<HTMLElement>('[data-world-fallback]');
  if (note) {
    note.textContent = message;
    note.hidden = false;
  }
}

function mountWorldHero(): void {
  const stage = document.querySelector<HTMLElement>('[data-world-hero]');
  if (!stage) return;

  const config = readConfig();
  if (!config) return;

  const canvasMount = stage.querySelector<HTMLElement>('[data-world-canvas]');
  if (!canvasMount) return;

  const tooltip = stage.querySelector<HTMLElement>('[data-world-tooltip]');
  const tooltipTitle = tooltip?.querySelector<HTMLElement>('[data-tooltip-title]');
  const tooltipSub = tooltip?.querySelector<HTMLElement>('[data-tooltip-subtitle]');
  const tooltipLink = tooltip?.querySelector<HTMLAnchorElement>('[data-tooltip-link]');

  const btnRotate = stage.querySelector<HTMLButtonElement>('[data-world-rotate]');
  const btnPause = stage.querySelector<HTMLButtonElement>('[data-world-pause]');

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  let controller: WorldHeroController;
  try {
    controller = new WorldHeroController({
      container: canvasMount,
      landmarks: config.landmarks,
      initialTheme: readCurrentTheme(),
      reducedMotion,
      callbacks: {
        onLandmarkHover: (landmark, pos) => {
          updateTooltip(landmark, pos);
          highlightPill(landmark?.id ?? null);
        },
        onLandmarkSelect: (landmark) => {
          if (landmark.external) {
            window.open(landmark.href, '_blank', 'noopener,noreferrer');
          } else {
            window.location.assign(landmark.href);
          }
        },
        onBridgeToggle: (rotated) => {
          if (btnRotate) {
            btnRotate.setAttribute('aria-pressed', String(rotated));
          }
        },
      },
    });
    stage.dataset.worldState = 'ready';
  } catch {
    showFallback(stage, config.ui.fallbackNotice);
    return;
  }

  function updateTooltip(landmark: LandmarkConfig | null, pos: { x: number; y: number } | null): void {
    if (!tooltip || !tooltipTitle || !tooltipSub || !tooltipLink) return;
    if (!landmark || !pos) {
      tooltip.hidden = true;
      return;
    }
    tooltipTitle.textContent = landmark.label;
    tooltipSub.textContent = landmark.subtitle;
    tooltipLink.href = landmark.href;
    tooltipLink.textContent = config?.ui.openLink ?? 'Open';
    if (landmark.external) {
      tooltipLink.target = '_blank';
      tooltipLink.rel = 'noopener noreferrer';
    } else {
      tooltipLink.removeAttribute('target');
      tooltipLink.removeAttribute('rel');
    }

    const maxX = Math.max(canvasMount!.clientWidth - 210, 12);
    const clampedX = Math.min(Math.max(pos.x - 95, 12), maxX);
    const clampedY = Math.max(pos.y - 84, 12);
    tooltip.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
    tooltip.hidden = false;
  }

  function highlightPill(activeId: string | null): void {
    const pills = stage!.querySelectorAll<HTMLElement>('[data-landmark-pill]');
    for (const pill of pills) {
      pill.classList.toggle('is-active', pill.dataset.landmarkPill === activeId);
    }
  }

  // Wire quick-jump pills so hovering a pill also highlights the 3D landmark
  const pills = stage.querySelectorAll<HTMLElement>('[data-landmark-pill]');
  for (const pill of pills) {
    const id = pill.dataset.landmarkPill ?? null;
    pill.addEventListener('mouseenter', () => controller.focusLandmark(id));
    pill.addEventListener('mouseleave', () => controller.focusLandmark(null));
  }

  if (btnRotate) {
    btnRotate.addEventListener('click', () => controller.toggleBridge());
  }

  if (btnPause) {
    let paused = reducedMotion;
    const syncPauseLabel = () => {
      btnPause.textContent = paused ? config.ui.resumeMotion : config.ui.pauseMotion;
      btnPause.setAttribute('aria-pressed', String(paused));
    };
    syncPauseLabel();
    btnPause.addEventListener('click', () => {
      paused = !paused;
      controller.setUserPaused(paused);
      syncPauseLabel();
    });
  }

  // Sync with site-wide Light/Dark toggle
  const syncTheme = () => controller.setTheme(readCurrentTheme());
  const observer = new MutationObserver(syncTheme);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.body) {
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  window.addEventListener('pagehide', () => {
    observer.disconnect();
    controller.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountWorldHero, { once: true });
} else {
  mountWorldHero();
}
