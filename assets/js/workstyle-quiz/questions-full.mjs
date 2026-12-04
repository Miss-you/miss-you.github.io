// Detailed copy variant (v=full) for AB testing — 1:1 aligned with v2 orthogonal 4D model in data.mjs
// stage:     -守大盘(陆军) / +闯新坑(海军)
// risk:      -先筑防线     / +挥霍试错
// execution: -攒局借力     / +亲自下场
// bet:       -稳盘履约     / +重注 10%
export const QUESTIONS_FULL = [
  {
    id: 1,
    topic: "刚上线只有 12 人",
    prompt: "内部 3 人孵化新产品，上线 30 天日活才 12 人、留存不到 15%，部门只给了一季度观察期。周一早会先干嘛？",
    options: [
      {
        label: "A",
        text: "挨个加这 12 人微信，拉小群跟着用，先做到真有人天天离不了。",
        weights: { stage: 2, execution: 2 },
        tags: ["stage_switcher"]
      },
      {
        label: "B",
        text: "找大业务借波首页曝光，先把用户样本做大，再看哪里能跑出规律。",
        weights: { stage: -2, execution: -2 }
      },
      {
        label: "C",
        text: "自己走完注册到转化全流程，把最卡壳的那一两步先修顺。",
        weights: { stage: -2, execution: 2 }
      },
      {
        label: "D",
        text: "拉上组里人分工，一周约 20 个种子用户深聊，摸清人家到底图啥。",
        weights: { stage: 2, execution: -2 }
      }
    ]
  },
  {
    id: 2,
    topic: "老业务见顶了",
    prompt: "你负责一条 10 人的业务线。老业务赚钱但增速跌破 5%，外面的 AI 新打法虽糙，半年内可能抢老客户。下季度咋排人？",
    options: [
      {
        label: "A",
        text: "8 个人接着保老业务基本盘，抽 2 人先找隔壁组和上级对齐 AI 新方案方向。",
        weights: { stage: -2, execution: -2 },
        tags: ["upward_radar"]
      },
      {
        label: "B",
        text: "挑 3 个强将批独立预算，放权去冲新方向，先免掉他们 KPI。",
        weights: { stage: 2, execution: -2 }
      },
      {
        label: "C",
        text: "老业务放手让小队自己跑，我带俩人蹲一线，4 周搓出个能卖的新样板。",
        weights: { stage: 2, execution: 2 }
      },
      {
        label: "D",
        text: "自己先把老业务最费人的重复活理顺自动化，腾出一半精力。",
        weights: { stage: -2, execution: 2 }
      }
    ]
  },
  {
    id: 3,
    topic: "评审吵了半小时",
    prompt: "新功能方案在 8 人评审会上吵了 40 分钟谁都不服谁。现在用 AI 一小时就能拼出能点的原型，就是做得很糙。你怎么往下推？",
    options: [
      {
        label: "A",
        text: "别急着拼原型，先把权限边界和半年维护账算清再动工。",
        weights: { stage: -2, risk: -2 }
      },
      {
        label: "B",
        text: "别争了，拿 AI 拼两版扔群里点点看，不好用就删掉重来。",
        weights: { stage: 2, risk: 2 },
        tags: ["stage_switcher"]
      },
      {
        label: "C",
        text: "不动老版，先放 1% 小流量跑两天，看真实转化率再决定。",
        weights: { stage: -2, risk: 2 }
      },
      {
        label: "D",
        text: "宁可慢两天，也要先把核心路径和底线定死，先做最小可用版。",
        weights: { stage: 2, risk: -2 }
      }
    ]
  },
  {
    id: 4,
    topic: "发布前发现隐患",
    prompt: "周五下班前 2 小时测出个边界隐患：不碰钱，但有 1% 概率影响体验，改了又怕出新坑，偏偏市场部周一约好了推宣发。你咋定？",
    options: [
      {
        label: "A",
        text: "确认不碰钱就按时上线，我周末守着看，真出事连夜紧急热修。",
        weights: { stage: 2, risk: 2 }
      },
      {
        label: "B",
        text: "跟市场部商量推迟宣发，先只放给内测种子群跑稳再说。",
        weights: { stage: 2, risk: -2 }
      },
      {
        label: "C",
        text: "宁可延期 3 天，先把兜底预案和紧急回退补齐再发，挨骂认了。",
        weights: { stage: -2, risk: -2 },
        tags: ["stage_switcher"]
      },
      {
        label: "D",
        text: "老用户照常放量不延期，周末盯着监控大盘边跑边改。",
        weights: { stage: -2, risk: 2 }
      }
    ]
  },
  {
    id: 5,
    topic: "脏活 vs 热门新坑",
    prompt: "年中调岗二选一：一边是全公司抢破头的 AI 新项目，曝光高但还没找到赚钱路子；另一边是没人愿碰、但离营收很近的老账单烂摊子。你选？",
    options: [
      {
        label: "A",
        text: "去老账单组，专啃最难的几笔大额漏损窟窿，拿追回的真钱谈筹码。",
        weights: { stage: -2, bet: 2 }
      },
      {
        label: "B",
        text: "进 AI 新项目，认领里头指标清楚、落地稳当的基础模块。",
        weights: { stage: 2, bet: -2 }
      },
      {
        label: "C",
        text: "去老账单组接日常对账和客诉巡检，把错账率稳稳压在红线以下。",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "D",
        text: "去 AI 组抢最核心的产品位，押一个月看能不能跑出大数。",
        weights: { stage: 2, bet: 2 }
      }
    ]
  },
  {
    id: 6,
    topic: "未来三年的底气",
    prompt: "职场干了几年，如果接下来只能优先攒一样硬东西，让未来三年的自己心里有底，你最想手里握着啥？",
    options: [
      {
        label: "A",
        text: "在大厂履历里带过两回高曝光的新业务落地，背书够硬。",
        weights: { stage: 2, bet: -2 },
        tags: ["upward_radar"]
      },
      {
        label: "B",
        text: "把最赚钱的核心业务吃透，离了你转不动，靠靠谱口碑稳步往上升。",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "C",
        text: "就算前面可能踩坑，也想亲手做出个能收钱的新产品。",
        weights: { stage: 2, bet: 2 }
      },
      {
        label: "D",
        text: "在成熟业务里啃下最难一关，做出全行业都认的硬作品。",
        weights: { stage: -2, bet: 2 }
      }
    ]
  },
  {
    id: 7,
    topic: "隔壁组卡排期",
    prompt: "你写了份跨组核心流程改造方案，隔壁组长说这季度排期满了、怕动老流程背锅，当场否了。可两周后就要上线，咋收场？",
    options: [
      {
        label: "A",
        text: "这期先走老流程顶上，帮对方算清半年维护账，约好下季度再改。",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "B",
        text: "不指望对方排期了，自己这边先用土办法兜一层，今晚把事跑通。",
        weights: { execution: 2, risk: 2 }
      },
      {
        label: "C",
        text: "帮对方算清这季度能分到的业务功劳，先拿最小改动方案本周快上。",
        weights: { execution: -2, risk: 2 }
      },
      {
        label: "D",
        text: "自己把对方业务流程和历史坑摸透，带着零风险预案再找他重提。",
        weights: { execution: 2, risk: -2 }
      }
    ]
  },
  {
    id: 8,
    topic: "明早开复盘会",
    prompt: "团队憋了两个月的重点项目上线首周，核心业务数据腰斩，明早 9 点大老板亲自开复盘会。今晚你先准备啥？",
    options: [
      {
        label: "A",
        text: "不听转述，自己翻完原始数据和用户差评，把根因查透写进复盘。",
        weights: { execution: 2, risk: -2 }
      },
      {
        label: "B",
        text: "先找老板和合作方通气，聊出下周两个新试法，明早当场敲定。",
        weights: { execution: -2, risk: 2 },
        tags: ["upward_radar"]
      },
      {
        label: "C",
        text: "今晚拉产品、运营和研发碰一小时，把上线前漏掉的验证关口补齐。",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "D",
        text: "今晚自己挑最差的一条链路改出新版，明早带去会上，散会就测。",
        weights: { execution: 2, risk: 2 }
      }
    ]
  },
  {
    id: 9,
    topic: "日历被会切碎",
    prompt: "这周日历被各种半小时的进度会、拉齐会切得稀碎，想找连续两小时安静干活或想事几乎没戏。下周你想怎么改？",
    options: [
      {
        label: "A",
        text: "进度同步全改成群里发文档，日历上只留要人手、分预算和拍板的会。",
        weights: { execution: -2, bet: 2 },
        tags: ["stage_switcher"]
      },
      {
        label: "B",
        text: "上午锁死免打扰干核心活，下午两点后再集中开会、顺便把杂活清掉。",
        weights: { execution: 2, bet: -2 }
      },
      {
        label: "C",
        text: "推掉八成虚会，攒时间做出能试的样板，找关键拍板人一次定下来。",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "D",
        text: "会不推但卡死 20 分钟，把每件要配合的事挨个定掉，谁也别落空。",
        weights: { execution: -2, bet: -2 }
      }
    ]
  },
  {
    id: 10,
    topic: "接盘漂亮周报",
    prompt: "你新接手一个半年没涨的业务，翻看前任留下的周报和 PPT，每周都是“环比上涨、全部达标”。上任第一周，你先干嘛？",
    options: [
      {
        label: "A",
        text: "先找几个老员工和上级私聊摸清背景，摸准风向之前先别乱动排期。",
        weights: { execution: -2, bet: -2 },
        tags: ["upward_radar"]
      },
      {
        label: "B",
        text: "合上周报先当三天用户，再翻翻 200 条差评，挑最劝退的那一块重做。",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "C",
        text: "拉老板拿真实留存对账，砍掉凑周报的虚活，全组只留一条主线。",
        weights: { execution: -2, bet: 2 }
      },
      {
        label: "D",
        text: "自己拉原始明细表重算核心指标，先把报喜不报忧的统计改过来。",
        weights: { execution: 2, bet: -2 }
      }
    ]
  },
  {
    id: 11,
    topic: "老板催着加人",
    prompt: "大老板亲自点名的新方向跑了 6 周，次月留存只有 8%，可老板看汇报觉得声势挺大，还在催着往里加人。你怎么选？",
    options: [
      {
        label: "A",
        text: "主线照常推进保交付，自己抽两成精力在边缘快试两版新切口。",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "B",
        text: "拿 8% 留存建议画死止损线，把预算集中押到另一条更有把握的新主线。",
        weights: { risk: -2, bet: 2 }
      },
      {
        label: "C",
        text: "先按老板定好的排期把卡点补齐、把里程碑交上去，不贸然唱反调。",
        weights: { risk: -2, bet: -2 },
        tags: ["upward_radar", "upward_anchor"]
      },
      {
        label: "D",
        text: "拿留存数据跟老板摊牌，趁预算还在，并行试三个完全不同的新方向。",
        weights: { risk: 2, bet: 2 }
      }
    ]
  },
  {
    id: 12,
    topic: "8 件事怎么排",
    prompt: "这季度排期塞了 8 件事：7 件常规活做完稳拿良好，另 1 件难活一半概率黄，成了能升一级。你咋排？",
    options: [
      {
        label: "A",
        text: "先把稳当的 7 件常规活交完保绩效，真有富余时间再碰那件难的。",
        weights: { risk: -2, bet: -2 }
      },
      {
        label: "B",
        text: "找老板砍掉一半常规活，就算赌输绩效垫底，也要先用一周搭原型试这件。",
        weights: { risk: 2, bet: 2 }
      },
      {
        label: "C",
        text: "7 件常规活全保住，同时挤出边角时间，把难活拆成小改动快速试水。",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "D",
        text: "先把那件难活翻车怎么收场算明白，兜得住再砍掉杂活，只干这一件。",
        weights: { risk: -2, bet: 2 },
        tags: ["stage_switcher", "switcher_anchor"]
      }
    ]
  }
];
