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

  let controller: WorldHeroController;
  try {
    controller = new WorldHeroController({
      container: canvasMount,
      landmarks: config.landmarks,
      initialTheme: readCurrentTheme(),
      reducedMotion,
      callbacks: {
        onLandmarkActive: (landmark, pos, arrived) => {
          updateArrivalCard(landmark, pos, arrived);
          highlightPill(landmark?.id ?? null);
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
    showFallback(stage, config.ui.fallbackNotice);
    if (btnRotate) btnRotate.hidden = true;
    if (btnPause) btnPause.hidden = true;
    const landmarkById = new Map(config.landmarks.map((item) => [item.id, item]));
    const fallbackPills = stage.querySelectorAll<HTMLButtonElement>('[data-landmark-pill]');
    for (const pill of fallbackPills) {
      const target = pill.dataset.landmarkPill ? landmarkById.get(pill.dataset.landmarkPill) : null;
      if (!target) continue;
      pill.addEventListener('click', () => {
        if (target.external) {
          window.open(target.href, '_blank', 'noopener,noreferrer');
        } else {
          window.location.assign(target.href);
        }
      });
    }
    return;
  }

  function updateArrivalCard(
    landmark: LandmarkConfig | null,
    pos: { x: number; y: number } | null,
    arrived: boolean
  ): void {
    if (!card || !cardTitle || !cardSub || !cardLink) return;
    if (!landmark || !pos) {
      card.hidden = true;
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
    card.dataset.arrived = String(arrived);

    const maxX = Math.max(canvasMount!.clientWidth - 230, 14);
    const clampedX = Math.min(Math.max(pos.x + 22, 14), maxX);
    const maxY = Math.max(canvasMount!.clientHeight - 130, 74);
    const clampedY = Math.min(Math.max(pos.y - 68, 74), maxY);
    card.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
    card.hidden = false;
  }

  function highlightPill(activeId: string | null): void {
    const pills = stage!.querySelectorAll<HTMLElement>('[data-landmark-pill]');
    for (const pill of pills) {
      pill.classList.toggle('is-active', pill.dataset.landmarkPill === activeId);
    }
  }

  // Clicking a dock pill walks the traveler to that landmark in 3D (double-click or Enter card navigates)
  const pills = stage.querySelectorAll<HTMLButtonElement>('[data-landmark-pill]');
  for (const pill of pills) {
    const id = pill.dataset.landmarkPill;
    if (!id) continue;
    pill.addEventListener('click', () => {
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

  window.addEventListener('pagehide', () => {
    window.removeEventListener('keydown', handleKeyDown);
    observer.disconnect();
    controller.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountWorldHero, { once: true });
} else {
  mountWorldHero();
}
