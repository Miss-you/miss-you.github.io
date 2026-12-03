export const DIMENSIONS = [
  {
    id: "stage",
    leftLabel: "守大盘（陆军 100→1000）",
    rightLabel: "闯新坑（海军 0→1）",
    shortLeft: "守大盘",
    shortRight: "闯新坑",
    leftDesc: "你擅长把跑起来的业务做稳、做成能复用的系统，在大盘上抠出实打实的效率。",
    midDesc: "业务在哪个阶段，你就切哪套打法，守大盘和闯新坑都能接得住。",
    rightDesc: "你更在意 0→1 能不能先跑通，愿意先用笨办法手工服务好第一批用户。"
  },
  {
    id: "risk",
    leftLabel: "先筑防线（单向门）",
    rightLabel: "挥霍试错（双向门）",
    shortLeft: "先筑防线",
    shortRight: "挥霍试错",
    leftDesc: "动手前你会先看边界、回滚和后续维护，尽量不在改不回来的决定上翻车。",
    midDesc: "你会先看一件事改不改得回来：改不回来的慎重审，改得回来的直接上。",
    rightDesc: "代码和原型已经够便宜，你宁愿先扔个粗糙版本出去拿真实反馈，不行就扔。"
  },
  {
    id: "execution",
    leftLabel: "攒局借力（经理人）",
    rightLabel: "亲自下场（创造者）",
    shortLeft: "攒局借力",
    shortRight: "亲自下场",
    leftDesc: "你看得出各方图什么，习惯先算得失、把目标谈拢，靠跨团队配合把事做成。",
    midDesc: "该自己查细节时你会下场，该拉人协作时也知道怎么借组织的力。",
    rightDesc: "你不太信转述过来的周报，习惯锁住整块时间直接看现场、看代码，拿 Demo 说话。"
  },
  {
    id: "bet",
    leftLabel: "稳盘履约（全面交付）",
    rightLabel: "重注 10%（非对称破局）",
    shortLeft: "稳盘履约",
    shortRight: "重注 10%",
    leftDesc: "你习惯把答应的事件件落定、不留烂尾，靠可靠口碑和长期复利慢慢拉开身位。",
    midDesc: "你会先把手里稳妥的活保住，再匀出一部分精力去搏一两个大机会。",
    rightDesc: "你更看重那 10% 能拉开差距的关键仗，敢砍掉边际收益低的杂活，把精力全砸进去。"
  }
];

// Orthogonal 6-pair design (2 questions per pair, 4 quadrants per question):
// stage:     -守大盘(陆军) / +闯新坑(海军)
// risk:      -先筑防线     / +挥霍试错
// execution: -攒局借力     / +亲自下场
// bet:       -稳盘履约     / +重注 10%
export const QUESTIONS = [
  {
    id: 1,
    topic: "刚上线只有 12 人",
    prompt: "新产品上线 30 天，日活只有 12 人。下周先干嘛？",
    options: [
      {
        label: "A",
        text: "加微信手工服务，先把 12 人留住",
        weights: { stage: 2, execution: 2 }
      },
      {
        label: "B",
        text: "找大业务换首页入口，先导一波流量",
        weights: { stage: -2, execution: -2 }
      },
      {
        label: "C",
        text: "自己拉漏斗查代码，把注册流失修顺",
        weights: { stage: -2, execution: 2 }
      },
      {
        label: "D",
        text: "拉运营设计，连约 20 位种子用户",
        weights: { stage: 2, execution: -2 }
      }
    ]
  },
  {
    id: 2,
    topic: "老业务见顶了",
    prompt: "老业务增速见顶，AI 新方向还很糙。手头 10 人怎么排？",
    options: [
      {
        label: "A",
        text: "八成人守老盘，拉跨组对齐新路线",
        weights: { stage: -2, execution: -2 }
      },
      {
        label: "B",
        text: "给骨干批独立预算，放权去冲新方向",
        weights: { stage: 2, execution: -2 }
      },
      {
        label: "C",
        text: "自己带两人在一线，先搓个新产品",
        weights: { stage: 2, execution: 2 }
      },
      {
        label: "D",
        text: "亲手把老系统写成自动脚本，腾出人手",
        weights: { stage: -2, execution: 2 }
      }
    ]
  },
  {
    id: 3,
    topic: "评审吵了半小时",
    prompt: "新功能评审吵了半小时，AI 一小时能出原型。你怎么推？",
    options: [
      {
        label: "A",
        text: "先把复用边界和维护成本写清再写",
        weights: { stage: -2, risk: -2 }
      },
      {
        label: "B",
        text: "AI 拼两版扔群里，测完不顺直接扔",
        weights: { stage: 2, risk: 2 }
      },
      {
        label: "C",
        text: "在老架构开 1% 开关，跑两天看数据",
        weights: { stage: -2, risk: 2 }
      },
      {
        label: "D",
        text: "先定死边界底线，宁慢两天做最小版",
        weights: { stage: 2, risk: -2 }
      }
    ]
  },
  {
    id: 4,
    topic: "发布前发现隐患",
    prompt: "大版本上线前发现隐患，改了可能出新 Bug。你怎么定？",
    options: [
      {
        label: "A",
        text: "不碰资金就按时上，坏了半小时热修",
        weights: { stage: 2, risk: 2 }
      },
      {
        label: "B",
        text: "只发新功能最小切口，旧链路全不动",
        weights: { stage: 2, risk: -2 }
      },
      {
        label: "C",
        text: "延期补单测和一键回滚，稳了再发",
        weights: { stage: -2, risk: -2 }
      },
      {
        label: "D",
        text: "放 5% 存量灰度，边盯大盘报警边修",
        weights: { stage: -2, risk: 2 }
      }
    ]
  },
  {
    id: 5,
    topic: "脏活 vs 热门新坑",
    prompt: "一边是抢破头的 AI 新坑，一边是管收入的账单纠错。选哪边？",
    options: [
      {
        label: "A",
        text: "啃账单纠错，没人抢的地方才出大壁垒",
        weights: { stage: -2, bet: 2 }
      },
      {
        label: "B",
        text: "接新坑里的基础模块，先保稳步交付",
        weights: { stage: 2, bet: -2 }
      },
      {
        label: "C",
        text: "把账单流程补齐自动化，先把盘子守稳",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "D",
        text: "冲 AI 新坑，定四周止损搏十倍",
        weights: { stage: 2, bet: 2 }
      }
    ]
  },
  {
    id: 6,
    topic: "未来三年的底气",
    prompt: "想让未来三年更有底气，你最想手里握着啥？",
    options: [
      {
        label: "A",
        text: "在成熟公司稳稳带过两回新业务落地",
        weights: { stage: 2, bet: -2 }
      },
      {
        label: "B",
        text: "吃透核心大系统，靠长期口碑稳步晋升",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "C",
        text: "亲手把一个 0→1 新产品打成代表作",
        weights: { stage: 2, bet: 2 }
      },
      {
        label: "D",
        text: "啃下大盘最难一关，沉淀可带走的作品",
        weights: { stage: -2, bet: 2 }
      }
    ]
  },
  {
    id: 7,
    topic: "隔壁组卡排期",
    prompt: "隔壁组嫌打乱排期，否了你更优雅的接口方案。你怎么收场？",
    options: [
      {
        label: "A",
        text: "不争对错，帮对方算清半年维护成本",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "B",
        text: "自己先包层临时适配，今晚把业务跑通",
        weights: { execution: 2, risk: 2 }
      },
      {
        label: "C",
        text: "先谈妥这季度得失，借灰度方案快速上",
        weights: { execution: -2, risk: 2 }
      },
      {
        label: "D",
        text: "自己啃完源码，补齐边界再提方案",
        weights: { execution: 2, risk: -2 }
      }
    ]
  },
  {
    id: 8,
    topic: "明早开复盘会",
    prompt: "重点项目上线扑街，明早 9 点开复盘会。今晚先准备啥？",
    options: [
      {
        label: "A",
        text: "自己翻完线上日志，查清根因写复盘",
        weights: { execution: 2, risk: -2 }
      },
      {
        label: "B",
        text: "先稳住上下游预期，敲定下周新试法",
        weights: { execution: -2, risk: 2 }
      },
      {
        label: "C",
        text: "拉研发测试复盘漏检，补齐上线清单",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "D",
        text: "连夜自己搓出替代原型，明早直接测",
        weights: { execution: 2, risk: 2 }
      }
    ]
  },
  {
    id: 9,
    topic: "日历被会切碎",
    prompt: "日历被 30 分钟短会切碎，整块干活时间越来越少。你会？",
    options: [
      {
        label: "A",
        text: "同步会全改文档，只留关键资源拍板会",
        weights: { execution: -2, bet: 2 }
      },
      {
        label: "B",
        text: "锁死上午写代码，下午集中把杂事清完",
        weights: { execution: 2, bet: -2 }
      },
      {
        label: "C",
        text: "拒同步会，带 Demo 找关键人拍板",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "D",
        text: "把会压到 20 分钟，保证件件对齐",
        weights: { execution: -2, bet: -2 }
      }
    ]
  },
  {
    id: 10,
    topic: "接盘漂亮周报",
    prompt: "接手一个不涨的业务，但周报写得极漂亮。第一周先干嘛？",
    options: [
      {
        label: "A",
        text: "找老骨干逐个摸底，先把现有交付稳住",
        weights: { execution: -2, bet: -2 }
      },
      {
        label: "B",
        text: "当三天用户，揪最致命短板直接重做",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "C",
        text: "拉老板和一线对账，砍掉虚活只留主线",
        weights: { execution: -2, bet: 2 }
      },
      {
        label: "D",
        text: "亲手跑一遍核心数据，把口径漏洞补齐",
        weights: { execution: 2, bet: -2 }
      }
    ]
  },
  {
    id: 11,
    topic: "老板紧盯的新项目",
    prompt: "老板紧盯的新项目用户不买账，周报还能凑好看。你怎么选？",
    options: [
      {
        label: "A",
        text: "保住主线交差，抽空快速试两版小改",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "B",
        text: "停掉失血项，把资源全压最稳核心",
        weights: { risk: -2, bet: 2 }
      },
      {
        label: "C",
        text: "如实报现状，按原排期逐项补齐体验",
        weights: { risk: -2, bet: -2 }
      },
      {
        label: "D",
        text: "拿留存摊牌，趁有预算并行试三路",
        weights: { risk: 2, bet: 2 }
      }
    ]
  },
  {
    id: 12,
    topic: "8 件事怎么排",
    prompt: "手头 8 件事做完稳拿良好，1 件赌赢能上台阶。你怎么排？",
    options: [
      {
        label: "A",
        text: "先保质交完 6 件稳妥活，剩时间再冲",
        weights: { risk: -2, bet: -2 }
      },
      {
        label: "B",
        text: "找老板砍掉杂活，一周最小代价试水",
        weights: { risk: 2, bet: 2 }
      },
      {
        label: "C",
        text: "把大活拆成小试验，边交稳妥活边测",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "D",
        text: "先算清边界退路，再砍杂活做透 1 件",
        weights: { risk: -2, bet: 2 }
      }
    ]
  }
];

export const ARCHETYPES = [
  {
    id: "heavy-infantry",
    name: "重装陆军",
    english: "HEAVY ARMY · 陆军重装旅",
    bestStage: "最适配：100→1000 成熟大盘",
    bubble: "回滚方案写了吗？",
    catchphrase: "“这个边界情况想清楚了吗？回滚方案呢？”",
    motto: "草台班子能跑起来是运气，不炸全靠我兜底。",
    bestPartner: { id: "ocean-fleet", note: "他负责开船冲 0→1，你负责在后面把阵地和地基打牢。" },
    clashWith: { id: "spec-ops", note: "你要写预案、走评审，他手已经悬在发射按钮上了。" },
    summary: "盘子大了、系统复杂了，你能一眼找出卡在哪，立规矩防事故；大盘上哪怕提 1% 效率，都是实打实的大收益。",
    tags: ["守大盘主力", "先看回滚", "步步为营"],
    centroid: { stage: 28, risk: 26, execution: 36, bet: 34 },
    strengths: [
      "动手前就会把边界情况和后续维护想透，很少在改不回来的决定上翻车。",
      "不爱反复救火，习惯把踩过的坑写成工具和检查清单，帮全组把底线兜住。",
      "越是牵扯人多、链路长的核心业务，交给你越让人踏实。"
    ],
    pitfalls: [
      "把 0→1 当双十一大盘管：产品总共才 12 个用户，你已经把审批流、回滚预案和监控大盘全搭齐了。",
      "AI 把写代码成本打下来后，容易还按老习惯省着写，错过先扔原型试水的窗口。"
    ],
    readings: [
      { source: "Paul Graham", title: "Do Things That Don't Scale：为什么 0→1 阶段得先放下优雅和复用" },
      { source: "课代表立正", title: "《AI 原生思维》：代码便宜得像铝箔纸后，哪些活该从“省着写”改成“挥霍着试”" },
      { source: "Bezos", title: "单向门与双向门：改得回来的小决定，别按大事故的流程来审" }
    ],
    image: "/assets/workstyle-quiz/heavy-infantry.jpg",
    imageAlt: "戴迷彩头盔、穿迷彩背心、举手喊停并拿着检查清单的红围巾企鹅"
  },
  {
    id: "ocean-fleet",
    name: "远洋海军",
    english: "OCEAN NAVY · 海军探索舰队",
    bestStage: "最适配：0→1 新业务 / 商业探索",
    bubble: "先发个丑版上线",
    catchphrase: "“别等完美了，先发个粗糙版让第一批用户骂一顿。”",
    motto: "别开会了，先上线让真实用户骂一顿再说。",
    bestPartner: { id: "heavy-infantry", note: "你负责往前冲开新坑，他负责把后面的大盘和地基守稳。" },
    clashWith: { id: "bastion-keeper", note: "你想三天换一版，他觉得你这代码看着就想重构。" },
    summary: "从 0 起步时你最如鱼得水：愿意先用笨办法贴身服务第一批用户，拿真实留存验证需求，跑不通就果断止损换方向。",
    tags: ["0→1 探路", "贴近用户", "敢砍伪需求"],
    centroid: { stage: 76, risk: 74, execution: 44, bet: 64 },
    strengths: [
      "验证快、止损也快，不被礼貌反馈和漂亮周报骗到，能快速试出用户到底买不买账。",
      "很会用 AI 做原型，敢把代码当草稿用，想法当天就能变成可试的东西。",
      "没有老包袱，行业冒出新机会时，往往是你最早冲进去吃到红利。"
    ],
    pitfalls: [
      "老在开新坑的路上，等业务真长到 100→1000，回头一看当年写的“临时凑合一下”已经长成了祖传屎山。",
      "老盯着新方向，有时反而忘了手里已经跑顺的业务其实最赚钱。"
    ],
    readings: [
      { source: "课代表立正", title: "《想成功，要做“不可规模化”的事情》：Statsig 早期怎么靠笨办法服务出独角兽" },
      { source: "课代表立正", title: "《我亲历的 Meta 电商失败史》：为什么资源足、人努力，还是没跑出真实留存" },
      { source: "Bezos", title: "单向门决策：规模上来之后，认出那 10% 改不回来的关键决定" }
    ],
    image: "/assets/workstyle-quiz/ocean-fleet.jpg",
    imageAlt: "戴白色海军军官帽、穿水手服、拿着望远镜得意斜眼笑并指向前方的红围巾企鹅"
  },
  {
    id: "amphibious",
    name: "海军陆战队",
    english: "MARINE CORPS · 两栖抢滩尖兵",
    bestStage: "最适配：1→100 爬坡期 / 大厂孵化新业务",
    bubble: "这周先跑最小版本",
    catchphrase: "“大方向没问题，但咱们这周先把最小版本跑出来。”",
    motto: "给老板讲大盘，跟一线聊土法，两边我都说得上话。",
    bestPartner: { id: "spec-ops", note: "你帮他挡掉扯皮、要来资源，他帮你把最硬的骨头砸穿。" },
    clashWith: { id: "staff-architect", note: "你想先抢滩跑个土法样板，他想先把跨团队的规矩和目标谈拢。" },
    summary: "把粗糙的 0→1 样板带成正规军，最适合你来抢滩：一线节奏心里有数，大公司要资源、保交付也门儿清。",
    tags: ["1→100 爬坡", "两栖通吃", "务实派"],
    centroid: { stage: 66, risk: 64, execution: 24, bet: 30 },
    strengths: [
      "会看阶段切打法：该快试时不拖泥带水，该守底线和交付时也不糊弄。",
      "能把一线的土法痛点，翻译成老板拍板听得懂的里程碑。",
      "特别适合在大公司内部带新业务，或者帮草台班子往正规军过渡。"
    ],
    pitfalls: [
      "因为谁的难处都能听懂，最后容易活成全场最累的“夹心饼干”，两边扯皮全压在你一个人身上。",
      "太顾着稳步交差，有时会在该押注 10% 大胜负的节点上选了折中。"
    ],
    readings: [
      { source: "Paul Graham", title: "Founder Mode：公司变大后，怎么用好职业化团队又不丢掉一线体感" },
      { source: "课代表立正", title: "《成熟打工人，多谈得失，少谈对错》：两栖协作里怎么用得失化解立场打架" },
      { source: "课代表立正", title: "《用“长期竞争力”战胜内卷》：分清什么时候借大盘的力，什么时候埋头攒本事" }
    ],
    image: "/assets/workstyle-quiz/amphibious.jpg",
    imageAlt: "穿海魂衫拼接迷彩背心、戴水手帽架战术护目镜、拿着对讲机和金扳手眨眼笑的红围巾企鹅"
  },
  {
    id: "staff-architect",
    name: "制空空军",
    english: "AIR FORCE · 高空全局指挥",
    bestStage: "最适配：跨团队复杂协同 / 高杠杆大局战役",
    bubble: "两边 KPI 没对齐吧",
    catchphrase: "“别光争技术方案了，两边这季度的目标压根没对齐。”",
    motto: "飞高一点看清各家老板背什么 KPI，比在地上争谁对谁错管用得多。",
    bestPartner: { id: "bastion-keeper", note: "你在高空攒局要资源，他在地面把核心系统守成铁板。" },
    clashWith: { id: "spec-ops", note: "你拉了 8 个人开对齐会，他把会拒了直接丢了个 Demo 进群。" },
    summary: "你习惯拉高视角看整盘棋。很多事卡住，根源其实是各方目标不一致；你擅长先谈得失、砍掉虚活，借整个组织的杠杆只打最值钱的关键战役。",
    tags: ["高空视角", "会谈得失", "攒局高手"],
    centroid: { stage: 34, risk: 42, execution: 24, bet: 72 },
    strengths: [
      "很会做向上沟通和跨团队协调，卡壳时习惯先算得失，不跟人争对错。",
      "分资源、砍低价值杂活、摆平多方利益都看得清，适合扛复杂大局的总协调。",
      "会借团队和平台的力，把一个人的判断变成整个组织的产出。"
    ],
    pitfalls: [
      "太久不看一线工单和吐槽，容易被“二手叙事”和漂亮周报蒙住，画出用户不买单的路线。",
      "待在大平台久了，容易把“借来的职权”当成自己的本事，偶尔得盘盘离开这里还能带走什么。"
    ],
    readings: [
      { source: "课代表立正", title: "《职场的权力是幻觉吗》：分清“借来的职权”和离开平台依然成立的本事" },
      { source: "课代表立正", title: "《“二手叙事”正在锁死你的世界观》：为什么每周都得留点时间看一手现场" },
      { source: "Paul Graham", title: "Maker's Schedule, Manager's Schedule：怎么保护组里核心干活人的整块时间" }
    ],
    image: "/assets/workstyle-quiz/air-force.jpg",
    imageAlt: "戴蓝白飞行员头盔与下拉墨镜、穿空军蓝夹克、手拿发光雷达屏挑眉指挥全局的红围巾企鹅"
  },
  {
    id: "spec-ops",
    name: "火箭军",
    english: "ROCKET FORCE · 精准打击单兵",
    bestStage: "最适配：高密度个人产出 / 关键攻坚 / AI 单兵",
    bubble: "别开会了，直接发射",
    catchphrase: "“别猜了，把日志权限给我，我自己看。”",
    motto: "少开对齐会，我直接把 Demo 做出来砸桌上。",
    bestPartner: { id: "amphibious", note: "你专心瞄准最硬的活一发砸穿，他帮你把战果讲成老板听得懂的话。" },
    clashWith: { id: "staff-architect", note: "你最烦反复开会对齐，他最怕你没同步就先按了发射键。" },
    summary: "你是职场里的东风快递：拒掉切碎时间的同步会，只盯最值钱的 10% 硬仗，直接看代码、翻日志、拿 AI 挥霍原型。AI 时代，你一个人的火力翻了好几倍。",
    tags: ["精准打击", "Demo 说话", "爱啃硬骨头"],
    centroid: { stage: 58, risk: 64, execution: 76, bet: 74 },
    strengths: [
      "动手极快，别人还在会上争来争去，你往往已经做出能跑的原型或查清了根因。",
      "不嫌脏活累活，反而能从别人躲着走的麻烦事里，挖出高价值门道。",
      "攒下的都是离开公司也能带走的硬手艺和公开作品，不靠大厂光环撑腰。"
    ],
    pitfalls: [
      "干了全组最硬的脏活，但因为懒得对外讲价值和向上同步，年底评绩效时功劳容易被更会讲故事的人顺走。",
      "单干太顺手，有时忘了带人或借团队的力；碰到非得十个人合力的硬仗，一个人硬扛容易撞墙。"
    ],
    readings: [
      { source: "Paul Graham", title: "Schlep Blindness：为什么最值钱的机会常藏在没人愿干的麻烦事里" },
      { source: "课代表立正", title: "《如何找到 10% 高价值工作》：怎么把精力砸在最值钱的那 10% 上" },
      { source: "课代表立正", title: "《简历正飞速贬值，如何优雅地 Career Signaling》：怎么让硬作品被看见" }
    ],
    image: "/assets/workstyle-quiz/rocket-force.jpg",
    imageAlt: "戴火箭徽章大檐帽与战术护目镜、淡定抱着小火箭并将手悬在红色发射按钮上的红围巾企鹅"
  },
  {
    id: "bastion-keeper",
    name: "陆军工兵",
    english: "ARMY ENGINEER · 逢山开路手艺人",
    bestStage: "最适配：核心系统守护 / 专业深耕 / 长期手艺积累",
    bubble: "出事还得找我修",
    catchphrase: "“这东西看着简单，真动起来坑多着呢。”",
    motto: "风口年年换，真出事了还不是得找我修。",
    bestPartner: { id: "staff-architect", note: "你在地面把核心系统扛稳，他在高空帮你把功劳和边界对外谈清。" },
    clashWith: { id: "ocean-fleet", note: "他天天喊着先上线再说，你天天在后面替他修桥补洞。" },
    summary: "你是平时默默修桥铺路、关键时刻顶得住的手艺人。不掺和办公室政治，也不跟着热点乱跑，习惯扎在一线把核心系统或手艺磨透，靠时间和口碑慢慢拉开差距。",
    tags: ["逢山开路", "不追风口", "稳扎稳打"],
    centroid: { stage: 30, risk: 34, execution: 76, bet: 34 },
    strengths: [
      "沉得住气，对细节和质量底线抠得很死，有你在，团队心里就稳。",
      "不会被外界的焦虑和表演式工作带偏，做出来的东西经得起时间检验。",
      "在需要长期积累的专业领域里，越干越值钱，别人很难在短时间内追上你。"
    ],
    pitfalls: [
      "手艺太稳，容易在走下坡路的老方向上越干越熟，抬头时隔壁已经换了赛道。",
      "只顾埋头修桥补洞、不爱对外讲价值，升职加薪时容易被当成“理所当然的工具人”。"
    ],
    readings: [
      { source: "课代表立正", title: "《AI 时代，应该避免成为“有用的人”？》：区分纯工具人和不可替代的判断力" },
      { source: "Paul Graham", title: "How to Do Great Work：深耕专业的同时，怎么保持对新问题的敏感" },
      { source: "课代表立正", title: "《职场不再奖励表演式工作》：怎么让扎实产出变成大家看得见的结果" }
    ],
    image: "/assets/workstyle-quiz/bastion-keeper.jpg",
    imageAlt: "戴橄榄绿安全帽与护目镜、穿帆布工具围裙、手拿保温杯和大金扳手淡定微笑的红围巾企鹅"
  }
];
