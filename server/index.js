#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { createServer } = require('./app');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';
const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const publicDir = path.join(__dirname, '..', 'public');
const basicAuth = process.env.BASIC_AUTH || null;
const exposed = host !== '127.0.0.1' && host !== 'localhost';

if (basicAuth && !basicAuth.includes(':')) {
  console.error('BASIC_AUTH must look like "user:password".');
  process.exit(1);
}

const server = createServer({ dataDir, publicDir, basicAuth });

server.listen(port, host, () => {
  console.log(`Five apps are running at http://${host}:${port}/`);
  console.log(`Data is stored in ${path.resolve(dataDir)}`);
  if (basicAuth) console.log('Access is protected with BASIC_AUTH.');
  if (exposed && !basicAuth) {
    console.warn('Warning: the server is reachable from the network without BASIC_AUTH. Set BASIC_AUTH before exposing it.');
  }
  console.log('Press Ctrl+C to stop.');
});

function shutdown(signal) {
  console.log(`\n${signal} received, shutting down…`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
