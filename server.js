const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};

const server = http.createServer((request, response) => {
  const entry = files[new URL(request.url, 'http://localhost').pathname];
  if (request.method !== 'GET' || !entry) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }
  fs.readFile(path.join(root, entry[0]), (error, contents) => {
    if (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Unable to read the page.');
      return;
    }
    response.writeHead(200, {
      'Content-Type': entry[1],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(contents);
  });
});

server.on('error', (error) => {
  console.error(`Server failed to bind: ${error.code} ${error.message}`);
  process.exitCode = 1;
});

server.listen(4173, '127.0.0.1', () => {
  console.log('Moon Phase workbench listening at http://127.0.0.1:4173');
});
