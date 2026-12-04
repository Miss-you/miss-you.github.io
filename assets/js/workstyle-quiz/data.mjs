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
    prompt: "公司新孵化的产品上线一月，日活才 12 人。先干嘛？",
    options: [
      {
        label: "A",
        text: "加这 12 人微信，先手把手带熟",
        weights: { stage: 2, execution: 2 },
        tags: ["stage_switcher"]
      },
      {
        label: "B",
        text: "找大业务借波曝光，先把样本做大",
        weights: { stage: -2, execution: -2 }
      },
      {
        label: "C",
        text: "自己走一遍转化流程，卡哪修哪",
        weights: { stage: -2, execution: 2 }
      },
      {
        label: "D",
        text: "拉组里人分工，先约 20 个用户聊",
        weights: { stage: 2, execution: -2 }
      }
    ]
  },
  {
    id: 2,
    topic: "老业务见顶了",
    prompt: "老业务涨不动了，AI 新打法还糙，手里 10 个人咋排？",
    options: [
      {
        label: "A",
        text: "八成人稳老盘，抽俩人找老板定新方案",
        weights: { stage: -2, execution: -2 },
        tags: ["upward_radar"]
      },
      {
        label: "B",
        text: "批笔预算不背指标，放骨干出去冲",
        weights: { stage: 2, execution: -2 }
      },
      {
        label: "C",
        text: "我带俩人蹲一线，先搓个新样板",
        weights: { stage: 2, execution: 2 }
      },
      {
        label: "D",
        text: "自己理顺老业务重复活，腾出人手",
        weights: { stage: -2, execution: 2 }
      }
    ]
  },
  {
    id: 3,
    topic: "评审吵了半小时",
    prompt: "方案评审吵了半小时，AI 一小时能出原型。你怎么推？",
    options: [
      {
        label: "A",
        text: "先把权限和后续维护账算清，再动工",
        weights: { stage: -2, risk: -2 }
      },
      {
        label: "B",
        text: "拿 AI 拼两版扔群里，不好用就删",
        weights: { stage: 2, risk: 2 },
        tags: ["stage_switcher"]
      },
      {
        label: "C",
        text: "不动老版，先放 1% 流量试两天",
        weights: { stage: -2, risk: 2 }
      },
      {
        label: "D",
        text: "宁可慢两天，把核心路径定死做最小版",
        weights: { stage: 2, risk: -2 }
      }
    ]
  },
  {
    id: 4,
    topic: "发布前发现隐患",
    prompt: "上线前查出 1% 体验隐患，不碰钱，周一还宣发，咋办？",
    options: [
      {
        label: "A",
        text: "不碰钱就按时发，出事连夜热修",
        weights: { stage: 2, risk: 2 }
      },
      {
        label: "B",
        text: "推迟宣发，先给种子群跑稳再说",
        weights: { stage: 2, risk: -2 }
      },
      {
        label: "C",
        text: "延期 3 天，补齐兜底和回退再发",
        weights: { stage: -2, risk: -2 },
        tags: ["stage_switcher"]
      },
      {
        label: "D",
        text: "老用户照常放量，盯紧监控边跑边改",
        weights: { stage: -2, risk: 2 }
      }
    ]
  },
  {
    id: 5,
    topic: "脏活 vs 热门新坑",
    prompt: "一边是抢破头的 AI 新项目，一边是老账单烂摊子，选哪边？",
    options: [
      {
        label: "A",
        text: "去老账单组，专啃大额漏损赚筹码",
        weights: { stage: -2, bet: 2 }
      },
      {
        label: "B",
        text: "进 AI 组，接指标清楚的基础模块",
        weights: { stage: 2, bet: -2 }
      },
      {
        label: "C",
        text: "接日常对账巡检，把错账率压住",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "D",
        text: "去抢 AI 组核心产品位，拼一把",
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
        text: "在大厂带过重点新业务落地，上面认可度高",
        weights: { stage: 2, bet: -2 },
        tags: ["upward_radar"]
      },
      {
        label: "B",
        text: "吃透核心赚钱业务，缺了你转不动",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "C",
        text: "冒着踩坑风险，亲手做出挣钱新品",
        weights: { stage: 2, bet: 2 }
      },
      {
        label: "D",
        text: "啃下大业务最难一关，做成硬作品",
        weights: { stage: -2, bet: 2 }
      }
    ]
  },
  {
    id: 7,
    topic: "隔壁组卡排期",
    prompt: "跨组流程改造被隔壁组否了，两周后就要上线。咋办？",
    options: [
      {
        label: "A",
        text: "这期先走老流程，算清账约下季度改",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "B",
        text: "自己用土办法先兜一层，今晚跑通",
        weights: { execution: 2, risk: 2 }
      },
      {
        label: "C",
        text: "分他这季度功劳，先拿小改动快上",
        weights: { execution: -2, risk: 2 }
      },
      {
        label: "D",
        text: "自己摸透对方历史坑，带预案再重提",
        weights: { execution: 2, risk: -2 }
      }
    ]
  },
  {
    id: 8,
    topic: "明早开复盘会",
    prompt: "重点项目首周数据腰斩，明早 9 点开复盘会。今晚先干嘛？",
    options: [
      {
        label: "A",
        text: "不听汇报，自己翻完数据和差评查根因",
        weights: { execution: 2, risk: -2 }
      },
      {
        label: "B",
        text: "先找老板通气，聊出下周两个新试法",
        weights: { execution: -2, risk: 2 },
        tags: ["upward_radar"]
      },
      {
        label: "C",
        text: "拉产运研碰头，把漏掉的验证关口补齐",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "D",
        text: "自己挑最差链路改一版，明早拿去测",
        weights: { execution: 2, risk: 2 }
      }
    ]
  },
  {
    id: 9,
    topic: "日历被会切碎",
    prompt: "日历被 30 分钟小会切碎了，根本没整块时间干活。咋改？",
    options: [
      {
        label: "A",
        text: "同步全改文档，只留要拍板的会",
        weights: { execution: -2, bet: 2 },
        tags: ["stage_switcher"]
      },
      {
        label: "B",
        text: "上午锁死干正事，下午再清杂活",
        weights: { execution: 2, bet: -2 }
      },
      {
        label: "C",
        text: "推掉同步会，带着小样找拍板人",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "D",
        text: "会不拒，全压到 20 分钟把事过完",
        weights: { execution: -2, bet: -2 }
      }
    ]
  },
  {
    id: 10,
    topic: "接盘漂亮周报",
    prompt: "接盘一个半年没涨的业务，周报倒挺好看。第一周先干嘛？",
    options: [
      {
        label: "A",
        text: "先找老员工和上级摸清底细，不乱动排期",
        weights: { execution: -2, bet: -2 },
        tags: ["upward_radar"]
      },
      {
        label: "B",
        text: "先当三天用户，挑最劝退的一块重做",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "C",
        text: "拉老板跟骨干看真账，虚活全砍",
        weights: { execution: -2, bet: 2 }
      },
      {
        label: "D",
        text: "拉原始表重算指标，先把数算真",
        weights: { execution: 2, bet: -2 }
      }
    ]
  },
  {
    id: 11,
    topic: "老板催着加人",
    prompt: "老板点名的新方向留存才 8%，还在催加人。你怎么选？",
    options: [
      {
        label: "A",
        text: "主线照常交，抽空快试两版新切口",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "B",
        text: "先劝停止损，预算押另一条新主线",
        weights: { risk: -2, bet: 2 }
      },
      {
        label: "C",
        text: "按老板排期稳住预期，先交差再说",
        weights: { risk: -2, bet: -2 },
        tags: ["upward_radar", "upward_anchor"]
      },
      {
        label: "D",
        text: "拿留存跟老板摊牌，趁有钱试三路",
        weights: { risk: 2, bet: 2 }
      }
    ]
  },
  {
    id: 12,
    topic: "8 件事怎么排",
    prompt: "手头 7 件稳妥活加 1 件能升职的难活，咋排？",
    options: [
      {
        label: "A",
        text: "先交完 7 件常规活，有空再碰难的",
        weights: { risk: -2, bet: -2 }
      },
      {
        label: "B",
        text: "砍一半常规活，扛着考核风险试一把",
        weights: { risk: 2, bet: 2 }
      },
      {
        label: "C",
        text: "7 件全保住，抽边角时间快速试难活",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "D",
        text: "先算好大活退路，再砍杂活死磕它",
        weights: { risk: -2, bet: 2 },
        tags: ["stage_switcher", "switcher_anchor"]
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
      { source: "Paul Graham", title: "Do Things That Don't Scale：为什么 0→1 阶段得先放下优雅和复用", url: "https://paulgraham.com/ds.html" },
      { source: "课代表立正", title: "《AI 原生思维》：代码便宜得像铝箔纸后，哪些活该从“省着写”改成“挥霍着试”", url: "https://www.youtube.com/watch?v=3ddMhzWgMgs" },
      { source: "Bezos", title: "单向门与双向门：改得回来的小决定，别按大事故的流程来审", url: "https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm" }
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
      { source: "课代表立正", title: "《想成功，要做“不可规模化”的事情》：Statsig 早期怎么靠笨办法服务出独角兽", url: "https://www.youtube.com/watch?v=iUaN-PxB0fo" },
      { source: "课代表立正", title: "《我亲历的 Meta 电商失败史》：为什么资源足、人努力，还是没跑出真实留存", url: "https://www.youtube.com/watch?v=uLFkQheksgI" },
      { source: "Bezos", title: "单向门决策：规模上来之后，认出那 10% 改不回来的关键决定", url: "https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm" }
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
      { source: "Paul Graham", title: "Founder Mode：公司变大后，怎么用好职业化团队又不丢掉一线体感", url: "https://paulgraham.com/foundermode.html" },
      { source: "课代表立正", title: "《成熟打工人，多谈得失，少谈对错》：两栖协作里怎么用得失化解立场打架", url: "https://www.youtube.com/watch?v=wo_DPVH89os" },
      { source: "课代表立正", title: "《用“长期竞争力”战胜内卷》：分清什么时候借大盘的力，什么时候埋头攒本事", url: "https://www.youtube.com/watch?v=yFqaJcIk-xY" }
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
      { source: "课代表立正", title: "《职场的权力是幻觉吗》：分清“借来的职权”和离开平台依然成立的本事", url: "https://www.youtube.com/watch?v=_rxUqUvv2Qw" },
      { source: "课代表立正", title: "《“二手叙事”正在锁死你的世界观》：为什么每周都得留点时间看一手现场", url: "https://www.youtube.com/watch?v=yXLMZbcr6wU" },
      { source: "Paul Graham", title: "Maker's Schedule, Manager's Schedule：怎么保护组里核心干活人的整块时间", url: "https://paulgraham.com/makersschedule.html" }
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
      { source: "Paul Graham", title: "Schlep Blindness：为什么最值钱的机会常藏在没人愿干的麻烦事里", url: "https://paulgraham.com/schlep.html" },
      { source: "课代表立正", title: "《如何找到 10% 高价值工作》：怎么把精力砸在最值钱的那 10% 上", url: "https://www.youtube.com/watch?v=_Z-hHbGI3pg" },
      { source: "课代表立正", title: "《简历正飞速贬值，如何优雅地 Career Signaling》：怎么让硬作品被看见", url: "https://www.youtube.com/watch?v=YfKojtSSavg" }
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
      { source: "课代表立正", title: "《AI 时代，应该避免成为“有用的人”？》：区分纯工具人和不可替代的判断力", url: "https://www.youtube.com/watch?v=JYEJlvbsUvA" },
      { source: "Paul Graham", title: "How to Do Great Work：深耕专业的同时，怎么保持对新问题的敏感", url: "https://paulgraham.com/greatwork.html" },
      { source: "课代表立正", title: "《职场不再奖励表演式工作》：怎么让扎实产出变成大家看得见的结果", url: "https://share.transistor.fm/s/a8fc0fee" }
    ],
    image: "/assets/workstyle-quiz/bastion-keeper.jpg",
    imageAlt: "戴橄榄绿安全帽与护目镜、穿帆布工具围裙、手拿保温杯和大金扳手淡定微笑的红围巾企鹅"
  }
];

export const EASTER_ARCHETYPES = [
  {
    id: "all-domain-ace",
    isEasterEgg: true,
    easterKind: "positive",
    rarityBadge: "HIDDEN · SSR",
    rarityHint: "隐藏彩蛋 · 触发率 < 1%",
    name: "全域特种兵",
    english: "ALL-DOMAIN ACE · 跨阶段多面手",
    bestStage: "隐藏适配：0→1 探路与 100→1000 守盘都能接",
    bubble: "看准阶段再切打法",
    catchphrase: "“刚立项别跟我聊高可用，等跑出量了我比谁都先加监控。”",
    motto: "别跟我争什么方法论，业务到了哪一步，我就换哪一套打法。",
    shareHook: "测出隐藏款【全域特种兵】（概率 < 1%）：新业务催着快跑是我，老系统补回滚还是我，哪头缺人往哪头塞。",
    bestPartner: { id: "bastion-keeper", note: "你负责看准阶段定节奏、拆硬骨头，他帮你把跑通后的核心地基守牢。" },
    clashWith: { id: "heavy-infantry", note: "新项目刚冒头你想先拉个丑版试水，他已经掏出上一季度的审批清单让你走流程了。" },
    summary: "你不太把某一种工作方法当信仰，更看重眼下这摊事实际处在什么阶段。东西还没影的时候你敢用土办法先跑通，真上了正轨又懂得老老实实补齐兜底和边界，很少拿同一个标准去硬套两件完全不同的事。",
    tags: ["分阶段出招", "能冲也能守", "隐藏彩蛋"],
    strengths: [
      "新项目刚起步时拉得下身段，哪怕手动导表、写一次性脚本也能先把闭环跑出来，不把时间耗在搭空架子上。",
      "遇到改不回来的线上大决定会主动踩刹车，上线前把降级、回滚和灰度方案准备妥当再放量。",
      "拉得动跨团队合作，也能自己卷起袖子下场改代码或调数据，很少卡在谁该干这活的扯皮上。"
    ],
    pitfalls: [
      "很容易在心里嫌死守流程的同事太笨、嫌盲目乱冲的队友太莽，嘴上懒得解释清楚，结果两边都觉得你立场飘忽、不好共事。",
      "退路和预案备得太全，真到必须单点押注的时候，心里总惦记着后手，出手反而不够干脆。"
    ],
    readings: [
      { source: "YDD", title: "《为什么你读了100本书，生活却没什么变化？》：别只背方法论，下场跑通才算数", url: "https://yousali.com/posts/20260307-closed-loop-thinking/" },
      { source: "YDD", title: "《你不是在选赛道，你是在选标签》：看清阶段与定位，别拿错误标签框死自己", url: "https://yousali.com/posts/20260325-choosing-labels-not-tracks/" },
      { source: "Paul Graham", title: "Founder Mode：公司变大后，怎么兼顾一线体感与体系化运转", url: "https://paulgraham.com/foundermode.html" }
    ],
    image: "/assets/workstyle-quiz/all-domain-ace.jpg",
    imageAlt: "戴深蓝贝雷帽与护目镜、穿海陆混搭战术背心、手持发光金色罗盘平板自信微笑的红围巾企鹅"
  },
  {
    id: "dixi-goose",
    isEasterEgg: true,
    easterKind: "negative",
    rarityBadge: "SECRET · VIP",
    rarityHint: "隐藏彩蛋 · 大厂工位特供（约 1%）",
    name: "嫡系鹅",
    english: "INSIDER PENGUIN · 组织气压首席雷达",
    bestStage: "隐藏适配：大厂核心汇报链路 / 老板预期管理",
    bubble: "先找老板对齐下预期",
    catchphrase: "“别光闷头赶进度，先摸准上面最近在夸谁、盯什么。”",
    motto: "需求文档才写两行，我先摸清了周会上老板最想看哪张 PPT。",
    shareHook: "坏了，测出隐藏彩蛋【嫡系鹅】了！刚把周报改完第三版就测出这个，建议旁边工位也测一下。",
    bestPartner: { id: "spec-ops", note: "他埋头把最硬的骨头砸穿，你帮他翻译成老板一眼看懂的战功周报。" },
    clashWith: { id: "ocean-fleet", note: "他没打招呼就先发了粗糙版上线，你看着周会风向冷汗直冒。" },
    summary: "会议室里谁在客套、谁真拍板、老板下周会问哪个数字，你不用打听就门儿清。业务本身可能还在水里扑腾，但你的汇报材料和预期管理已经率先上岸了。",
    tags: ["向上雷达拉满", "周报闭环大师", "隐藏彩蛋"],
    strengths: [
      "老板随口提的一句想法，你当场就能听出是真要立项还是顺嘴聊聊，很少在假需求上白熬通宵。",
      "跨组推不动或者资源卡死时，知道去找哪位拍板人借一句话，比自己干喊半个月管用。",
      "再零碎的日常杂活，到你手里都能攒成一条有始有终的项目故事线，汇报时不会干瞪眼。"
    ],
    pitfalls: [
      "花太多心思包装半成品，久了连自己都信了那套漂亮说辞，真出纰漏时早就错过了动手修的时机。",
      "整天盯着上面风向，久了容易拿内部口径当用户反馈，换个不吃汇报套路的新环境就会水土不服。"
    ],
    readings: [
      { source: "YDD", title: "《选工作，你在看朋友圈还是体检报告？》：看懂组织信号，也别忘了手里硬仗的体检报告", url: "https://yousali.com/posts/20260214-choose-leader-signal-vs-system/" },
      { source: "课代表立正", title: "《职场的权力是幻觉吗》：分清“借来的职权”和离开大平台依然成立的硬本事", url: "https://www.youtube.com/watch?v=_rxUqUvv2Qw" },
      { source: "课代表立正", title: "《职场不再奖励表演式工作》：怎么让扎实产出而不是漂亮周报替你说话", url: "https://share.transistor.fm/s/a8fc0fee" }
    ],
    image: "/assets/workstyle-quiz/dixi-goose.jpg",
    imageAlt: "穿西装戴红围巾与 VIP 工牌、头顶银色信号小天线、手拿上升曲线平板和外带咖啡得意斜眼笑的企鹅"
  }
];

export const ALL_ARCHETYPES = [...ARCHETYPES, ...EASTER_ARCHETYPES];
