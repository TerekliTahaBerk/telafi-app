// Telafi'nin imza sertifikasını ve App Store profilini hazırlar, ilk çalışmada oluşturur.
// Sertifika kendi anahtarlığında durur (~/.config/telafi). Öteki projelerin sertifika ve anahtarlıklarına dokunmaz.
// Çıktı: sertifika özeti, sekme, profil adı.
import { createHash, randomBytes, sign } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const { ASC_KEY_ID: kid, ASC_ISSUER_ID: iss, ASC_KEY_PATH: keyPath } = process.env;
const BUNDLE = 'com.digiones.telafi';
const NAME = 'Telafi App Store';
const HOME = join(homedir(), '.config/telafi');
const KEYCHAIN = join(HOME, 'telafi-build.keychain-db');
const PASS_FILE = join(HOME, 'keychain-password');

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const head = `${b64({ alg: 'ES256', kid, typ: 'JWT' })}.${b64({ iss, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
const token = `${head}.${sign('sha256', Buffer.from(head), { key: readFileSync(keyPath), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;

async function api(path, body) {
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path.split('?')[0]}: ${res.status} ${json.errors?.map((e) => e.detail).join('; ')}`);
  return json;
}

const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const sha1 = (der) => createHash('sha1').update(der).digest('hex').toUpperCase();
const der = (cert) => Buffer.from(cert.attributes.certificateContent, 'base64');

mkdirSync(HOME, { recursive: true, mode: 0o700 });
if (!existsSync(PASS_FILE)) writeFileSync(PASS_FILE, randomBytes(24).toString('hex'), { mode: 0o600 });
const pass = readFileSync(PASS_FILE, 'utf8').trim();
if (!existsSync(KEYCHAIN)) {
  run('security', ['create-keychain', '-p', pass, KEYCHAIN]);
  run('security', ['set-keychain-settings', '-lut', '3600', KEYCHAIN]);
}
run('security', ['unlock-keychain', '-p', pass, KEYCHAIN]);
const identities = () => [...run('security', ['find-identity', '-p', 'codesigning', KEYCHAIN]).matchAll(/ ([0-9A-F]{40}) "/g)].map((m) => m[1]);

async function createCertificate() {
  const dir = mkdtempSync(join(tmpdir(), 'telafi-imza-'));
  try {
    const f = (n) => join(dir, n);
    run('/usr/bin/openssl', ['req', '-new', '-newkey', 'rsa:2048', '-nodes', '-keyout', f('key.pem'), '-out', f('csr.pem'), '-subj', '/CN=Telafi Build/C=TR']);
    const { data } = await api('certificates', {
      data: { type: 'certificates', attributes: { certificateType: 'DISTRIBUTION', csrContent: readFileSync(f('csr.pem'), 'utf8') } },
    });
    writeFileSync(f('cert.der'), der(data));
    run('security', ['import', f('key.pem'), '-k', KEYCHAIN, '-T', '/usr/bin/codesign', '-T', '/usr/bin/security']);
    run('security', ['import', f('cert.der'), '-k', KEYCHAIN]);
    // Bu satır olmazsa macOS her imzada şifre penceresi açar.
    run('security', ['set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:', '-s', '-k', pass, KEYCHAIN]);
    console.error('Telafi için dağıtım sertifikası oluşturuldu.');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (!identities().length) await createCertificate();

const mine = new Set(identities());
const isMine = (c) => mine.has(sha1(der(c))) && new Date(c.attributes.expirationDate) > new Date();
const cert = (await api('certificates?limit=200')).data.find(isMine);
if (!cert) throw new Error('Telafi anahtarlığındaki sertifika Apple hesabında bulunamadı ya da süresi doldu.');

const bundle = (await api(`bundleIds?filter[identifier]=${BUNDLE}&limit=200`)).data.find((b) => b.attributes.identifier === BUNDLE);
if (!bundle) throw new Error(`${BUNDLE} bulunamadı.`);

let profile;
for (const p of (await api(`bundleIds/${bundle.id}/profiles?limit=200`)).data) {
  if (p.attributes.name !== NAME || p.attributes.profileState !== 'ACTIVE' || new Date(p.attributes.expirationDate) < new Date()) continue;
  if ((await api(`profiles/${p.id}/certificates`)).data.some(isMine)) profile = p;
}
if (!profile) {
  profile = (
    await api('profiles', {
      data: {
        type: 'profiles',
        attributes: { name: NAME, profileType: 'IOS_APP_STORE' },
        relationships: {
          bundleId: { data: { type: 'bundleIds', id: bundle.id } },
          certificates: { data: [{ type: 'certificates', id: cert.id }] },
        },
      },
    })
  ).data;
  console.error('App Store profili oluşturuldu.');
}

const dir = join(homedir(), 'Library/Developer/Xcode/UserData/Provisioning Profiles');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${profile.attributes.uuid}.mobileprovision`), Buffer.from(profile.attributes.profileContent, 'base64'));
console.log(`${sha1(der(cert))}\t${profile.attributes.name}`);
