import {
  AuthError,
  MissingIdentityError,
  acceptInvite,
  getSettings,
  getUser,
  handleAuthCallback,
  login,
  logout,
  oauthLogin,
  requestPasswordRecovery,
  updateUser,
  type AuthProvider,
  type User,
} from "@netlify/identity";

declare global {
  interface Window {
    startSalDaTerraCMS?: (extraConfig?: Record<string, unknown>) => void;
  }
}

type Screen = "loading" | "login" | "forgot" | "invite" | "recovery";

const CMS_USER_KEY = "decap-cms-user";
const isLocalHost =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const gateEl = document.getElementById("auth-gate") as HTMLElement;
const loadingEl = document.getElementById("auth-loading") as HTMLElement;
const statusEl = document.getElementById("auth-status") as HTMLElement;
const titleEl = document.getElementById("auth-title") as HTMLElement;
const subtitleEl = document.getElementById("auth-subtitle") as HTMLElement;

const loginForm = document.getElementById("login-form") as HTMLFormElement;
const forgotForm = document.getElementById("forgot-form") as HTMLFormElement;
const inviteForm = document.getElementById("invite-form") as HTMLFormElement;
const recoveryForm = document.getElementById("recovery-form") as HTMLFormElement;
const oauthContainer = document.getElementById("oauth-providers") as HTMLElement;

const showForgotBtn = document.getElementById("show-forgot") as HTMLButtonElement;
const backToLoginBtn = document.getElementById("back-to-login") as HTMLButtonElement;

let pendingInviteToken = "";
let cmsStarted = false;
let loggingOut = false;

function setStatus(message: string, kind: "error" | "success" | "info" = "error"): void {
  if (!message) {
    statusEl.hidden = true;
    statusEl.textContent = "";
    statusEl.dataset.kind = "";
    return;
  }
  statusEl.hidden = false;
  statusEl.textContent = message;
  statusEl.dataset.kind = kind;
}

function showScreen(screen: Screen): void {
  setStatus("");
  loadingEl.hidden = screen !== "loading";
  loginForm.hidden = screen !== "login";
  forgotForm.hidden = screen !== "forgot";
  inviteForm.hidden = screen !== "invite";
  recoveryForm.hidden = screen !== "recovery";
  oauthContainer.hidden = screen !== "login" || oauthContainer.childElementCount === 0;

  if (screen === "loading") {
    titleEl.textContent = "Verificando acesso...";
    subtitleEl.textContent = "Aguarde um instante enquanto preparamos o painel.";
  } else if (screen === "login") {
    titleEl.textContent = "Entrar no painel";
    subtitleEl.textContent = "Use o e-mail e a senha cadastrados para editar o site da ONG.";
  } else if (screen === "forgot") {
    titleEl.textContent = "Recuperar senha";
    subtitleEl.textContent = "Informe seu e-mail para receber o link de redefinição.";
  } else if (screen === "invite") {
    titleEl.textContent = "Ativar seu acesso";
    subtitleEl.textContent = "Você recebeu um convite. Escolha seu nome e crie uma senha.";
  } else if (screen === "recovery") {
    titleEl.textContent = "Criar nova senha";
    subtitleEl.textContent = "Defina uma nova senha para continuar acessando o painel.";
  }
}

function translateError(error: unknown): string {
  if (error instanceof MissingIdentityError) {
    return "O serviço de autenticação (Netlify Identity) ainda não está ativado neste site.";
  }
  if (error instanceof AuthError) {
    const msg = error.message.toLowerCase();
    if (msg.includes("invalid_grant") || msg.includes("invalid login") || error.status === 400 || error.status === 401) {
      return "E-mail ou senha inválidos. Confira os dados e tente novamente.";
    }
    if (msg.includes("not confirmed")) {
      return "Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada.";
    }
    if (msg.includes("expired") || msg.includes("not found")) {
      return "Este link expirou ou já foi utilizado. Solicite um novo link ou tente entrar.";
    }
    if (msg.includes("password")) {
      return "A senha não atende aos requisitos mínimos. Tente uma senha mais longa (mínimo 8 caracteres).";
    }
  }
  return "Não foi possível concluir a ação agora. Tente novamente em instantes.";
}

function setFormBusy(form: HTMLFormElement, busy: boolean): void {
  form.querySelectorAll<HTMLButtonElement | HTMLInputElement>("button, input").forEach((el) => {
    el.disabled = busy;
  });
}

function installLogoutBridge(): void {
  const originalRemoveItem = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function patchedRemoveItem(key: string): void {
    originalRemoveItem.call(this, key);
    if (this === window.localStorage && key === CMS_USER_KEY && cmsStarted && !loggingOut) {
      loggingOut = true;
      logout()
        .catch(() => {})
        .finally(() => {
          window.location.replace("/admin/");
        });
    }
  };
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing?.dataset.loaded === "true") {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error(`Falha ao carregar ${src}`));
    document.body.appendChild(script);
  });
}

function normalizeIdentityHash(): void {
  const hash = window.location.hash;
  if (/^#\/(invite|recovery|confirmation|email_change|access)_token=/.test(hash)) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}#${hash.slice(2)}`
    );
  }
}

async function launchCMS(user?: User): Promise<void> {
  if (cmsStarted) return;
  cmsStarted = true;

  showScreen("loading");
  titleEl.textContent = "Abrindo o painel...";
  subtitleEl.textContent = "Carregando o editor de conteúdo da ONG.";

  try {
    await loadScript("/admin/decap-cms.js");
    await loadScript("/admin/preview.js");
  } catch {
    cmsStarted = false;
    showScreen("login");
    setStatus("Erro ao carregar o editor de conteúdo. Recarregue a página.");
    return;
  }

  if (!window.startSalDaTerraCMS) {
    cmsStarted = false;
    showScreen("login");
    setStatus("Erro ao inicializar o editor de conteúdo. Recarregue a página.");
    return;
  }

  gateEl.hidden = true;
  gateEl.setAttribute("aria-hidden", "true");

  if (isLocalHost) {
    window.startSalDaTerraCMS();
    return;
  }

  const email = user?.email ?? "";
  const name = user?.name || email || "Editor da ONG";
  window.localStorage.setItem(
    CMS_USER_KEY,
    JSON.stringify({
      backendName: "github",
      token: "netlify-identity",
      login: email || user?.id || "editor",
      name,
      email,
      avatar_url: user?.pictureUrl ?? "",
    })
  );

  installLogoutBridge();
  window.startSalDaTerraCMS({
    config: {
      backend: {
        api_root: `${window.location.origin}/api/cms-git`,
      },
    },
  });
}

async function renderEnabledOAuthProviders(): Promise<void> {
  try {
    const settings = await getSettings();
    const providerLabels: Partial<Record<AuthProvider, string>> = {
      google: "Entrar com Google",
      github: "Entrar com GitHub",
      gitlab: "Entrar com GitLab",
      bitbucket: "Entrar com Bitbucket",
    };

    oauthContainer.replaceChildren();
    for (const [key, label] of Object.entries(providerLabels) as [AuthProvider, string][]) {
      if (!settings.providers[key]) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-secondary";
      btn.textContent = label;
      btn.addEventListener("click", () => {
        oauthLogin(key);
      });
      oauthContainer.appendChild(btn);
    }
    oauthContainer.hidden = loginForm.hidden || oauthContainer.childElementCount === 0;
  } catch {
    oauthContainer.hidden = true;
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");
  const data = new FormData(loginForm);
  const email = String(data.get("email") || "").trim();
  const password = String(data.get("password") || "");

  if (!email || !password) {
    setStatus("Preencha o e-mail e a senha.");
    return;
  }

  setFormBusy(loginForm, true);
  try {
    const user = await login(email, password);
    await launchCMS(user);
  } catch (error) {
    setStatus(translateError(error));
  } finally {
    setFormBusy(loginForm, false);
  }
});

forgotForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");
  const data = new FormData(forgotForm);
  const email = String(data.get("email") || "").trim();

  if (!email) {
    setStatus("Informe o e-mail cadastrado.");
    return;
  }

  setFormBusy(forgotForm, true);
  try {
    await requestPasswordRecovery(email);
    setStatus(
      "Se o e-mail estiver cadastrado, enviamos um link de redefinição. Confira sua caixa de entrada e o spam.",
      "success"
    );
    forgotForm.reset();
  } catch (error) {
    setStatus(translateError(error));
  } finally {
    setFormBusy(forgotForm, false);
  }
});

inviteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");
  const data = new FormData(inviteForm);
  const fullName = String(data.get("name") || "").trim();
  const password = String(data.get("password") || "");
  const confirmPassword = String(data.get("confirmPassword") || "");

  if (password.length < 8) {
    setStatus("Use uma senha com pelo menos 8 caracteres.");
    return;
  }
  if (password !== confirmPassword) {
    setStatus("As senhas não coincidem.");
    return;
  }
  if (!pendingInviteToken) {
    setStatus("Convite inválido. Abra novamente o link recebido por e-mail.");
    return;
  }

  setFormBusy(inviteForm, true);
  try {
    let user = await acceptInvite(pendingInviteToken, password);
    if (fullName) {
      user = await updateUser({ data: { full_name: fullName } }).catch(() => user);
    }
    pendingInviteToken = "";
    await launchCMS(user);
  } catch (error) {
    setStatus(translateError(error));
  } finally {
    setFormBusy(inviteForm, false);
  }
});

recoveryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");
  const data = new FormData(recoveryForm);
  const password = String(data.get("password") || "");
  const confirmPassword = String(data.get("confirmPassword") || "");

  if (password.length < 8) {
    setStatus("Use uma senha com pelo menos 8 caracteres.");
    return;
  }
  if (password !== confirmPassword) {
    setStatus("As senhas não coincidem.");
    return;
  }

  setFormBusy(recoveryForm, true);
  try {
    const user = await updateUser({ password });
    await launchCMS(user);
  } catch (error) {
    setStatus(translateError(error));
  } finally {
    setFormBusy(recoveryForm, false);
  }
});

showForgotBtn.addEventListener("click", () => showScreen("forgot"));
backToLoginBtn.addEventListener("click", () => showScreen("login"));

async function boot(): Promise<void> {
  if (isLocalHost) {
    await launchCMS();
    return;
  }

  showScreen("loading");
  normalizeIdentityHash();

  try {
    const callback = await handleAuthCallback();
    if (callback?.type === "invite" && callback.token) {
      pendingInviteToken = callback.token;
      showScreen("invite");
      return;
    }
    if (callback?.type === "recovery") {
      showScreen("recovery");
      return;
    }
    if (callback?.user) {
      await launchCMS(callback.user);
      return;
    }
  } catch (error) {
    showScreen("login");
    setStatus(translateError(error));
    void renderEnabledOAuthProviders();
    return;
  }

  const currentUser = await getUser();
  if (currentUser) {
    await launchCMS(currentUser);
    return;
  }

  window.localStorage.removeItem(CMS_USER_KEY);
  showScreen("login");
  void renderEnabledOAuthProviders();
}

void boot();
