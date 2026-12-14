// Flamingo Radar — contas e progresso
// Dois modos, com a mesma interface:
//   nuvem: Supabase (login por e-mail e senha, progresso na tabela public.progress)
//   local: tudo no navegador (localStorage), usado quando o Supabase não está configurado
//          ou não pode ser alcançado, como dentro do artefato do Claude, que bloqueia conexões externas.
// Erros são lançados como Error com um código: "exists", "login", "confirm" ou "net".

const lsStore = {
  get: (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
  },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// As chaves "rl_" foram mantidas para não perder contas locais já criadas.
const localBackend = {
  mode: "local",
  async signUp(name, email, pass) {
    const users = lsStore.get("rl_users", {});
    if (users[email]) throw new Error("exists");
    users[email] = { name, hash: await sha256(email + ":" + pass) };
    lsStore.set("rl_users", users);
    lsStore.set("rl_session", email);
    return { id: email, email, name };
  },
  async signIn(email, pass) {
    const users = lsStore.get("rl_users", {});
    if (!users[email] || users[email].hash !== (await sha256(email + ":" + pass))) throw new Error("login");
    lsStore.set("rl_session", email);
    return { id: email, email, name: users[email].name };
  },
  async signOut() { lsStore.del("rl_session"); },
  async session() {
    const email = lsStore.get("rl_session", null);
    const users = lsStore.get("rl_users", {});
    return email && users[email] ? { id: email, email, name: users[email].name } : null;
  },
  async resetPassword() { throw new Error("net"); }, // sem servidor não há como enviar o link
  async updatePassword() { throw new Error("net"); },
  onRecovery() {},
  async progress(user) { return lsStore.get("rl_progress_" + user.email, []); },
  async setFound(user, id, found, all) { lsStore.set("rl_progress_" + user.email, all); },
};

function cloudBackend(sb) {
  const toUser = (u) => ({ id: u.id, email: u.email, name: u.user_metadata?.display_name || u.email.split("@")[0] });
  const fail = (error) => {
    const msg = (error?.message || "").toLowerCase();
    if (msg.includes("already registered") || msg.includes("already been registered")) return new Error("exists");
    if (msg.includes("not confirmed")) return new Error("confirm");
    if (msg.includes("invalid login")) return new Error("login");
    return new Error("net");
  };
  // Quando a pessoa chega pelo link de "esqueci minha senha", o Supabase avisa com o evento PASSWORD_RECOVERY.
  let recoveryCb = null;
  let recoveryPending = false;
  sb.auth.onAuthStateChange((event) => {
    if (event !== "PASSWORD_RECOVERY") return;
    recoveryPending = true;
    if (recoveryCb) recoveryCb();
  });
  return {
    mode: "cloud",
    onRecovery(fn) { recoveryCb = fn; if (recoveryPending) fn(); },
    async resetPassword(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw new Error("net");
    },
    async updatePassword(pass) {
      const { data, error } = await sb.auth.updateUser({ password: pass });
      if (error) throw new Error((error.message || "").toLowerCase().includes("different") ? "same" : "net");
      recoveryPending = false;
      return toUser(data.user);
    },
    async signUp(name, email, pass) {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: {
        data: { display_name: name },
        // para onde o link de confirmação do e-mail traz a pessoa de volta (precisa estar liberado no Supabase)
        emailRedirectTo: location.origin + location.pathname,
      } });
      if (error) throw fail(error);
      // o Supabase devolve um usuário sem identidades quando o e-mail já existe
      if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error("exists");
      if (!data.session) throw new Error("confirm"); // falta confirmar o e-mail
      return toUser(data.user);
    },
    async signIn(email, pass) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw fail(error);
      return toUser(data.user);
    },
    async signOut() { await sb.auth.signOut(); },
    async session() {
      const { data } = await sb.auth.getSession();
      return data.session ? toUser(data.session.user) : null;
    },
    async progress() {
      const ids = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from("progress").select("location_id").range(from, from + 999);
        if (error) throw new Error("net");
        ids.push(...data.map((r) => r.location_id));
        if (data.length < 1000) break;
      }
      return ids;
    },
    async setFound(user, id, found) {
      const q = found
        ? sb.from("progress").upsert({ user_id: user.id, location_id: id })
        : sb.from("progress").delete().eq("user_id", user.id).eq("location_id", id);
      const { error } = await q;
      if (error) throw new Error("net");
    },
  };
}

let backend = localBackend;

// Escolhe o modo de contas. Só roda uma vez; quem precisar espera por `backendReady`.
//
// Nos endereços oficiais do site (cloudHosts em js/config.js) o modo é sempre nuvem e é definido na hora,
// sem teste de conexão: assim uma rede lenta nunca faz a conta de alguém ser criada só no aparelho sem aviso.
// Se o Supabase estiver fora do ar, as ações falham com aviso de erro em vez de salvar em outro lugar.
//
// Em outros endereços (como o artefato do Claude, que bloqueia conexões externas), testa o acesso e,
// se não houver, usa o modo local.
let backendPromise = null;
function initBackend() {
  return (backendPromise ||= (async () => {
    const cfg = window.FLAMINGO_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseKey || !window.supabase) return backend;
    const connect = () => (backend = cloudBackend(window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey)));
    if ((cfg.cloudHosts || []).includes(location.hostname)) return connect();
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(cfg.supabaseUrl + "/auth/v1/settings", { headers: { apikey: cfg.supabaseKey }, signal: ctl.signal });
      clearTimeout(timer);
      if (r.ok) connect();
    } catch {
      // sem acesso ao Supabase: segue no modo local
    }
    return backend;
  })());
}
const backendReady = initBackend();
