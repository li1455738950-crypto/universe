// Loading screen only
(function() {
  var loading = document.getElementById('loading');
  window.addEventListener('load', function() { setTimeout(function() { if (loading) loading.classList.add('hidden'); }, 600); });
  setTimeout(function() { if (loading) loading.classList.add('hidden'); }, 4000);
})();
