import { test, expect } from '@playwright/test';
import * as tls from 'node:tls';
import { BASE_URL } from '../utils/env';

function certificateDaysLeft(host: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port: 443, servername: host, timeout: 15_000 }, () => {
      const cert = socket.getPeerCertificate();
      socket.end();
      resolve((new Date(cert.valid_to).getTime() - Date.now()) / 86_400_000);
    });
    socket.on('error', reject);
    socket.on('timeout', () => reject(new Error('TLS timeout')));
  });
}

test('SSL certificate is valid for at least 14 more days', async () => {
  const host = new URL(BASE_URL).hostname;
  const days = await certificateDaysLeft(host);
  test.info().annotations.push({ type: 'certificate days left', description: days.toFixed(0) });
  expect(days).toBeGreaterThan(14);
});
