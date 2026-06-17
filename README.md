# Volunteer Explorer

面向重庆历史类高考生的志愿探索 Web App。前端使用 React + Vite + TypeScript + Tailwind CSS。

当前升级进度：

- 已接入 Supabase Auth 邮箱注册/登录/退出
- 已完成城市、专业、人物、志愿候选池模块 Supabase 云同步
- 已完成城市、专业、人物、志愿的链接、附件表设计和 Storage 上传服务
- 已完成报告页只读分享链接：`/share/:token`

## 本地运行

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.local` 填入：

```bash
VITE_SUPABASE_URL=你的 Supabase Project URL
VITE_SUPABASE_PUBLISHABLE_KEY=你的 Supabase anon/publishable key
```

不要把 service_role key、secret key、数据库密码写进前端或提交到仓库。

## 创建 Supabase 项目

1. 登录 Supabase，创建新项目。
2. 在 Project Settings -> API 中复制 Project URL 和 anon/publishable key。
3. 在 SQL Editor 中执行 `supabase/schema.sql`。
4. 确认 Authentication -> Providers 中 Email 已开启。
5. Storage bucket `user-uploads` 会由 SQL 自动创建为私有 bucket。

## 数据库与 RLS

SQL 文件位置：

```bash
supabase/schema.sql
```

脚本会创建：

- `profiles`
- `cities`
- `majors`
- `role_models`
- `volunteer_options`
- `links`
- `attachments`
- `share_reports`

所有主数据表都启用 Row Level Security。用户只能访问 `user_id = auth.uid()` 的数据。Storage 文件路径按：

```text
user_id/entity_type/entity_id/file_name
```

例如：

```text
3f.../city/9b.../photo.jpg
```

## Vercel 部署

1. 把项目推到 GitHub。
2. 在 Vercel 新建项目并导入该仓库。
3. Build Command 使用：

```bash
npm run build
```

4. Output Directory 使用：

```bash
dist
```

5. 在 Vercel Project Settings -> Environment Variables 中配置：

```bash
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

6. 部署后，Vercel 会提供一个 `https://...vercel.app` 公网网址。任何电脑都可以打开。

`vercel.json` 已配置 SPA rewrite，刷新页面不会 404。

## 游客模式与云同步

- 未登录用户可以浏览首页。
- 游客模式数据只保存在当前浏览器本地，不会云同步。
- 登录后城市、专业、人物、志愿候选池会保存到 Supabase 云端。
- “本地城市导入云端”“本地专业导入云端”“本地人物导入云端”“本地候选池导入云端”可以把旧 localStorage 数据迁移到当前登录账号。
- JSON 导入/导出保留为备份功能。

## 分享功能

数据库包含 `share_reports` 表和只读分享函数 `get_shared_report(token)`。

- 登录用户可在报告页生成分享链接。
- 分享链接格式为 `/share/:token`。
- 分享页不需要登录，只读展示城市、专业、人物/职业、志愿统计和风险提醒。
- 用户可在报告页关闭分享链接。
