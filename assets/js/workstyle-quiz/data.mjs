export const DIMENSIONS = [
  {
    id: "stage",
    leftLabel: "守大盘（陆军 100→1000）",
    rightLabel: "闯新坑（海军 0→1）",
    shortLeft: "守大盘",
    shortRight: "闯新坑",
    leftDesc: "你擅长把跑起来的业务做稳、做成能复用的系统，啃掉最卡脖子的老问题。",
    midDesc: "业务在哪个阶段，你就切哪套打法，守大盘和闯新坑都能接得住。",
    rightDesc: "你更在意 0→1 能不能先跑通，愿意先用笨办法手工服务好第一批人。"
  },
  {
    id: "decision",
    leftLabel: "先兜底（防翻车）",
    rightLabel: "先试错（边跑边改）",
    shortLeft: "先兜底",
    shortRight: "先试错",
    leftDesc: "拿不准的时候，你会先想最坏情况能不能挽回，把回滚和兜底方案先备好。",
    midDesc: "你会先看一件事改不改得回来：改不回来的慎重审，改得回来的直接上。",
    rightDesc: "与其在会上吵，你宁愿花一小时拼个粗糙原型放出去，看真实反馈再改。"
  },
  {
    id: "influence",
    leftLabel: "借力攒局",
    rightLabel: "亲自下场",
    shortLeft: "借力攒局",
    shortRight: "亲自下场",
    leftDesc: "你看得出各方图什么，习惯先把目标谈拢，靠跨团队配合把事做成。",
    midDesc: "该自己查细节时你会下场，该拉人协作时也知道怎么借公司的力。",
    rightDesc: "你不太信转述过来的汇报，习惯直接看现场、看数据，拿做出来的东西说话。"
  },
  {
    id: "payoff",
    leftLabel: "稳稳积累",
    rightLabel: "重注大事",
    shortLeft: "稳稳积累",
    shortRight: "重注大事",
    leftDesc: "你相信每天稳扎稳打、把流程理顺，时间长了差距自然就拉开了。",
    midDesc: "你会先把手里稳妥的活保住，再匀出一部分精力去搏一两个大机会。",
    rightDesc: "你更看重那 10% 能拉开差距的关键事，宁愿砍掉杂活，把精力全砸进去。"
  }
];

// Each option's weight uses negative values for the left pole and positive values for the right pole:
// stage:     -守大盘(陆军) / +闯新坑(海军)
// decision:  -先兜底       / +先试错
// influence: -借力攒局     / +亲自下场
// payoff:    -稳稳积累     / +重注大事
export const QUESTIONS = [
  {
    id: 1,
    topic: "刚上线只有 12 个用户",
    prompt: "你负责一个刚上线的新产品，前 30 天只有 12 个活跃用户，团队在讨论下周先干嘛。你倾向先干哪件？",
    options: [
      {
        label: "A",
        text: "亲自加这 12 个人微信，替他们手工配置、随叫随到，直到他们离不开为止。",
        weights: { stage: 2, influence: 2 }
      },
      {
        label: "B",
        text: "拉一次全链路漏斗复盘，找出注册到激活掉得最狠的一步，先把体验修顺。",
        weights: { stage: -2, decision: -1 }
      },
      {
        label: "C",
        text: "找公司里流量大的业务谈合作入口，借现成渠道先导一批种子用户进来。",
        weights: { influence: -2, stage: -1 }
      },
      {
        label: "D",
        text: "把功能砍到只剩最痛的一个点，三天改一版扔到社区，看哪版能自己传开。",
        weights: { stage: 2, decision: 2 }
      }
    ]
  },
  {
    id: 2,
    topic: "大老板盯盘的新业务",
    prompt: "高层很看重一个新方向，资源给得足，每周还要亲自过进度。跑了一个月，你隐约觉得需求没那么真，但靠运营活动还能把周报数字拉好看。你怎么选？",
    options: [
      {
        label: "A",
        text: "先把周报数字稳住别掉链子，私下匀出 20% 精力去摸能跑通的小场景。",
        weights: { stage: -1, influence: -2, payoff: -1 }
      },
      {
        label: "B",
        text: "直接带着一线用户访谈和真实留存找老板摊牌，建议调低预期，甚至缩减投入。",
        weights: { influence: 2, stage: 1, payoff: 1 }
      },
      {
        label: "C",
        text: "拉上下游一起把大目标拆小，先让每个团队都能体面交差，不至于年底一起背锅。",
        weights: { influence: -2, decision: -2 }
      },
      {
        label: "D",
        text: "趁着预算还在，快速并行跑 3 个不同切入点的小试验，谁跑出自然留存就全押谁。",
        weights: { stage: 2, decision: 2, payoff: 2 }
      }
    ]
  },
  {
    id: 3,
    topic: "需求评审吵起来了",
    prompt: "产品提了一个新交互想法，大家在会上吵了半小时谁也说不服谁。现在用 AI 一小时就能拼出一个能点的原型，你会怎么推？",
    options: [
      {
        label: "A",
        text: "别吵了，当场用 AI 写两套粗糙但能点的原型，扔进测试群看大家真用起来啥反应。",
        weights: { decision: 2, influence: 2, stage: 1 }
      },
      {
        label: "B",
        text: "先把边界情况、后续维护成本和架构兼容性写清楚，确认不留烂摊子再动工。",
        weights: { decision: -2, stage: -2, payoff: -1 }
      },
      {
        label: "C",
        text: "先找 PM 和设计把成功指标和验收标准定死，省得原型做完又来回返工。",
        weights: { influence: -2, decision: -1 }
      },
      {
        label: "D",
        text: "直接上线一个只对 1% 流量可见的极简灰度，用真实线上行为结束争论。",
        weights: { decision: 2, stage: 2, payoff: 1 }
      }
    ]
  },
  {
    id: 4,
    topic: "隔壁组卡你排期",
    prompt: "你和隔壁团队就一个核心接口方案吵起来了：从技术上看你的方案明显更干净，但对方死活不同意，因为会打乱他们这季度排期。你更习惯怎么收场？",
    options: [
      {
        label: "A",
        text: "不争谁更对，先打听清楚对方老板这季度背什么 KPI，找个两边都能交差的折中切法。",
        weights: { influence: -2, stage: -1, payoff: -1 }
      },
      {
        label: "B",
        text: "把两套方案未来半年的性能、维护成本和业务账算清楚，列张对比表请上级拍板。",
        weights: { decision: -2, influence: -1 }
      },
      {
        label: "C",
        text: "既然对方卡排期，干脆自己组在边缘先包一层兼容适配，先把业务跑通再说。",
        weights: { influence: 2, decision: 2, stage: 1 }
      },
      {
        label: "D",
        text: "退一步先问这需求到底值不值得做，要是不做它，有没有更省事的替代办法？",
        weights: { payoff: 2, stage: 2 }
      }
    ]
  },
  {
    id: 5,
    topic: "上线前 48 小时发现隐患",
    prompt: "重要发布前 48 小时，你发现核心模块有个隐患：不改有 10% 概率触发局部异常，改了又怕带出没测到的新 Bug。你的第一反应是？",
    options: [
      {
        label: "A",
        text: "先看改坏了能不能一键回滚：能秒回滚就修，回滚不了就先上降级兜底。",
        weights: { decision: -1, stage: -1, payoff: -1 }
      },
      {
        label: "B",
        text: "马上拉研发、测试、值班和业务方开 15 分钟风险会，当场敲定预案和责任人。",
        weights: { influence: -2, decision: -2 }
      },
      {
        label: "C",
        text: "自己直接扎进代码和日志里把根因查透，不听别人转述，查清了再决定改不改。",
        weights: { influence: 2, decision: -1 }
      },
      {
        label: "D",
        text: "只要不碰资金和数据安全，先按时上线抢窗口期，靠监控告警和热修兜住。",
        weights: { decision: 2, stage: 2 }
      }
    ]
  },
  {
    id: 6,
    topic: "日历被 30 分钟会切碎",
    prompt: "你的日历被各种周会、对齐会、评审会切成了一堆 30 分钟碎片，能静下来干正事的时间越来越少。你会怎么办？",
    options: [
      {
        label: "A",
        text: "直接在日历上锁出整块免打扰时间，非关键会议能拒就拒，或者改成异步文档。",
        weights: { influence: 2, payoff: 1, stage: 1 }
      },
      {
        label: "B",
        text: "认清现实：现在这位置本来就靠攒局出活，干脆把每次会控在 20 分钟内开出结果。",
        weights: { influence: -2, stage: -2 }
      },
      {
        label: "C",
        text: "把会拆成“拍板会”和“同步会”，推动组里把同步会全改成每周定时发的书面周报。",
        weights: { influence: -1, stage: -2, payoff: -1 }
      },
      {
        label: "D",
        text: "少去泛泛的对齐会，直接带着做出来的 Demo 或结论约关键人 1 对 1 拍板。",
        weights: { influence: 2, decision: 1, payoff: 2 }
      }
    ]
  },
  {
    id: 7,
    topic: "接盘一个 PPT 很好看的业务",
    prompt: "你刚接手一个连着两个季度不涨的业务，团队周报写得特别漂亮，行业研报也在猛夸这个赛道。入组第一周你最想干嘛？",
    options: [
      {
        label: "A",
        text: "先不看 PPT，直接翻原始工单、用户吐槽和数据库明细，自己当三天真实用户。",
        weights: { influence: 2, stage: 1 }
      },
      {
        label: "B",
        text: "找组里最资深的几个老骨干分别 1 对 1 聊，摸清历史包袱和部门间的真实卡点。",
        weights: { influence: -2, stage: -1 }
      },
      {
        label: "C",
        text: "先不听故事，老老实实把拉新、激活、留存、变现的漏斗全拉一遍，看数据死在哪。",
        weights: { stage: -2, payoff: -2 }
      },
      {
        label: "D",
        text: "约 5 个已经流失的客户和 5 个竞品重度用户深聊，问清大家为啥没选我们。",
        weights: { influence: 2, stage: 2, payoff: 1 }
      }
    ]
  },
  {
    id: 8,
    topic: "脏活累活 vs 热门创新",
    prompt: "组里摆着两类活：一类是大家都抢的“AI 创新/架构升级”，汇报好看但结果难说；另一类是没人愿碰的“数据清洗/历史账单纠错”，脏累但直接管着收入。你更可能怎么选？",
    options: [
      {
        label: "A",
        text: "主动接下这件脏活，没人跟你抢，啃透了反而容易攒下别人抢不走的真本事。",
        weights: { payoff: 2, influence: 2, stage: -1 }
      },
      {
        label: "B",
        text: "先抢新方向，但给自己设 4 周止损线，试不出大潜力就果断撤退不恋战。",
        weights: { stage: 2, decision: 2, payoff: 1 }
      },
      {
        label: "C",
        text: "把脏活拆成标准流程和自动化脚本，省得团队以后每隔俩月又踩同一个坑。",
        weights: { stage: -2, payoff: -2 }
      },
      {
        label: "D",
        text: "先看大老板今年 OKR 盯着哪块，跟着聚光灯走，别做费力不讨好的隐形活。",
        weights: { influence: -2, stage: -1 }
      }
    ]
  },
  {
    id: 9,
    topic: "带得走的安全感",
    prompt: "朋友劝你“别光埋头干活，得攒点离开这儿也能带走的东西”。下面哪种状态最让你心里有底？",
    options: [
      {
        label: "A",
        text: "在大平台升到更高职级、带更大团队，手里握着核心资源和拍板权。",
        weights: { influence: -2, stage: -2, payoff: -1 }
      },
      {
        label: "B",
        text: "哪怕明天离开这家公司，手里也有能直接拿得出手的公开作品、工具或硬手艺。",
        weights: { influence: 2, payoff: 2, stage: 1 }
      },
      {
        label: "C",
        text: "亲手把一个从 0 开始的新业务打成爆款，简历上有一场别人抢不走的硬仗。",
        weights: { stage: 2, payoff: 2 }
      },
      {
        label: "D",
        text: "把核心系统或流程吃得透透的，关键时刻离了你真转不动，稳稳拿高绩效。",
        weights: { stage: -2, payoff: -2, influence: 1 }
      }
    ]
  },
  {
    id: 10,
    topic: "老业务见顶，新趋势刚冒头",
    prompt: "你管着的成熟业务现金流很稳，但增长已经见顶，团队每天都在抠 1% 的微调。这时冒出一个新趋势，两年后可能把现在这套掀翻，但眼下还很糙。你怎么排人手？",
    options: [
      {
        label: "A",
        text: "80% 人力继续守着老业务把体验和成本抠到头，抽 20% 精兵建独立小队去摸新趋势。",
        weights: { influence: -2, decision: -1 }
      },
      {
        label: "B",
        text: "主业务够稳就别乱折腾，先把现在的自动化和稳定性拉满，等新趋势明朗再重兵跟进。",
        weights: { stage: -2, payoff: -2, decision: -2 }
      },
      {
        label: "C",
        text: "把最能打的人抽出来全职扑向新趋势，宁可老业务慢一点，也不能错过下一波大变化。",
        weights: { stage: 2, payoff: 2, decision: 1 }
      },
      {
        label: "D",
        text: "先不立大项目，鼓励大家日常拿新工具自己折腾，谁先做出能落地的样板再给资源。",
        weights: { decision: 2, influence: 2, stage: 1 }
      }
    ]
  },
  {
    id: 11,
    topic: "8 件事只做得完 6 件",
    prompt: "季度过半，手里排了 8 件事：按部就班全做完能稳拿“良好”，但其中只有 1 件事如果成了，能让业务上一个台阶（同时有 50% 概率黄掉）。你怎么排？",
    options: [
      {
        label: "A",
        text: "先把最稳妥的 6 件事保质保量交差，守住基本盘，剩下时间再冲那件大活。",
        weights: { payoff: -2, stage: -2, decision: -1 }
      },
      {
        label: "B",
        text: "主动找老板商量砍掉或推迟 4 件低价值杂活，集中精力赌那件能让业务上台阶的事。",
        weights: { payoff: 2, stage: 2, influence: -1 }
      },
      {
        label: "C",
        text: "先不声张，花一周用最小代价跑出初步证据：有戏就全押，没戏立刻缩回基本盘。",
        weights: { decision: 2, influence: 2, payoff: 1 }
      },
      {
        label: "D",
        text: "把那件大活拆成几个低风险的小版本，每步都能交付，边稳基本盘边往大目标挪。",
        weights: { stage: -1, decision: -1, payoff: -2 }
      }
    ]
  },
  {
    id: 12,
    topic: "明天开复盘会",
    prompt: "你主导的重点项目上线后数据扑街，复盘会定在明天早上。今晚你最想把哪件事准备好？",
    options: [
      {
        label: "A",
        text: "把当初拍脑袋拍错的那个假设摊开讲透，当场定下周改试什么，省得白交学费。",
        weights: { stage: 2, decision: 2, influence: 1 }
      },
      {
        label: "B",
        text: "查清流程里哪一环漏检了，把检查清单和评审卡点补上，保证以后别再掉同一个坑。",
        weights: { stage: -2, decision: -2, payoff: -1 }
      },
      {
        label: "C",
        text: "把大家看到的实际情况和客观原因摆上台面，稳住军心，顺便帮团队把下一步转型的资源要回来。",
        weights: { influence: -2, payoff: -1 }
      },
      {
        label: "D",
        text: "光复盘不够，连夜把一个局部跑通的替代方案做出来带去会上，直接把局势扳回来。",
        weights: { influence: 2, payoff: 2, decision: 1 }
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
    summary: "成熟业务最缺你这种守得住阵地的重装陆军。盘子大了、系统复杂了，你能一眼找出卡在哪，立好规矩、防住大事故；大盘上哪怕提 1% 的效率，算下来也是实打实的大收益。",
    tags: ["守大盘主力", "先看回滚", "步步为营"],
    centroid: { stage: 26, decision: 30, influence: 42, payoff: 32 },
    strengths: [
      "动手前就会把边界情况和后续维护想透，很少在改不回来的决定上翻车。",
      "不爱反复救火，习惯把踩过的坑写成工具和检查清单，帮全组把底线兜住。",
      "越是牵扯人多、链路长的核心业务，交给你越让人踏实。"
    ],
    pitfalls: [
      "把 0→1 当双十一大盘管：产品总共才 12 个用户，你已经把审批流、回滚预案和监控大盘全搭齐了。",
      "行业大方向变的时候，容易因为手头老业务还稳，迟迟不愿往新方向挪步。"
    ],
    readings: [
      { source: "Paul Graham", title: "Do Things That Don't Scale：为什么 0→1 阶段得先放下优雅和复用" },
      { source: "课代表立正", title: "《AI 原生思维》：代码变便宜后，哪些活该从“省着写”改成“先写着试”" },
      { source: "Bezos", title: "单向门与双向门：改得回来的小决定，别按大事故的流程来审" }
    ],
    image: "/assets/workstyle-quiz/heavy-infantry.jpg",
    imageAlt: "戴迷彩头盔、穿迷彩背心、举手喊停并拿着检查清单的红围巾企鹅"
  },
  {
    id: "ocean-fleet",
    name: "远洋海军",
    english: "OCEAN NAVY · 海军探索舰队",
    bestStage: "最适配：0→1 新业务 / AI 试验田",
    bubble: "先上 1% 灰度再说",
    catchphrase: "“先上 1% 灰度试试，不行明天就下掉。”",
    motto: "别开会了，先上线让真实用户骂一顿再说。",
    bestPartner: { id: "heavy-infantry", note: "你负责往前冲开新坑，他负责把后面的大盘和地基守稳。" },
    clashWith: { id: "bastion-keeper", note: "你想三天换一版，他觉得你这代码看着就想重构。" },
    summary: "新业务从 0 起步时，你最如鱼得水。比起在会议室里推演半天，你更愿意花最小成本拼个东西扔出去碰碰壁；杂活能砍就砍，精力只留给最可能出大结果的那一两件事。",
    tags: ["0→1 探路", "先上车再说", "敢砍杂活"],
    centroid: { stage: 74, decision: 72, influence: 48, payoff: 72 },
    strengths: [
      "验证快、止损也快，能用最小代价试出用户到底买不买账。",
      "很会用 AI 做原型，敢把代码当草稿用，想法当天就能变成可试的东西。",
      "没有老包袱，行业冒出新机会时，往往是你最早冲进去吃到红利。"
    ],
    pitfalls: [
      "老在开新坑的路上，等业务真长到 100→1000，回头一看当年写的“临时凑合一下”已经长成了祖传屎山。",
      "老盯着新方向，有时反而忘了手里已经跑顺的业务其实最赚钱。"
    ],
    readings: [
      { source: "Paul Graham", title: "Superlinear Returns：大回报的前提，是在对的方向上持续叠加" },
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
    summary: "你海陆两头都吃得开。一线需要跑多快你心里有数，大公司里怎么要资源、控节奏你也门儿清；把一个粗糙的 0→1 样板带大成正规业务，最适合你来抢滩。",
    tags: ["1→100 爬坡", "两栖通吃", "务实派"],
    centroid: { stage: 56, decision: 64, influence: 32, payoff: 58 },
    strengths: [
      "会看阶段切打法：该快试时不拖泥带水，该守底线时也不糊弄。",
      "在一线听得懂真问题，回公司也能用老板关心的结果和节点把资源要下来。",
      "特别适合在大公司内部带新业务，或者帮草台班子往正规军过渡。"
    ],
    pitfalls: [
      "因为谁的难处都能听懂，最后容易活成全场最累的“夹心饼干”，两边扯皮全压在你一个人身上。",
      "两头都顾着很耗精力，每个阶段最好先认准一头当主线，别事事折中。"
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
    bestStage: "最适配：跨团队复杂协同 / 平台型业务",
    bubble: "两边 KPI 没对齐吧",
    catchphrase: "“别光争技术方案了，两边这季度的目标压根没对齐。”",
    motto: "飞高一点看清各家老板背什么 KPI，比在地上争谁对谁错管用得多。",
    bestPartner: { id: "bastion-keeper", note: "你在高空攒局要资源，他在地面把核心系统守成铁板。" },
    clashWith: { id: "spec-ops", note: "你拉了 8 个人开对齐会，他把会拒了直接丢了个 Demo 进群。" },
    summary: "你习惯拉高视角看整盘棋。很多事卡住，根源其实是大家目标不一致、权责没划清；你擅长先把各方利益捋顺、把航线和配合机制搭起来，让一群人往一处使劲。",
    tags: ["高空视角", "会谈得失", "攒局高手"],
    centroid: { stage: 38, decision: 32, influence: 24, payoff: 54 },
    strengths: [
      "很会做向上沟通和跨团队协调，卡壳时习惯先算得失，不跟人争对错。",
      "在资源分配、风险控盘和多方利益平衡上看得清，适合扛复杂项目的总协调。",
      "会借团队和平台的力，把一个人的想法变成整个组织的产出。"
    ],
    pitfalls: [
      "飞太高、太久没看地面上的原始工单和用户吐槽，容易在漂亮的周报里画出一条“逻辑完美但用户压根不买单”的航线。",
      "待在大平台久了，容易把平台给你的权限当成自己的本事，偶尔得盘盘离开这里还能带走什么。"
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
    summary: "你是职场里的东风快递：平时不爱凑热闹，只盯最值钱的那 10% 关键硬仗。最烦为了开会而开会，习惯直接看代码、翻日志、找用户聊；现在 AI 把写代码和做工具的成本打下来了，你一个人的火力比以前翻了好几倍。",
    tags: ["精准打击", "Demo 说话", "爱啃硬骨头"],
    centroid: { stage: 64, decision: 64, influence: 76, payoff: 66 },
    strengths: [
      "动手极快，别人还在会上争来争去，你往往已经做出能跑的原型或查清了根因。",
      "不嫌脏活累活，反而能从别人躲着走的麻烦事里，挖出真门道。",
      "攒下的都是离开公司也能带走的硬手艺和实打实的作品，不靠大厂光环撑腰。"
    ],
    pitfalls: [
      "干了全组最硬的脏活，但因为懒得写周报和向上同步，年底评绩效时功劳被更会讲故事的人顺走了。",
      "单干太顺手，有时忘了带人或借团队的力；碰到非得十个人合力的硬仗，一个人硬扛容易撞墙。"
    ],
    readings: [
      { source: "Paul Graham", title: "Schlep Blindness：为什么最值钱的机会常藏在没人愿干的麻烦事里" },
      { source: "Paul Graham", title: "Maker's Schedule, Manager's Schedule：守住整块干活的时间，同时留出固定的沟通时段" },
      { source: "课代表立正", title: "《如何找到 10% 高价值工作》：怎么把精力砸在最值钱的那 10% 上" }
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
    summary: "你是平时默默修桥铺路、关键时刻顶得住的手艺人。不掺和办公室政治，也不跟着热点乱跑，习惯扎在一线把核心系统、数据或手艺磨透，靠时间和口碑慢慢拉开差距。",
    tags: ["逢山开路", "不追风口", "稳扎稳打"],
    centroid: { stage: 34, decision: 38, influence: 72, payoff: 32 },
    strengths: [
      "沉得住气，对细节和质量底线抠得很死，有你在，团队心里就稳。",
      "不会被外界的焦虑和表面功夫带偏，做出来的东西经得起时间检验。",
      "在需要长期积累的专业领域里，越干越值钱，别人很难在短时间内追上你。"
    ],
    pitfalls: [
      "手艺太稳，容易在一条慢慢往下走的老曲线上越干越熟练，等抬头看路时发现隔壁已经换赛道了。",
      "埋头守好一亩三分地之余，也得不时抬头看看外面的新变化，别在走下坡路的方向上白费劲。"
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
