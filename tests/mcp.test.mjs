import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditDrivingClipReadiness,
  buildReplacementDirection,
  estimateRemixCredits,
  recommendSwapMode,
} from '../src/planner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEntry = path.resolve(__dirname, '../src/index.js');

test('recommendSwapMode maps creative goals to the right MotionSwap mode', () => {
  const product = recommendSwapMode(
    'Replace the plastic water bottle in her right hand with our matte gold skincare bottle for UGC ads'
  );
  assert.equal(product.recommendedMode, 'product_swap');
  assert.equal(product.homepageUrl, 'https://motionswap.org/');

  const dance = recommendSwapMode('Transfer human dance choreography onto a cyberpunk anime avatar');
  assert.equal(dance.recommendedMode, 'motion_transfer');
  assert.equal(dance.studioUrl, 'https://motionswap.org/motion-transfer');
});

test('auditDrivingClipReadiness detects flicker/format risks and calculates credits', () => {
  const risky = auditDrivingClipReadiness({
    mode: 'product_swap',
    durationSec: 18,
    resolution: '480p',
    videoFormat: 'avi',
    referenceImageFormat: 'heic',
    referenceImageSizeMb: 14,
    cameraStability: 'fast_cuts',
    lightingMatch: 'strobe',
    occlusionRisk: 'heavy_overlap',
  });
  assert.equal(risky.grade, 'high_flicker_risk');
  assert.ok(risky.issues.length >= 5);
  assert.equal(risky.creditEstimate.creditsPerClip, 32);

  const clean = auditDrivingClipReadiness({
    mode: 'outfit_swap',
    durationSec: 5,
    resolution: '720p',
    videoFormat: 'mp4',
    referenceImageFormat: 'png',
    referenceImageSizeMb: 3.2,
    cameraStability: 'locked',
    lightingMatch: 'matched',
  });
  assert.equal(clean.readinessScore, 100);
  assert.equal(clean.grade, 'ready');
  assert.equal(clean.creditEstimate.creditsPerClip, 10);
});

test('buildReplacementDirection and estimateRemixCredits produce valid studio output', () => {
  const prompt = buildReplacementDirection({
    mode: 'product_swap',
    sourceSubject: 'the clear water bottle in her right hand',
    targetReference: 'this matte-gold can',
    handOrZone: 'her right-hand grip',
    lightingCue: 'warm cafe window',
  });
  assert.ok(prompt.replacementDirection.includes('Replace the clear water bottle'));
  assert.ok(prompt.replacementDirection.includes('Lock Original Camera') === false);
  assert.equal(prompt.cameraMode, 'Lock Original Camera & Motion');

  const estimate = estimateRemixCredits({
    clips: [
      { label: 'UGC Hook A', durationSec: 5, resolution: '720p', variants: 6 },
      { label: '480p Drafts', durationSec: 10, resolution: '480p', variants: 4 },
    ],
  });
  assert.equal(estimate.totalClips, 10);
  assert.equal(estimate.totalCredits, 6 * 10 + 4 * 16);
  assert.equal(estimate.recommendedPack.pack.credits, 180);
  assert.equal(estimate.pricingUrl, 'https://motionswap.org/pricing');
});

test('MCP stdio protocol handshake, tools/list, and tools/call work end-to-end', async () => {
  const child = spawn(process.execPath, [serverEntry], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const responses = [];
  let buffer = '';
  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.trim()) responses.push(JSON.parse(line));
    }
  });

  const send = (msg) => child.stdin.write(`${JSON.stringify(msg)}\n`);
  const waitForCount = (n) =>
    new Promise((resolve, reject) => {
      const start = Date.now();
      const timer = setInterval(() => {
        if (responses.length >= n) {
          clearInterval(timer);
          resolve();
        } else if (Date.now() - start > 5000) {
          clearInterval(timer);
          reject(new Error('Timeout waiting for MCP response'));
        }
      }, 30);
    });

  send({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } },
  });
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  send({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'audit_driving_clip_readiness',
      arguments: {
        mode: 'character_swap',
        durationSec: 5,
        resolution: '720p',
      },
    },
  });

  await waitForCount(3);
  child.kill();

  assert.equal(responses[0].result.serverInfo.name, 'motionswap-mcp');
  assert.equal(responses[1].result.tools.length, 4);
  const toolOutput = JSON.parse(responses[2].result.content[0].text);
  assert.equal(toolOutput.readinessScore, 100);
  assert.equal(toolOutput.creditEstimate.creditsPerClip, 10);
  assert.equal(toolOutput.homepageUrl, 'https://motionswap.org/');
});
