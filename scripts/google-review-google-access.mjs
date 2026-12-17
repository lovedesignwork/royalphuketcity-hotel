// Owner and cloud administration grants are separate. Only the owner grant goes to the worker.
import { google } from 'googleapis';
import { readFile, writeFile, access } from 'node:fs/promises';
import { randomBytes, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join } from 'node:path';
const folder = '.secrets/';
export const jsonFile = async (name) => JSON.parse(await readFile(folder + name, 'utf8'));
const scopes = {
  owner: 'https://www.googleapis.com/auth/business.manage',
  cloud: 'https://www.googleapis.com/auth/cloud-platform',
};
export async function clientFor(kind) {
  const { installed } = await jsonFile('gbp-oauth-client.json');
  if (!installed?.project_id || !installed.client_id || !installed.client_secret)
    throw Error('Expected a Desktop OAuth client from the approved project');
  const auth = new google.auth.OAuth2(installed.client_id, installed.client_secret);
  const grant = await jsonFile('gbp-' + kind + '-grant.json');
  if (grant.project !== installed.project_id || grant.scope !== scopes[kind])
    throw Error('OAuth project or scope mismatch');
  auth.setCredentials({ refresh_token: grant.refresh_token });
  return auth;
}
export async function login(kind) {
  if (!Object.hasOwn(scopes, kind)) throw Error('Expected owner or cloud');
  const { installed } = await jsonFile('gbp-oauth-client.json');
  if (!installed?.project_id) throw Error('Expected a Desktop OAuth client');
  const chromePaths = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map((p) => join(p, 'Google/Chrome/Application/chrome.exe'));
  let chrome;
  for (const p of chromePaths) {
    try {
      await access(p);
      chrome = p;
      break;
    } catch {}
  }
  if (!chrome) throw Error('Connect your existing Google Chrome profile');
  const state = randomBytes(32).toString('hex'),
    verifier = randomBytes(48).toString('base64url');
  const server = createServer();
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ok);
  });
  const redirect = 'http://127.0.0.1:' + server.address().port + '/callback';
  const auth = new google.auth.OAuth2(installed.client_id, installed.client_secret, redirect);
  const url = auth.generateAuthUrl({
    state,
    scope: scopes[kind],
    access_type: 'offline',
    prompt: 'consent',
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  });
  try {
    const code = await new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(Error('Chrome consent timed out')), 600000);
      timer.unref();
      server.on('request', (req, res) => {
        const u = new URL(req.url, redirect);
        if (u.pathname !== '/callback' || u.searchParams.get('state') !== state) {
          res.writeHead(400);
          return res.end();
        }
        res.setHeader('Cache-Control', 'no-store');
        res.end('Return to Codex to continue.');
        clearTimeout(timer);
        if (!u.searchParams.get('code')) fail(Error('Google consent was declined'));
        else ok(u.searchParams.get('code'));
      });
      spawn(chrome, [url], { detached: true, stdio: 'ignore' }).unref();
    });
    const { tokens } = await auth.getToken({ code, codeVerifier: verifier, redirect_uri: redirect });
    if (!tokens.refresh_token || !tokens.scope?.split(' ').includes(scopes[kind]))
      throw Error('Offline authorization missing');
    await writeFile(
      folder + 'gbp-' + kind + '-grant.json',
      JSON.stringify({
        project: installed.project_id,
        scope: scopes[kind],
        refresh_token: tokens.refresh_token,
      }),
      { mode: 0o600 },
    );
  } finally {
    server.close();
  }
}
export async function googleCall(client, url, method = 'GET', body) {
  try {
    return (await client.request({ url, method, data: body, timeout: 20000 })).data;
  } catch (e) {
    throw Error(
      'Google ' +
        method +
        ' ' +
        new URL(url).hostname +
        ' returned ' +
        (e.response?.status || 'network failure'),
    );
  }
}
export async function managedLocations(client) {
  const results = [];
  async function pages(url, key, fn) {
    const u = new URL(url),
      seen = new Set();
    do {
      const response = await googleCall(client, u.href);
      for (const item of response[key] || []) await fn(item);
      if (!response.nextPageToken) return;
      if (seen.has(response.nextPageToken)) throw Error('Repeated Google page');
      seen.add(response.nextPageToken);
      u.searchParams.set('pageToken', response.nextPageToken);
    } while (true);
  }
  await pages(
    'https://mybusinessaccountmanagement.googleapis.com/v1/accounts',
    'accounts',
    async (account) => {
      await pages(
        'https://mybusinessbusinessinformation.googleapis.com/v1/' +
          account.name +
          '/locations?readMask=name,title,metadata,storefrontAddress&pageSize=100',
        'locations',
        (l) =>
          results.push({
            account: account.name,
            location: l.name,
            title: l.title,
            place_id: l.metadata?.placeId,
            maps: l.metadata?.mapsUri,
            address: l.storefrontAddress,
          }),
      );
    },
  );
  return results;
}
