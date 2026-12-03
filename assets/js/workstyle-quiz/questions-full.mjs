// Pre-compression full copy variant (v=full) for AB testing
export const QUESTIONS_FULL = [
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
