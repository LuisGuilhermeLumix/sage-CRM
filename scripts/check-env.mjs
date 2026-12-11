// Roda antes do build de produção (ver Dockerfile).
// O Vite embute VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no bundle na hora do build. Se uma delas
// faltar, o site sobe mas abre com "Something went wrong". Este script faz o deploy falhar com uma
// mensagem clara em vez de publicar um site quebrado.
import { loadEnv } from "vite";

const env = loadEnv("production", process.cwd(), "VITE_");
const faltando = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"].filter((k) => !String(env[k] ?? "").trim());

if (faltando.length) {
  console.error("\n==================================================================");
  console.error("ERRO: faltam variáveis do Supabase no build: " + faltando.join(", "));
  console.error("Preencha no EasyPanel (Variáveis de Ambiente / Build Args) e implante de novo.");
  console.error("==================================================================\n");
  process.exit(1);
}
console.log("Variáveis do Supabase encontradas para o build.");
