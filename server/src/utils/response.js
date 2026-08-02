function sendJSON(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function ok(res, data) {
  sendJSON(res, 200, { success: true, data });
}

function created(res, data) {
  sendJSON(res, 201, { success: true, data });
}

function fail(res, statusCode, message) {
  sendJSON(res, statusCode, { success: false, message });
}

module.exports = { sendJSON, ok, created, fail };
