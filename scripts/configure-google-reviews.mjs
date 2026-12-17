import { writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { listings, matchesManagedProfile } from '../supabase/functions/_shared/review-flex.mjs';
import { clientFor, googleCall, jsonFile, login, managedLocations } from './google-review-google-access.mjs';
const ref = 'crhzxvbubvyachauomlx';
const endpoint = 'https://' + ref + '.supabase.co/functions/v1/google-review-events';
const pubsub = 'https://pubsub.googleapis.com/v1/';
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function edge(op, body = {}) {
  const secret = process.env.GBP_ADMIN_SECRET;
  if (!secret) throw Error('Load the private review admin env file');
  const response = await fetch(endpoint + '/' + op, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw Error('Webhook ' + op + ' returned ' + response.status);
  return response.json();
}
async function main() {
  const [command, arg] = process.argv.slice(2);
  if (command === 'sync-preview') {
    const identities = await edge('identity');
    await writeFile('.secrets/gbp-preview-identities.json', JSON.stringify(identities), { mode: 0o600 });
    return;
  }
  if (command === 'login') return login(arg);
  const installed = (await jsonFile('gbp-oauth-client.json')).installed;
  if (command === 'discover') {
    const locations = await managedLocations(await clientFor('owner'));
    // Print only candidates for the requested businesses. All other customers stay out of this report.
    console.log(locations.filter((l) => /royal phuket city|twist rooftop|yan\s*long/i.test(l.title)));
    return;
  }
  if (!['enable', 'configure', 'trace'].includes(command) || arg !== installed.project_id)
    throw Error('Supply the approved Google project ID');
  const cloud = await clientFor('cloud'),
    call = (url, method, body) => googleCall(cloud, url, method, body);
  const usage = 'https://serviceusage.googleapis.com/v1/';
  const service = await call(usage + 'projects/' + arg + '/services/pubsub.googleapis.com');
  const number = /^projects\/(\d+)\/services\/pubsub\.googleapis\.com$/.exec(service.name)?.[1];
  if (!number) throw Error('Could not verify the Cloud project number');
  const waitOp = async (url, op) => {
    for (let i = 0; i < 60 && !op.done; i++) {
      await sleep(1000);
      op = await call(url + op.name);
    }
    if (!op.done || op.error) throw Error('Cloud operation incomplete');
  };
  if (command === 'enable') {
    const op = await call(usage + 'projects/' + number + '/services:batchEnable', 'POST', {
      serviceIds: [
        'mybusiness.googleapis.com',
        'mybusinessnotifications.googleapis.com',
        'pubsub.googleapis.com',
        'mybusinessaccountmanagement.googleapis.com',
        'mybusinessbusinessinformation.googleapis.com',
        'iam.googleapis.com',
        'iamcredentials.googleapis.com',
      ],
    });
    await waitOp(usage, op);
    return;
  }
  const owner = await clientFor('owner');
  const locations = await managedLocations(owner);
  const selected = Object.keys(listings).map((brand) => {
    const matches = locations.filter((l) => matchesManagedProfile(brand, l));
    if (matches.length !== 1) throw Error('Unverified managed location for ' + brand);
    return { brand, ...matches[0] };
  });
  if (new Set(selected.map((l) => l.place_id)).size !== selected.length)
    throw Error('Duplicate selected place');
  const identities = await edge('identity');
  for (const row of selected) {
    const line = identities.find((i) => i.brand === row.brand);
    if (line?.bot_name !== 'DirectLine' || line.group_name !== 'RPC Notification')
      throw Error('Booking destination changed; verify before setup');
    await googleCall(
      owner,
      'https://mybusiness.googleapis.com/v4/' + row.account + '/' + row.location + '/reviews?pageSize=1',
    );
  }
  const accounts = [...new Set(selected.map((l) => l.account))],
    configs = [];
  const email = 'rpc-review-push@' + arg + '.iam.gserviceaccount.com';
  const iam = 'https://iam.googleapis.com/v1/projects/' + arg + '/serviceAccounts';
  const maybe = async (url) => {
    try {
      return await call(url);
    } catch (e) {
      if (e.message.endsWith(' 404')) return null;
      throw e;
    }
  };
  async function grant(url, role, member, isIam = false) {
    const policy = await call(url + ':getIamPolicy?options.requestedPolicyVersion=3', isIam ? 'POST' : 'GET');
    // Preserve conditional bindings, other members, version and etag.
    if (policy.bindings?.some((b) => b.role.includes('_withcond_')))
      throw Error('IAM policy needs version 3');
    policy.bindings ??= [];
    let binding = policy.bindings.find((b) => b.role === role && !b.condition);
    if (binding?.members.includes(member)) return;
    if (!binding) {
      binding = { role, members: [] };
      policy.bindings.push(binding);
    }
    binding.members.push(member);
    await call(url + ':setIamPolicy', 'POST', { policy });
  }
  if (command === 'configure') {
    if (!(await maybe(iam + '/' + email)))
      await call(iam, 'POST', {
        accountId: 'rpc-review-push',
        serviceAccount: { displayName: 'Royal Phuket City review push' },
      });
    const usageBeta = 'https://serviceusage.googleapis.com/v1beta1/';
    await waitOp(
      usageBeta,
      await call(
        usageBeta + 'projects/' + number + '/services/pubsub.googleapis.com:generateServiceIdentity',
        'POST',
        {},
      ),
    );
    await grant(
      iam + '/' + email,
      'roles/iam.serviceAccountTokenCreator',
      'serviceAccount:service-' + number + '@gcp-sa-pubsub.iam.gserviceaccount.com',
      true,
    );
  }
  for (const account of accounts) {
    const suffix = account.split('/')[1],
      url = 'https://mybusinessnotifications.googleapis.com/v1/' + account + '/notificationSetting';
    const before = await googleCall(owner, url);
    if (before.name !== account + '/notificationSetting')
      throw Error('Unexpected Google notification setting');
    const topic = before.pubsubTopic || 'projects/' + arg + '/topics/rpc-google-reviews-' + suffix;
    const subscription = 'projects/' + arg + '/subscriptions/rpc-google-reviews-' + suffix;
    if (command === 'configure') {
      if (!(await maybe(pubsub + topic))) {
        if (before.pubsubTopic) throw Error('Existing topic inaccessible; resolve owner access');
        await call(pubsub + topic, 'PUT', {});
      }
      await grant(
        pubsub + topic,
        'roles/pubsub.publisher',
        'serviceAccount:mybusiness-api-pubsub@system.gserviceaccount.com',
      );
      if (!(await maybe(pubsub + subscription)))
        await call(pubsub + subscription, 'PUT', {
          topic,
          ackDeadlineSeconds: 90,
          pushConfig: {
            pushEndpoint: endpoint + '/push',
            oidcToken: { serviceAccountEmail: email, audience: endpoint + '/push' },
          },
        });
    }
    const sub = await call(pubsub + subscription);
    if (
      sub.topic !== topic ||
      sub.pushConfig?.pushEndpoint !== endpoint + '/push' ||
      sub.pushConfig?.oidcToken?.serviceAccountEmail !== email ||
      sub.pushConfig?.oidcToken?.audience !== endpoint + '/push' ||
      sub.pushConfig?.noWrapper != null ||
      sub.filter
    )
      throw Error('Subscription mismatch');
    const types = [...new Set([...(before.notificationTypes || []), 'NEW_REVIEW'])];
    if (
      command === 'configure' &&
      (before.pubsubTopic !== topic || !before.notificationTypes?.includes('NEW_REVIEW'))
    ) {
      const current = await googleCall(owner, url);
      if (
        current.pubsubTopic !== before.pubsubTopic ||
        JSON.stringify(current.notificationTypes) !== JSON.stringify(before.notificationTypes)
      )
        throw Error('Notification setting changed during setup');
      await googleCall(owner, url + '?updateMask=pubsubTopic,notificationTypes', 'PATCH', {
        name: before.name,
        pubsubTopic: topic,
        notificationTypes: types,
      });
    }
    const readback = await googleCall(owner, url);
    if (readback.pubsubTopic !== topic || types.some((type) => !readback.notificationTypes?.includes(type)))
      throw Error('Google registration readback failed');
    if (command === 'trace') {
      if ((await edge('health')).active !== 0) throw Error('Transport test requires sends disabled');
      const nonce = randomUUID(),
        data = Buffer.from(JSON.stringify({ type: 'RPC_REVIEW_CONNECTION_TEST', nonce })).toString('base64');
      const published = await call(pubsub + topic + ':publish', 'POST', { messages: [{ data }] });
      let received;
      for (let i = 0; i < 40 && !received; i++) {
        await sleep(1000);
        received = await edge('probe', { nonce });
      }
      if (
        !received ||
        received.subscription !== subscription ||
        received.message_id !== published.messageIds?.[0]
      )
        throw Error('Transport trace incomplete');
      console.log({ account, topic, subscription, transportTest: received });
      continue;
    }
    for (const row of selected.filter((l) => l.account === account)) {
      const { brand, location, place_id } = row;
      configs.push({ brand, account, location, place_id, subscription, topic, email });
    }
  }
  if (command === 'configure') {
    const grant = await jsonFile('gbp-owner-grant.json');
    const secrets = {
      GBP_CLIENT_ID: installed.client_id,
      GBP_CLIENT_SECRET: installed.client_secret,
      GBP_REFRESH_TOKEN: grant.refresh_token,
      GBP_ROUTES_JSON: JSON.stringify(configs),
    };
    const file = '.secrets/gbp-worker.env';
    await writeFile(
      file,
      Object.entries(secrets)
        .map(([k, v]) => k + "='" + v.replaceAll("'", "\\'") + "'")
        .join('\n') + '\n',
      { mode: 0o600 },
    );
    execFileSync('supabase', ['secrets', 'set', '--env-file', file, '--project-ref', ref], {
      stdio: 'ignore',
    });
    console.log(
      'Google settings and subscriptions verified. Production delivery still requires explicit activation.',
    );
  }
}
main().catch((e) => {
  console.error(e.code === 'ENOENT' ? 'Missing private Google configuration file' : e.message);
  process.exitCode = 1;
});
