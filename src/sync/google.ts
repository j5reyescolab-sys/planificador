import { exportBackup, importBackup } from '../data/backup';

/** Copia en tu cuenta de Google (Drive, carpeta oculta de la app). No lee correo ni otros archivos. */
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE = 'planificador-backup.json';
const KEY = 'planificador.google.clientId';

interface TokenClient { requestAccessToken: (o?: { prompt?: string }) => void }
interface Gis { accounts: { oauth2: { initTokenClient: (c: {
  client_id: string; scope: string; callback: (r: { access_token?: string; error?: string }) => void;
  error_callback?: (e: { type: string }) => void;
}) => TokenClient } } }

export const getClientId = () => localStorage.getItem(KEY)
  || (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';
export const setClientId = (id: string) => localStorage.setItem(KEY, id.trim());
export const markBackup = () => localStorage.setItem('planificador.lastBackup', String(Date.now()));
export const daysSinceBackup = (): number | null => {
  const t = Number(localStorage.getItem('planificador.lastBackup'));
  return t ? Math.floor((Date.now() - t) / 86_400_000) : null;
};

let loading: Promise<Gis> | null = null;
function loadGis(): Promise<Gis> {
  const w = window as unknown as { google?: Gis };
  if (w.google?.accounts) return Promise.resolve(w.google);
  loading ??= new Promise((ok, fail) => {
    const s = Object.assign(document.createElement('script'),
      { src: 'https://accounts.google.com/gsi/client', async: true });
    s.onload = () => ok((window as unknown as { google: Gis }).google);
    s.onerror = () => fail(new Error('No he podido conectar con Google. ¿Tienes internet?'));
    document.head.appendChild(s);
  });
  return loading;
}

async function token(): Promise<string> {
  const id = getClientId();
  if (!id) throw new Error('Falta el ID de cliente de Google (ver Perfil).');
  const g = await loadGis();
  return new Promise((ok, fail) => g.accounts.oauth2.initTokenClient({
    client_id: id, scope: SCOPE,
    callback: (r) => (r.access_token ? ok(r.access_token)
      : fail(new Error('Google no ha dado permiso.'))),
    error_callback: () => fail(new Error('Se ha cerrado la ventana de Google.')),
  }).requestAccessToken());
}

const api = async (url: string, t: string, init: RequestInit = {}) => {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${t}`,
    ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`Google respondió ${r.status}. Revisa la configuración.`);
  return r;
};

async function findId(t: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${FILE}'`);
  const r = await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}`
    + '&fields=files(id)', t);
  return ((await r.json()) as { files: Array<{ id: string }> }).files[0]?.id ?? null;
}

export async function googleSave(): Promise<void> {
  const t = await token();
  const id = await findId(t);
  const meta = id ? { name: FILE } : { name: FILE, parents: ['appDataFolder'] };
  const b = 'planificador-boundary';
  const body = `--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(meta)}\r\n`
    + `--${b}\r\nContent-Type: application/json\r\n\r\n${await exportBackup()}\r\n--${b}--`;
  await api(`https://www.googleapis.com/upload/drive/v3/files${id ? `/${id}` : ''}`
    + '?uploadType=multipart', t, { method: id ? 'PATCH' : 'POST', body,
    headers: { 'Content-Type': `multipart/related; boundary=${b}` } });
  markBackup();
}

/** Devuelve false si todavía no hay copia en tu cuenta. */
export async function googleRestore(): Promise<boolean> {
  const t = await token();
  const id = await findId(t);
  if (!id) return false;
  await importBackup(await (await api(
    `https://www.googleapis.com/drive/v3/files/${id}?alt=media`, t)).text());
  markBackup();
  return true;
}
