// Detailed copy variant (v=full) for AB testing — 1:1 aligned with v2 orthogonal 4D model in data.mjs
// stage:     -守大盘(陆军) / +闯新坑(海军)
// risk:      -先筑防线     / +挥霍试错
// execution: -攒局借力     / +亲自下场
// bet:       -稳盘履约     / +重注 10%
export const QUESTIONS_FULL = [
  {
    id: 1,
    topic: "刚上线只有 12 人",
    prompt: "新产品上线满 30 天，日活只有 12 人、7 日留存不到 15%，团队共 3 个人，账上还能撑 5 个月。下周一晨会你拍板先干嘛？",
    options: [
      {
        label: "A",
        text: "挨个加这 12 人的微信，拉 1 对 1 小群手工替他们改需求，先做到有人离不开。",
        weights: { stage: 2, execution: 2 }
      },
      {
        label: "B",
        text: "找公司成熟大业务的负责人换首页弹窗入口，先导 5000 个新用户进来把盘子跑热。",
        weights: { stage: -2, execution: -2 }
      },
      {
        label: "C",
        text: "自己拉 SQL 查完整注册到激活漏斗，把流失率超过 60% 的注册步骤亲自修顺。",
        weights: { stage: -2, execution: 2 }
      },
      {
        label: "D",
        text: "拉上运营和设计分工，一周内连约 20 位目标用户做深访，一起对齐核心痛点。",
        weights: { stage: 2, execution: -2 }
      }
    ]
  },
  {
    id: 2,
    topic: "老业务见顶了",
    prompt: "你带 10 人团队。老业务年营收稳但增速跌破 5%，隔壁冒出的 AI 新打法还很糙但半年内可能抢走老客户。下季度人手怎么排？",
    options: [
      {
        label: "A",
        text: "8 个人稳守老盘保营收，抽 2 人联合兄弟团队先做半年期 AI 转型路线图对齐。",
        weights: { stage: -2, execution: -2 }
      },
      {
        label: "B",
        text: "挑最能打的 3 名骨干单拎出来，给独立预算和 KPI 豁免，放权他们去冲 AI 新方向。",
        weights: { stage: 2, execution: -2 }
      },
      {
        label: "C",
        text: "老盘交给副手管，自己带 2 个人直接在一线写代码，4 周内搓出一个能卖的 AI 新产品。",
        weights: { stage: 2, execution: 2 }
      },
      {
        label: "D",
        text: "自己先扎进老系统，花三周把高频手工维护写成自动化脚本，把老盘人力压掉一半再说。",
        weights: { stage: -2, execution: 2 }
      }
    ]
  },
  {
    id: 3,
    topic: "评审吵了半小时",
    prompt: "新交互方案在 8 人评审会上吵了 40 分钟谁也不服谁；现在用 AI 工具一小时就能拼出可点原型，但代码质量很糙。你怎么推？",
    options: [
      {
        label: "A",
        text: "暂停争论，先把接口复用边界、权限模型和未来半年维护成本写进设计文档再动工。",
        weights: { stage: -2, risk: -2 }
      },
      {
        label: "B",
        text: "散会，让 AI 一小时拼出两套完整原型扔进体验群，测完不顺手整套代码直接删掉重来。",
        weights: { stage: 2, risk: 2 }
      },
      {
        label: "C",
        text: "不动底层老架构，直接挂个 Feature Flag 开 1% 线上流量跑 48 小时，看转化率定方案。",
        weights: { stage: -2, risk: 2 }
      },
      {
        label: "D",
        text: "砍掉争议枝节，宁可排期慢两天也要先把 0→1 最核心的路径和崩溃底线定死，只做最小可用版。",
        weights: { stage: 2, risk: -2 }
      }
    ]
  },
  {
    id: 4,
    topic: "发布前发现隐患",
    prompt: "周五下午 5 点，重点版本发布前 2 小时测出边界隐患：不改有 1% 概率报错，临时改又怕带出新 Bug，且市场部已约好周一宣发。你怎么定？",
    options: [
      {
        label: "A",
        text: "确认不碰资金和核心数据后按时全量上线，守着监控，真报错了半小时内热修顶上。",
        weights: { stage: 2, risk: 2 }
      },
      {
        label: "B",
        text: "把有隐患的模块隔离掉，只发新功能最安全的一小块切口给种子用户，旧链路彻底不动。",
        weights: { stage: 2, risk: -2 }
      },
      {
        label: "C",
        text: "果断通知延期 3 天，把自动化单测、降级开关和一键回滚预案全补齐再发，宁可挨骂不炸盘。",
        weights: { stage: -2, risk: -2 }
      },
      {
        label: "D",
        text: "不延期也不全量，先对 5% 存量用户放灰度，盯着大盘实时错误率边跑边修。",
        weights: { stage: -2, risk: 2 }
      }
    ]
  },
  {
    id: 5,
    topic: "脏活 vs 热门新坑",
    prompt: "年中调岗两个机会二选一：一边是全公司抢破头、曝光很高但商业模式未知的 AI 新项目；一边是没人愿碰、脏乱差但每年管着 2 亿流水漏损的账单纠错。你选？",
    options: [
      {
        label: "A",
        text: "主动去啃账单纠错，专门打下这块没人抢的硬骨头，把追回的真金白银做成独家战绩。",
        weights: { stage: -2, bet: 2 }
      },
      {
        label: "B",
        text: "去 AI 新项目，但先认领数据管线或评测底座这类稳妥基础模块，保证每季度稳步交付。",
        weights: { stage: 2, bet: -2 }
      },
      {
        label: "C",
        text: "接账单纠错，按部就班把对账规则和监控脚本补齐，先把公司 2 亿流水的基本盘守稳。",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "D",
        text: "直接冲 AI 新坑最核心的 0→1 产品位，给自己定死四周验证止损线，搏一把十倍回报。",
        weights: { stage: 2, bet: 2 }
      }
    ]
  },
  {
    id: 6,
    topic: "未来三年的底气",
    prompt: "AI 变化这么快，简历越来越不好使。如果只能优先攒一样东西，让未来三年的自己更有底气，你最看重手里握着啥？",
    options: [
      {
        label: "A",
        text: "在大平台里稳扎稳打，攒下两段从 0→1 到 1→100 完整落地的新业务带队履历。",
        weights: { stage: 2, bet: -2 }
      },
      {
        label: "B",
        text: "吃透公司最赚钱的核心大系统，关键时刻离了你转不动，靠口碑稳步往上升。",
        weights: { stage: -2, bet: -2 }
      },
      {
        label: "C",
        text: "不管在公司内还是外面，亲手把一个从 0 开始的新产品打成能赚钱、能公开讲的代表作。",
        weights: { stage: 2, bet: 2 }
      },
      {
        label: "D",
        text: "在成熟大盘里啃下行业公认最难的一关，并把方法论或开源工具沉淀成离开平台也能带走的资产。",
        weights: { stage: -2, bet: 2 }
      }
    ]
  },
  {
    id: 7,
    topic: "隔壁组卡排期",
    prompt: "你写了一份更优雅的跨组接口重构方案，但隔壁组负责人说本季度排期已满、怕动老接口出事故，直接否了。项目两周后就要上线，你怎么收场？",
    options: [
      {
        label: "A",
        text: "不跟对方争架构谁对谁错，拉张表算清不重构未来半年的故障和排期账，约好下季度一起动。",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "B",
        text: "不指望对方排期了，自己组在边缘包一层临时适配代码，今晚就把业务跑通，债以后再还。",
        weights: { execution: 2, risk: 2 }
      },
      {
        label: "C",
        text: "帮对方算清这季度配合能分到的业务功劳，先用最小侵入的灰度方案本周快速上线。",
        weights: { execution: -2, risk: 2 }
      },
      {
        label: "D",
        text: "自己直接拉对方仓库啃完源码，把所有兼容边界和回滚测试写进完整方案，让人挑不出毛病再提。",
        weights: { execution: 2, risk: -2 }
      }
    ]
  },
  {
    id: 8,
    topic: "明早开复盘会",
    prompt: "团队忙了两个月的重点项目上线首周数据腰斩，还出了两次线上告警，明早 9 点大老板主持复盘会。今晚你最优先准备啥？",
    options: [
      {
        label: "A",
        text: "不听转述，自己把这两天的报错日志和用户行为漏斗从头翻一遍，查清真实根因写进复盘。",
        weights: { execution: 2, risk: -2 }
      },
      {
        label: "B",
        text: "先跟老板和合作方私下通气稳住预期，把最核心的 2 个新假设聊透，明早当场敲定下周新试法。",
        weights: { execution: -2, risk: 2 }
      },
      {
        label: "C",
        text: "今晚拉研发、测试和运维碰一小时，把漏检环节全扒出来，明早带着新版上线关口清单参会。",
        weights: { execution: -2, risk: -2 }
      },
      {
        label: "D",
        text: "与其空口复盘，不如连夜自己用 AI 搓出一版极简替代原型，明早直接投屏演示、下午就拿去测。",
        weights: { execution: 2, risk: 2 }
      }
    ]
  },
  {
    id: 9,
    topic: "日历被会切碎",
    prompt: "这周你的日历被各种 30 分钟进度同步会、跨组对齐会切得稀碎，连续 2 小时写代码或深度思考的时间几乎归零。下周你会怎么改？",
    options: [
      {
        label: "A",
        text: "把所有纯进度同步会改成异步文档，只保留能决定人手、预算和大方向的关键拍板会。",
        weights: { execution: -2, bet: 2 }
      },
      {
        label: "B",
        text: "日历上午永久锁死免打扰专心干核心活，下午 2 点到 5 点集中开会和把所有杂事清干净。",
        weights: { execution: 2, bet: -2 }
      },
      {
        label: "C",
        text: "直接拒掉 80% 没结论的对齐会，把省下的时间拿来做可运行 Demo，直接找关键决策人拍板。",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "D",
        text: "接受自己靠攒局出活的现实，不轻易拒会，但定死议程把每场会压到 20 分钟，保证件件对齐。",
        weights: { execution: -2, bet: -2 }
      }
    ]
  },
  {
    id: 10,
    topic: "接盘漂亮周报",
    prompt: "你新接手一个半年没涨的业务，可前任交接的周报和 PPT 每周都是“环比增长、圆满交付”。上任第一周，你最先动手干嘛？",
    options: [
      {
        label: "A",
        text: "先找 5 位老骨干 1 对 1 私聊摸清历史卡点，不急着大动干戈，先把手里现有的排期和交付稳住。",
        weights: { execution: -2, bet: -2 }
      },
      {
        label: "B",
        text: "直接合上漂亮周报，自己注册当三天真实用户，从 200 条差评里揪出最致命短板直接重做。",
        weights: { execution: 2, bet: 2 }
      },
      {
        label: "C",
        text: "拉上老板和核心骨干直接拿真实留存对账，当场砍掉只为了写周报的虚活，全组只留一条主线。",
        weights: { execution: -2, bet: 2 }
      },
      {
        label: "D",
        text: "自己直接查底层数仓把核心指标重跑一遍，把周报里的统计口径漏洞先补齐，确保以后数据真。",
        weights: { execution: 2, bet: -2 }
      }
    ]
  },
  {
    id: 11,
    topic: "老板紧盯的新项目",
    prompt: "大老板亲自点名的新项目上线 6 周，真实次月留存只有 8%，但拉新和点击数据还能把周报凑得挺好看。离季度汇报还有 3 周，你怎么选？",
    options: [
      {
        label: "A",
        text: "不正面硬顶老板，先按原定主线保住季度交差，同时抽 20% 精力快速上两版小改动试探用户。",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "B",
        text: "不再往无底洞砸资源，直接拿 8% 真实留存定死止损线，把人手全压回最稳的核心大盘方向。",
        weights: { risk: -2, bet: 2 }
      },
      {
        label: "C",
        text: "不粉饰数据，如实向老板同步现状，按原排期稳扎稳打把最明显的体验短板逐项补齐。",
        weights: { risk: -2, bet: -2 }
      },
      {
        label: "D",
        text: "直接拿真实留存摊牌承认旧思路不成立，趁还有预算，申请三周窗口并行试 3 个全新切口。",
        weights: { risk: 2, bet: 2 }
      }
    ]
  },
  {
    id: 12,
    topic: "8 件事怎么排",
    prompt: "本季度排期里有 8 件事：7 件稳妥常规需求全做完稳拿绩效良好，另 1 件高难度大活有 50% 概率失败，但做成了能直接上大台阶。你怎么排？",
    options: [
      {
        label: "A",
        text: "先按排期保质交完 6 件稳妥常规活，把绩效底盘锁死，剩下的时间再去冲那 1 件大活。",
        weights: { risk: -2, bet: -2 }
      },
      {
        label: "B",
        text: "主动找老板协商砍掉一半低价值杂活，先用一周最小代价做原型试水那件大活，有戏就全押。",
        weights: { risk: 2, bet: 2 }
      },
      {
        label: "C",
        text: "不急着砍掉常规活，把那件大活拆成 3 个小步灰度试验，一边按时交稳妥活、一边低成本试探。",
        weights: { risk: 2, bet: -2 }
      },
      {
        label: "D",
        text: "先把那 1 件大活的成败边界和退路算透，确认兜得住后，再砍掉低价值杂活把这件事彻底做透。",
        weights: { risk: -2, bet: 2 }
      }
    ]
  }
];
