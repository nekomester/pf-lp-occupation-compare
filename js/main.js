/* 職業比較アプリ LP
   - ハンバーガーメニュー
   - スクロールで表示（IntersectionObserver）
   - FAQ のアコーディオン
   - 画面イメージのスライダー（scroll-snap ＋ 前後ボタン。見た目はループ）
   ライブラリは使わない。 */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  /* ---------- ハンバーガーメニュー ---------- */
  const initMenu = () => {
    const button = document.querySelector('.menu-btn');
    const menu = document.getElementById('sp-menu');
    if (!button || !menu) return;

    const background = [document.querySelector('main'), document.querySelector('.footer')];
    const pcQuery = window.matchMedia('(min-width: 1024px)');

    const CLOSE_DURATION = 250; // CSS の閉じる動き（.sp-menu__panel の transition）と合わせる
    let hideTimer;

    // 開く: hidden を外して位置を確定させてから .is-open を付ける（CSS の transition で動かす）
    // 閉じる: .is-open を外し、動き終わってから hidden に戻す
    const showMenu = () => {
      clearTimeout(hideTimer);
      menu.hidden = false;
      menu.getBoundingClientRect(); // 閉じた状態を一度描かせてから、開いた状態に切り替える
      menu.classList.add('is-open');
    };

    const hideMenu = ({ immediate = false } = {}) => {
      menu.classList.remove('is-open');
      clearTimeout(hideTimer);
      if (immediate || reduceMotion.matches) {
        menu.hidden = true;
      } else {
        hideTimer = setTimeout(() => (menu.hidden = true), CLOSE_DURATION);
      }
    };

    const setOpen = (open, { returnFocus = false, immediate = false } = {}) => {
      if (open) {
        showMenu();
      } else {
        hideMenu({ immediate });
      }
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
      document.documentElement.classList.toggle('is-menu-open', open);
      // 開いている間は、背景を操作・読み上げの対象から外す
      background.forEach((el) => el && (el.inert = open));
      if (open) {
        menu.querySelector('a')?.focus();
      } else if (returnFocus) {
        button.focus();
      }
    };

    const isOpen = () => button.getAttribute('aria-expanded') === 'true';

    button.addEventListener('click', () => {
      setOpen(!isOpen());
    });

    // メニュー内のリンクや、背景の暗幕を押したら閉じる
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a') || e.target.closest('[data-menu-close]')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false, { returnFocus: true });
      }
    });

    // PC 幅になったら閉じる（メニューは PC では使わない）
    pcQuery.addEventListener('change', (e) => {
      if (e.matches && isOpen()) setOpen(false, { immediate: true });
    });
  };

  /* ---------- スクロールで表示 ---------- */
  const initReveal = () => {
    const targets = document.querySelectorAll('.reveal');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    targets.forEach((el) => observer.observe(el));
  };

  /* ---------- アコーディオン ---------- */
  const initAccordion = () => {
    document.querySelectorAll('[data-accordion]').forEach((accordion) => {
      const buttons = accordion.querySelectorAll('.faq__btn');

      const running = new WeakMap(); // パネルごとの動作中のアニメーション

      // 回答の高さを 0 ⇔ 中身の高さ で動かし、中身を少し下からフェードさせる
      const animatePanel = (panel, open) => {
        const inner = panel.firstElementChild;
        // 開閉の途中で押されたら、今の高さから逆向きに動かす
        const startHeight = panel.hidden ? 0 : panel.getBoundingClientRect().height;
        running.get(panel)?.forEach((a) => a.cancel());

        panel.hidden = false;
        const endHeight = open ? panel.scrollHeight : 0;
        const options = { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };

        const height = panel.animate(
          [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
          options
        );
        const fade = inner.animate(
          open
            ? [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }]
            : [{ opacity: 1 }, { opacity: 0 }],
          { ...options, duration: open ? 360 : 200 }
        );
        running.set(panel, [height, fade]);

        height.onfinish = () => {
          running.delete(panel);
          if (!open) panel.hidden = true;
        };
      };

      const setOpen = (btn, open, { animate = false } = {}) => {
        btn.setAttribute('aria-expanded', String(open));
        const panel = document.getElementById(btn.getAttribute('aria-controls'));
        if (!panel) return;
        if (animate && !reduceMotion.matches && panel.animate) {
          animatePanel(panel, open);
        } else {
          panel.hidden = !open;
        }
      };

      // HTML では全部開いておき（JS が動かないときに読めるように）、1つ目以外を閉じる
      buttons.forEach((btn, i) => {
        setOpen(btn, i === 0);
        btn.addEventListener('click', () => {
          setOpen(btn, btn.getAttribute('aria-expanded') !== 'true', { animate: true });
        });
      });
    });
  };

  /* ---------- スライダー ---------- */
  const initSlider = (root) => {
    const viewport = root.querySelector('[data-slider-viewport]');
    const track = root.querySelector('[data-slider-track]');
    const prev = root.querySelector('[data-slider-prev]');
    const next = root.querySelector('[data-slider-next]');
    const dots = [...root.querySelectorAll('.slider__dot')];
    const status = root.querySelector('[data-slider-status]');
    const originals = [...track.children];
    const count = originals.length;
    if (!viewport || count < 2) return;

    // 見た目をループさせるため、両端に複製を2枚ずつ置く
    // 並び: [2' 3'] 1 2 3 [1' 2']
    const CLONES = 2;
    const makeClone = (slide) => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.inert = true;
      clone.dataset.clone = '';
      clone.querySelectorAll('img').forEach((img) => (img.alt = ''));
      return clone;
    };
    originals.slice(-CLONES).reverse().forEach((s) => track.prepend(makeClone(s)));
    originals.slice(0, CLONES).forEach((s) => track.append(makeClone(s)));

    const slides = [...track.children];
    // 複製も含めた位置 i が、何枚目（0 始まり）にあたるか
    const realIndexOf = (i) => (((i - CLONES) % count) + count) % count;

    let current = CLONES; // slides 上の位置
    let announced = -1;

    const leftFor = (i) => {
      const slide = slides[i];
      return slide.offsetLeft + slide.offsetWidth / 2 - viewport.clientWidth / 2;
    };

    const nearestIndex = () => {
      const center = viewport.scrollLeft + viewport.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      slides.forEach((slide, i) => {
        const d = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    };

    const render = () => {
      slides.forEach((slide, i) => slide.classList.toggle('is-current', i === current));
      const real = realIndexOf(current);
      dots.forEach((dot, i) => dot.classList.toggle('is-current', i === real));
    };

    const announce = () => {
      const real = realIndexOf(current);
      if (real === announced || !status) return;
      announced = real;
      const caption = originals[real].querySelector('.slider__caption')?.textContent ?? '';
      status.textContent = `${real + 1} / ${count}：${caption}`;
    };

    // 複製の上で止まったら、同じ見た目の本物の位置へ瞬時に移る
    const settle = () => {
      current = nearestIndex();
      const isClone = current < CLONES || current >= CLONES + count;
      if (isClone) {
        current = CLONES + realIndexOf(current);
        viewport.scrollTo({ left: leftFor(current), behavior: 'instant' });
      }
      render();
      announce();
    };

    const goTo = (i) => {
      viewport.scrollTo({ left: leftFor(i), behavior: scrollBehavior() });
    };

    // スクロール中は、中央に一番近い画面を大きく表示する
    let ticking = false;
    viewport.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          const nearest = nearestIndex();
          if (nearest !== current) {
            current = nearest;
            render();
          }
        });
      },
      { passive: true }
    );

    // スクロールが止まったら位置を確定する（scrollend 非対応のブラウザは待ち時間で代用）
    if ('onscrollend' in window) {
      viewport.addEventListener('scrollend', settle);
    } else {
      let timer;
      viewport.addEventListener(
        'scroll',
        () => {
          clearTimeout(timer);
          timer = setTimeout(settle, 150);
        },
        { passive: true }
      );
    }

    prev.addEventListener('click', () => goTo(current - 1));
    next.addEventListener('click', () => goTo(current + 1));

    // 画面幅が変わったら、今の画面を中央に置き直す
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        viewport.scrollTo({ left: leftFor(current), behavior: 'instant' });
      }, 100);
    });

    prev.hidden = false;
    next.hidden = false;
    root.setAttribute('data-ready', '');
    viewport.scrollTo({ left: leftFor(current), behavior: 'instant' });
    render();
  };

  const init = () => {
    initMenu();
    initReveal();
    initAccordion();
    document.querySelectorAll('[data-slider]').forEach(initSlider);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
