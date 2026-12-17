import { renderMarkup } from './services/render.js';
// ================================================
// Utility Functions - Physics LMS
// ================================================

// Toast notifications
let toastContainer = null;

export function showToast(message, type = 'info', duration = 4000) {
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
    }
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    renderMarkup(toast, `
    <span class="toast-icon">${icons[type] || 'ℹ'}</span>
    <span class="toast-message"></span>
    <button class="toast-close">✕</button>
  `);
    toast.querySelector('.toast-message').textContent = String(message);
    toast.querySelector('.toast-close').onclick = () => toast.remove();
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

export function bindPasswordVisibility(container) {
    container.querySelectorAll('.password-toggle').forEach((button) => {
        const input = button.closest('.password-field').querySelector('input');
        button.addEventListener('click', () => {
            const showPassword = input.type === 'password';
            input.type = showPassword ? 'text' : 'password';
            button.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
            button.setAttribute('aria-pressed', String(showPassword));
        });
    });
}

// Format date
export function formatDate(timestamp) {
    if (!timestamp) return '—';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(timestamp) {
    if (!timestamp) return '—';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const seconds = Math.floor((new Date() - date) / 1000);
    const intervals = [
        { label: 'year', seconds: 31536000 },
        { label: 'month', seconds: 2592000 },
        { label: 'week', seconds: 604800 },
        { label: 'day', seconds: 86400 },
        { label: 'hour', seconds: 3600 },
        { label: 'minute', seconds: 60 },
    ];
    for (const i of intervals) {
        const count = Math.floor(seconds / i.seconds);
        if (count >= 1) return `${count} ${i.label}${count > 1 ? 's' : ''} ago`;
    }
    return 'just now';
}

// Truncate text
export function truncate(str, len = 100) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
}

// Debounce
export function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

// Generate initials
export function getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

// Create element helper
export function el(tag, attrs = {}, children = []) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'className') element.className = value;
        else if (key === 'innerHTML') renderMarkup(element, value);
        else if (key === 'textContent') element.textContent = value;
        else if (key.startsWith('on')) element.addEventListener(key.slice(2).toLowerCase(), value);
        else if (key === 'style' && typeof value === 'object') Object.assign(element.style, value);
        else element.setAttribute(key, value);
    }
    children.forEach(child => {
        if (typeof child === 'string') element.appendChild(document.createTextNode(child));
        else if (child) element.appendChild(child);
    });
    return element;
}

// Render into container
export function render(container, html) {
    if (typeof container === 'string') container = document.querySelector(container);
    if (container) renderMarkup(container, html);
    return container;
}

// Confirm dialog
export function confirmDialog(message) {
    return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        renderMarkup(overlay, `
      <div class="modal" style="max-width: 400px;">
        <div class="modal-body" style="text-align: center; padding: 2rem;">
          <div style="font-size: 3rem; margin-bottom: 1rem;">⚠️</div>
          <h3 style="margin-bottom: 0.5rem;">Are you sure?</h3>
          <p style="color: var(--neutral-400); font-size: var(--fs-sm); margin-bottom: 1.5rem;">${message}</p>
          <div style="display: flex; gap: 0.75rem; justify-content: center;">
            <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
            <button class="btn btn-danger" id="confirm-yes">Yes, Continue</button>
          </div>
        </div>
      </div>
    `);
        document.body.appendChild(overlay);
        overlay.querySelector('#confirm-cancel').onclick = () => { overlay.remove(); resolve(false); };
        overlay.querySelector('#confirm-yes').onclick = () => { overlay.remove(); resolve(true); };
    });
}

// Password confirm dialog
export function passwordConfirmDialog(message) {
    return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        renderMarkup(overlay, `
      <div class="modal" style="max-width: 400px;">
        <div class="modal-body" style="text-align: center; padding: 2rem;">
          <div style="font-size: 3rem; margin-bottom: 1rem;">🔒</div>
          <h3 style="margin-bottom: 0.5rem;">Admin Verification</h3>
          <p style="color: var(--neutral-400); font-size: var(--fs-sm); margin-bottom: 1.5rem;">${message}</p>
          <input type="password" id="confirm-password-input" class="form-input" style="margin-bottom: 1.5rem;" placeholder="Enter your password" autofocus />
          <div style="display: flex; gap: 0.75rem; justify-content: center;">
            <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
            <button class="btn btn-danger" id="confirm-yes">Confirm</button>
          </div>
        </div>
      </div>
    `);
        document.body.appendChild(overlay);
        const input = overlay.querySelector('#confirm-password-input');
        
        // Focus the input slightly after render
        setTimeout(() => input.focus(), 50);

        overlay.querySelector('#confirm-cancel').onclick = () => { overlay.remove(); resolve(null); };
        overlay.querySelector('#confirm-yes').onclick = () => { overlay.remove(); resolve(input.value); };
        
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                overlay.remove(); resolve(input.value);
            }
        });
    });
}

// File size formatter
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Star rating HTML
export function starRatingHTML(rating = 0, readonly = true, id = '') {
    const stars = [1, 2, 3, 4, 5].map(i =>
        `<span class="star ${i <= rating ? 'filled' : ''}" data-value="${i}">★</span>`
    ).join('');
    return `<div class="star-rating ${readonly ? 'readonly' : ''}" ${id ? `data-id="${id}"` : ''}>${stars}</div>`;
}

// Skeleton loading
export function skeletonCards(count = 4) {
    return Array(count).fill('').map(() =>
        `<div class="card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text" style="width:70%"></div></div>`
    ).join('');
}

// Firestore error HTML (for permission-denied)
export function firestoreErrorHTML(error) {
    const isPermission = error?.message?.includes('permission') || error?.code === 'permission-denied';
    if (isPermission) {
        return `<div style="padding:2rem;text-align:center;">
          <div style="font-size:2.5rem;margin-bottom:0.5rem;">🔒</div>
          <div style="font-size:var(--fs-base);color:var(--error-400);font-weight:600;margin-bottom:0.5rem;">Firestore Permission Denied</div>
          <p>Check the signed-in account and ask your administrator to verify permissions.</p>
        </div>`;
    }
    return `<div style="padding:2rem;text-align:center;">
      <div style="font-size:2.5rem;margin-bottom:0.5rem;">❌</div>
      <div style="font-size:var(--fs-sm);color:var(--error-400);">Failed to load data: ${error?.message || 'Unknown error'}</div>
    </div>`;
}
