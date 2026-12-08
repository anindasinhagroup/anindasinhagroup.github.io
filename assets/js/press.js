// Click-to-play: YouTube is only contacted after the visitor asks for the video.
(function () {
  'use strict';
  document.querySelectorAll('a[data-youtube]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(a.dataset.youtube) + '?autoplay=1&rel=0';
      f.title = a.dataset.title || 'YouTube video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.className = 'video-frame';
      var fig = a.closest('figure');
      if (fig) fig.classList.add('playing');
      a.replaceWith(f);
      f.focus();
    });
  });
})();
