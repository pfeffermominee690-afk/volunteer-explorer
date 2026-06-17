import { FormEvent, useState } from "react";
import { Cloud, LogIn, UserPlus } from "lucide-react";
import { supabase } from "../lib/supabase";
import { Button, Field, TextInput } from "../components/ui";

type Props = {
  onGuest: () => void;
};

export function AuthPage({ onGuest }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) {
      setMessage("还没有配置 Supabase 环境变量，请先填写 .env.local。");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const result =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });
      if (result.error) throw result.error;
      setMessage(mode === "login" ? "登录成功，正在进入工作台。" : "注册成功，请按 Supabase 邮箱设置完成验证。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "操作失败，请稍后重试。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-10">
      <section className="grid w-full max-w-5xl overflow-hidden rounded-lg bg-white shadow-glow md:grid-cols-[1fr_0.9fr]">
        <div className="bg-slate-950 p-8 text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-teal-50 ring-1 ring-white/15">
            <Cloud className="size-4" />
            云端同步版
          </div>
          <h1 className="mt-6 text-3xl font-semibold leading-tight md:text-4xl">登录后，在不同电脑上继续同一份志愿探索。</h1>
          <p className="mt-4 leading-7 text-slate-200">
            城市、专业、人物、志愿候选项会同步到 Supabase 云端。游客模式仍只保存在本机浏览器，适合临时体验。
          </p>
        </div>
        <form className="grid gap-5 p-6 md:p-8" onSubmit={submit}>
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">{mode === "login" ? "邮箱登录" : "邮箱注册"}</h2>
            <p className="mt-2 text-sm text-slate-500">只在前端使用 Supabase publishable/anon key，不会写入任何 secret key。</p>
          </div>
          <Field label="邮箱">
            <TextInput value={email} onChange={setEmail} type="email" placeholder="输入邮箱地址" />
          </Field>
          <Field label="密码">
            <TextInput value={password} onChange={setPassword} type="password" placeholder="至少 6 位密码" />
          </Field>
          {message ? <p className="rounded-md bg-slate-50 px-4 py-3 text-sm text-slate-600">{message}</p> : null}
          <Button type="submit" disabled={loading}>
            {mode === "login" ? <LogIn className="size-4" /> : <UserPlus className="size-4" />}
            {loading ? "处理中..." : mode === "login" ? "登录" : "注册"}
          </Button>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "去注册" : "去登录"}
            </Button>
            <Button variant="quiet" onClick={onGuest}>
              继续游客模式
            </Button>
          </div>
          <p className="text-xs leading-5 text-slate-500">游客模式不会云同步。换电脑、清理浏览器数据后，本地内容可能无法找回。</p>
        </form>
      </section>
    </div>
  );
}
