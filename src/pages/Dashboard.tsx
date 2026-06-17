import { BookOpen, BriefcaseBusiness, Compass, GraduationCap, HeartHandshake, MapPinned } from "lucide-react";
import { DEADLINE } from "../lib/constants";
import { ExplorerData, PageKey } from "../lib/types";
import { formatPercent, getCompletion } from "../lib/utils";
import { Button, ProgressBar } from "../components/ui";

type Props = {
  data: ExplorerData;
  goTo: (page: PageKey) => void;
};

const cityHighlights = [
  {
    city: "香格里拉",
    title: "雪山与远方",
    description: "辽阔、安静、自然感强，适合作为“向外走走看”的想象起点。",
    image: "/city-scenes/shangri-la.jpg",
  },
  {
    city: "伦敦",
    title: "泰晤士河畔",
    description: "国际化、历史感和现代职业网络并存，用来感受更大的城市尺度。",
    image: "/city-scenes/london.jpg",
  },
  {
    city: "苏州",
    title: "水巷与园林",
    description: "江南生活、制造业和文旅气质交织，适合比较城市舒适度。",
    image: "/city-scenes/suzhou.jpg",
  },
  {
    city: "杭州",
    title: "西湖春色",
    description: "互联网、文旅、设计和江南城市气质并存，适合比较生活节奏。",
    image: "/city-scenes/hangzhou.jpg",
  },
  {
    city: "上海",
    title: "云上陆家嘴",
    description: "金融、传媒、商科、法学与国际化视野都很强，适合感受大城市密度。",
    image: "/city-scenes/shanghai.jpg",
  },
  {
    city: "长沙",
    title: "橘子洲",
    description: "烟火气、传媒文化、消费活力和省会资源明显，离重庆也不算遥远。",
    image: "/city-scenes/changsha.jpg",
  },
  {
    city: "北京",
    title: "城市夜色",
    description: "高校、考公、文化机构和公共资源集中，但竞争强度也需要认真评估。",
    image: "/city-scenes/beijing.jpg",
  },
];

const getCountdown = () => {
  const diff = DEADLINE.getTime() - Date.now();
  if (diff <= 0) return "志愿填报已经截止，请以官方安排为准";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  return `${days} 天 ${hours} 小时 ${minutes} 分`;
};

export function Dashboard({ data, goTo }: Props) {
  const completion = getCompletion(data);
  const modules = [
    { title: "城市探索", value: completion.city, count: data.cities.length, goal: "目标 5 个", page: "cities" as PageKey, icon: MapPinned },
    { title: "专业探索", value: completion.major, count: data.majors.length, goal: "目标 6 个", page: "majors" as PageKey, icon: BookOpen },
    { title: "人物探索", value: completion.persona, count: data.personas.length, goal: "目标 5 个", page: "personas" as PageKey, icon: BriefcaseBusiness },
    { title: "候选志愿", value: completion.choice, count: data.choices.length, goal: "目标 12 个", page: "choices" as PageKey, icon: GraduationCap },
  ];

  const recommended = [
    data.cities.length < 5 ? "补充一个你真正想生活四年的城市，并写下担心点。" : "",
    data.majors.length < 6 ? "挑一个名字听起来不错的专业，查清楚它到底学什么。" : "",
    data.personas.length < 5 ? "找一位你羡慕的职业人物，记录她靠什么能力站住脚。" : "",
    data.choices.length < 12 ? "把一个学校 + 专业加入候选池，先不急着判断完美。" : "",
  ].filter(Boolean);

  return (
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-lg bg-slate-950 shadow-glow">
        <div className="relative grid min-h-[500px] gap-6 overflow-hidden p-6 md:grid-cols-[1.35fr_0.65fr] md:p-10">
          <img
            src="/city-scenes/shanghai-hero.jpg"
            alt="上海城市高空景观"
            className="absolute inset-0 h-full w-full scale-[1.01] object-cover object-[52%_58%]"
            loading="eager"
            decoding="sync"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.74)_0%,rgba(15,23,42,0.38)_50%,rgba(15,23,42,0.12)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,6,23,0.03)_0%,rgba(2,6,23,0.22)_100%)]" />
          <div className="relative flex flex-col justify-between gap-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-950/42 px-3 py-1 text-sm font-medium text-teal-50 ring-1 ring-white/30">
                <Compass className="size-4" />
                重庆历史类 570-620 分志愿探索
              </div>
              <h1 className="mt-5 max-w-3xl text-3xl font-semibold leading-tight text-white drop-shadow-sm md:text-5xl">从城市的灯火里，找到更具体的未来。</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-100 drop-shadow-sm">
                城市不是志愿表里的一个字，它会影响四年的生活节奏、实习机会、眼界和朋友圈。先看见更多可能，再做一个更笃定的选择。
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => goTo("cities")}>
                <MapPinned className="size-4" />
                开始探索城市
              </Button>
              <Button variant="secondary" onClick={() => goTo("choices")}>
                <HeartHandshake className="size-4" />
                查看候选池
              </Button>
            </div>
          </div>
          <div className="relative self-start rounded-lg bg-white/94 p-5 shadow-xl shadow-slate-950/15 ring-1 ring-white/80 md:mt-0">
            <p className="text-sm font-medium text-slate-600">距离 2026-06-30 18:00</p>
            <div className="mt-3 text-3xl font-semibold text-teal-800">{getCountdown()}</div>
            <div className="mt-8">
              <div className="mb-2 flex justify-between text-sm text-slate-600">
                <span>总进度</span>
                <span>{formatPercent(completion.total)}</span>
              </div>
              <ProgressBar value={completion.total} />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">先从城市开始想象</h2>
            <p className="mt-1 text-sm text-slate-500">左右滑动看看不同城市的气质，再把心动或犹豫写进城市卡片。</p>
          </div>
          <span className="hidden text-sm text-slate-400 sm:block">横向滑动</span>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-3 [scroll-snap-type:x_mandatory]">
          {cityHighlights.map((item) => (
            <article
              key={item.city}
              className="group relative h-72 w-[82vw] shrink-0 overflow-hidden rounded-lg bg-slate-900 shadow-sm ring-1 ring-slate-100 [scroll-snap-align:start] sm:w-[420px]"
            >
              <img src={item.image} alt={`${item.city}${item.title}`} className="h-full w-full object-cover transition duration-300 group-hover:brightness-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/82 via-slate-950/18 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <p className="text-sm font-medium text-teal-100">{item.city}</p>
                <h3 className="mt-1 text-2xl font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-100/86">{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <button
              key={module.title}
              type="button"
              onClick={() => goTo(module.page)}
              className="rounded-lg bg-white p-5 text-left shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-glow"
            >
              <div className="flex items-center justify-between gap-3">
                <Icon className="size-5 text-teal-700" />
                <span className="text-xs text-slate-500">{module.goal}</span>
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{module.title}</h3>
              <p className="mt-1 text-sm text-slate-500">已记录 {module.count} 项</p>
              <div className="mt-4">
                <ProgressBar value={module.value} />
              </div>
            </button>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <div className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">今日推荐任务</h2>
          <div className="mt-4 grid gap-3">
            {(recommended.length ? recommended : ["回看报告页，圈出一个仍然让你犹豫的风险点。"]).map((task) => (
              <div key={task} className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {task}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">快速入口</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {modules.map((module) => (
              <Button key={module.title} variant="secondary" onClick={() => goTo(module.page)}>
                {module.title}
              </Button>
            ))}
            <Button variant="secondary" onClick={() => goTo("report")} className="col-span-2">
              生成报告
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
