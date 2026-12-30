// Appen har flyttat till ../tesladash/, så den här avregistrerar sig
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
