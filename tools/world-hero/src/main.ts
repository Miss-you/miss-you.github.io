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

  const card = stage.querySelector<HTMLElement>('[data-world-tooltip]');
  const cardTitle = card?.querySelector<HTMLElement>('[data-tooltip-title]');
  const cardSub = card?.querySelector<HTMLElement>('[data-tooltip-subtitle]');
  const cardLink = card?.querySelector<HTMLAnchorElement>('[data-tooltip-link]');

  const btnRotate = stage.querySelector<HTMLButtonElement>('[data-world-rotate]');
  const btnPause = stage.querySelector<HTMLButtonElement>('[data-world-pause]');

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  // Cache stage dimensions via ResizeObserver to avoid per-frame synchronous reflows
  let stageWidth = Math.max(canvasMount.clientWidth, 300);
  let stageHeight = Math.max(canvasMount.clientHeight, 300);
  const dimObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0 && rect.height > 0) {
            stageWidth = rect.width;
            stageHeight = rect.height;
          }
        })
      : null;
  dimObserver?.observe(canvasMount);

  let activeLandmarkId: string | null = null;
  let controller: WorldHeroController;
  try {
    controller = new WorldHeroController({
      container: canvasMount,
      landmarks: config.landmarks,
      initialTheme: readCurrentTheme(),
      reducedMotion,
      callbacks: {
        onLandmarkChange: (landmark) => {
          activeLandmarkId = landmark?.id ?? null;
          updateCardContent(landmark);
          highlightPill(activeLandmarkId);
        },
        onLandmarkPosition: (pos) => {
          updateCardTransform(pos);
        },
        onBridgeToggle: (spun) => {
          if (btnRotate) {
            btnRotate.setAttribute('aria-pressed', String(spun));
          }
        },
      },
    });
    stage.dataset.worldState = 'ready';
  } catch {
    dimObserver?.disconnect();
    showFallback(stage, config.ui.fallbackNotice);
    if (btnRotate) btnRotate.hidden = true;
    if (btnPause) btnPause.hidden = true;
    // Dock pills are native <a href="..."> links, so fallback navigation works natively!
    return;
  }

  function updateCardContent(landmark: LandmarkConfig | null): void {
    if (!card || !cardTitle || !cardSub || !cardLink) return;
    if (!landmark) {
      card.hidden = true;
      cardLink.removeAttribute('href');
      return;
    }
    cardTitle.textContent = landmark.label;
    cardSub.textContent = landmark.subtitle;
    cardLink.href = landmark.href;
    cardLink.textContent = config?.ui.openLink ?? 'Enter ↗';
    if (landmark.external) {
      cardLink.target = '_blank';
      cardLink.rel = 'noopener noreferrer';
    } else {
      cardLink.removeAttribute('target');
      cardLink.removeAttribute('rel');
    }
    card.hidden = false;
  }

  function updateCardTransform(pos: { x: number; y: number } | null): void {
    if (!card || !pos) return;
    const maxX = Math.max(stageWidth - 230, 14);
    const clampedX = Math.min(Math.max(pos.x + 22, 14), maxX);
    const minY = stageWidth <= 768 ? 112 : 74;
    const maxY = Math.max(stageHeight - 130, minY);
    const clampedY = Math.min(Math.max(pos.y - 68, minY), maxY);
    card.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
  }

  function highlightPill(activeId: string | null): void {
    const pills = stage!.querySelectorAll<HTMLElement>('[data-landmark-pill]');
    for (const pill of pills) {
      pill.classList.toggle('is-active', pill.dataset.landmarkPill === activeId);
    }
  }

  // Progressively enhanced <a> dock pills:
  // First click previews the landmark in 3D & opens the arrival card; clicking the active pill again (or Cmd/Ctrl-click) navigates natively.
  const pills = stage.querySelectorAll<HTMLAnchorElement>('[data-landmark-pill]');
  for (const pill of pills) {
    const id = pill.dataset.landmarkPill;
    if (!id) continue;
    pill.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      if (activeLandmarkId === id) {
        return;
      }
      event.preventDefault();
      controller.walkToLandmark(id);
    });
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

  // Keyboard game controls: Left/Right or A/D to step landmarks, R to spin wheel, Enter to open
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      controller.stepLandmark(1);
    } else if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      controller.stepLandmark(-1);
    } else if (event.key === 'r' || event.key === 'R') {
      controller.toggleBridge();
    } else if (event.key === 'Enter' && document.activeElement === document.body) {
      const active = controller.getActiveLandmark();
      if (active) window.location.assign(active.href);
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  // Sync with site-wide Light/Dark toggle
  const syncTheme = () => controller.setTheme(readCurrentTheme());
  const observer = new MutationObserver(syncTheme);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.body) {
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  // Preserve bfcache when event.persisted is true; only dispose on real unload
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    window.removeEventListener('keydown', handleKeyDown);
    observer.disconnect();
    dimObserver?.disconnect();
    controller.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountWorldHero, { once: true });
} else {
  mountWorldHero();
}
