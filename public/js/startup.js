function startupError(message) {
  const loader = document.getElementById('loading-screen');
  if (!loader || loader.classList.contains('hidden')) return;
  const detail = document.createElement('p');
  detail.textContent = message || 'Startup failed. Check your connection.';
  const button = document.createElement('button');
  button.textContent = 'Reload';
  button.onclick = () => location.reload();
  loader.replaceChildren(detail, button);
}
window.addEventListener('error', event => startupError(event.message));
window.addEventListener('unhandledrejection', event => startupError(event.reason?.message));
