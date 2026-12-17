// ================================================
// SPA Router - Physics LMS
// ================================================

class Router {
    constructor() {
        this.routes = {};
        this.currentRoute = null;
        this.beforeEach = null;
        window.addEventListener('hashchange', () => this.resolve());
    }

    addRoute(path, handler) {
        this.routes[path] = handler;
    }

    navigate(path) {
        if (window.location.hash === '#' + path) {
            if (Object.hasOwn(this.routes, path.split('?')[0])) this.resolve();
            return;
        }
        window.location.hash = '#' + path;
    }

    resolve() {
        const hash = window.location.hash.slice(1) || '/login';
        const [path, queryString] = hash.split('?');
        const params = {};
        if (queryString) {
            queryString.split('&').forEach(p => {
                const [k, v] = p.split('=');
                params[decodeURIComponent(k)] = decodeURIComponent(v || '');
            });
        }

        if (this.beforeEach) {
            const allowed = this.beforeEach(path, this.currentRoute);
            if (!allowed) return;
        }

        const handler = this.routes[path];
        if (handler) {
            this.currentRoute = path;
            handler(params);
        } else {
            // Try to find a matching pattern
            for (const route in this.routes) {
                if (route.includes(':')) {
                    const routeParts = route.split('/');
                    const pathParts = path.split('/');
                    if (routeParts.length === pathParts.length) {
                        const match = routeParts.every((part, i) => part.startsWith(':') || part === pathParts[i]);
                        if (match) {
                            const routeParams = {};
                            routeParts.forEach((part, i) => {
                                if (part.startsWith(':')) routeParams[part.slice(1)] = pathParts[i];
                            });
                            this.currentRoute = path;
                            this.routes[route]({ ...params, ...routeParams });
                            return;
                        }
                    }
                }
            }
            // 404 fallback
            this.navigate('/login');
        }
    }

    getCurrentPath() {
        return (window.location.hash.slice(1) || '/login').split('?')[0];
    }
}

export const router = new Router();
