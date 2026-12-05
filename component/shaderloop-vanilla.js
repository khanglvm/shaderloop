/*! shaderloop-vanilla.js · ShaderLoop Pro · MIT
 *
 * Drop-in loop background for plain HTML, Webflow and Framer embeds.
 *
 *   <div data-shaderloop
 *        data-webm="/loops/04-obsidian-prism-1080p.webm"
 *        data-mp4="/loops/04-obsidian-prism-1080p.mp4"
 *        data-poster="/loops/04-obsidian-prism.webp"
 *        data-scrim="dark"
 *        style="min-height: 80vh">
 *     <h1>Your headline</h1>
 *   </div>
 *   <script src="shaderloop-vanilla.js" defer></script>
 *
 * Elements are set up on DOMContentLoaded. For markup added later, call
 * ShaderLoop.mount(element) yourself; it returns a function that tears it down.
 */
(function (global) {
  'use strict';

  var SCRIMS = {
    light: 'linear-gradient(180deg, rgba(245,243,238,0.78) 0%, rgba(245,243,238,0.42) 55%, rgba(245,243,238,0.12) 100%)',
    dark: 'linear-gradient(180deg, rgba(12,13,15,0.66) 0%, rgba(12,13,15,0.34) 55%, rgba(12,13,15,0.10) 100%)'
  };
  var FILL = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;';
  var reducedQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function layer(tag, css) {
    var node = document.createElement(tag);
    node.style.cssText = FILL + (css || '');
    node.setAttribute('aria-hidden', 'true');
    node.setAttribute('data-shaderloop-layer', '');
    return node;
  }

  function mount(root, options) {
    if (!root || root.__shaderloop) return root && root.__shaderloop;
    var o = options || {};
    var webm = o.webm || root.getAttribute('data-webm');
    var mp4 = o.mp4 || root.getAttribute('data-mp4');
    var poster = o.poster || root.getAttribute('data-poster');
    var scrim = o.scrim || root.getAttribute('data-scrim') || 'none';
    var priority = o.priority != null ? o.priority : root.hasAttribute('data-priority');

    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    root.style.overflow = 'hidden';
    root.style.isolation = 'isolate';

    // Keep author content above the media layers.
    Array.prototype.forEach.call(root.children, function (child) {
      if (getComputedStyle(child).position === 'static') child.style.position = 'relative';
      if (!child.style.zIndex) child.style.zIndex = '1';
    });

    var layers = [];
    var img = layer('img');
    img.alt = '';
    img.decoding = 'async';
    img.loading = priority ? 'eager' : 'lazy';
    if (priority) img.setAttribute('fetchpriority', 'high');
    if (poster) img.src = poster;
    layers.push(img);

    var video = null;
    var observer = null;
    var visible = false;

    function sync() {
      if (!video) return;
      if (visible && document.visibilityState === 'visible') {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.pause();
      }
    }

    function startVideo() {
      if (video || !(webm || mp4)) return;
      video = layer('video', 'opacity:0;transition:opacity 400ms ease;');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.disablePictureInPicture = true;
      video.tabIndex = -1;
      video.preload = priority ? 'auto' : 'metadata';
      if (poster) video.poster = poster;
      [[webm, 'video/webm'], [mp4, 'video/mp4']].forEach(function (pair) {
        if (!pair[0]) return;
        var source = document.createElement('source');
        source.src = pair[0];
        source.type = pair[1];
        video.appendChild(source);
      });
      video.addEventListener('playing', function () { video.style.opacity = '1'; });
      img.after(video);
      layers.push(video);
      observer = new IntersectionObserver(function (entries) {
        visible = entries.some(function (e) { return e.isIntersecting; });
        sync();
      }, { threshold: 0.1 });
      observer.observe(root);
      document.addEventListener('visibilitychange', sync);
    }

    function stopVideo() {
      if (!video) return;
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.pause();
      video.remove();
      layers.splice(layers.indexOf(video), 1);
      video = null;
    }

    function onMotionChange() {
      if (reducedQuery && reducedQuery.matches) stopVideo(); else startVideo();
    }

    root.prepend(img);
    if (SCRIMS[scrim]) {
      var veil = layer('div', 'background:' + SCRIMS[scrim] + ';');
      img.after(veil);
      layers.push(veil);
    }
    onMotionChange();
    if (reducedQuery) reducedQuery.addEventListener('change', onMotionChange);

    var destroy = function () {
      stopVideo();
      if (reducedQuery) reducedQuery.removeEventListener('change', onMotionChange);
      layers.forEach(function (node) { node.remove(); });
      delete root.__shaderloop;
    };
    root.__shaderloop = destroy;
    return destroy;
  }

  function mountAll(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('[data-shaderloop]'), function (el) {
      mount(el);
    });
  }

  global.ShaderLoop = { mount: mount, mountAll: mountAll };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mountAll(); });
  } else {
    mountAll();
  }
})(window);
