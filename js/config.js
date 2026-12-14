// Flamingo Radar — configuração
// Preencha com a URL e a chave pública (publishable) do projeto no Supabase.
// A chave pública pode ficar no código do site: quem protege os dados são as regras (RLS) do banco.
// Com os campos vazios, o site usa contas locais, salvas só no navegador.
window.FLAMINGO_CONFIG = {
  supabaseUrl: "https://jvmpoukrqtdqgxynmkrm.supabase.co",
  supabaseKey: "sb_publishable_nY-ezhCnfIEOgaTELaYQWQ_REJWaPHq",
  // Endereços oficiais do site: neles as contas são sempre na nuvem, nunca só no aparelho.
  // Ao ganhar domínio próprio, acrescente-o aqui.
  cloudHosts: ["flamingo-radar.netlify.app", "flamingoradar7-gta.github.io", "localhost", "127.0.0.1"],
};
