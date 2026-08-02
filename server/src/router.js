const { fail } = require('./utils/response');

function pathToRegex(routePath) {
  const keys = [];
  const pattern = routePath
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${pattern}$`), keys };
}

class Router {
  constructor() {
    this.routes = [];
  }

  _add(method, routePath, handlers) {
    const { regex, keys } = pathToRegex(routePath);
    this.routes.push({ method, regex, keys, handlers });
  }

  get(p, ...h) { this._add('GET', p, h); }
  post(p, ...h) { this._add('POST', p, h); }
  put(p, ...h) { this._add('PUT', p, h); }
  delete(p, ...h) { this._add('DELETE', p, h); }

  async handle(req, res, pathname) {
    const matches = this.routes.filter((r) => r.method === req.method && r.regex.test(pathname));
    if (matches.length === 0) {
      // check if path matches another method -> 405, else 404
      const sameSpath = this.routes.some((r) => r.regex.test(pathname));
      return fail(res, sameSpath ? 405 : 404, sameSpath ? 'Method not allowed' : 'Not found');
    }
    const route = matches[0];
    const values = route.regex.exec(pathname).slice(1);
    req.params = {};
    route.keys.forEach((key, i) => { req.params[key] = decodeURIComponent(values[i]); });

    let idx = 0;
    const next = async (err) => {
      if (err) {
        console.error(err);
        return fail(res, err.statusCode || 500, err.message || 'Internal server error');
      }
      const handler = route.handlers[idx++];
      if (!handler) return;
      try {
        await handler(req, res, next);
      } catch (e) {
        console.error(e);
        fail(res, e.statusCode || 500, e.message || 'Internal server error');
      }
    };
    await next();
  }
}

module.exports = { Router };
