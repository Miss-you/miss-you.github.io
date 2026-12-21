---
title: "AI 把活做快了，公司就该裁人吗？"
slug: ai-efficiency-and-headcount
date: 2026-12-21
lastmod: 2026-12-21
lang: zh
topic: "AI 协作"
summary: "Pure Global 从积压五六十个项目，到反过来愁客户不够。交付快了，为什么还是算不出该裁多少人？"
description: "Pure Global 从积压五六十个项目，到反过来愁客户不够。交付快了，为什么还是算不出该裁多少人？"
tags: [AI 协作, 裁员, 团队管理, 工时, 报价]
draft: false
---

<link rel="stylesheet" href="workload.css">
<script defer src="workload.js"></script>

陈然写过自家 Pure Global 的变化，这家公司帮医疗器械企业做各国注册。过去曾有五六十个项目排队，用 AI 重做流程后手里没项目可做，反倒开始愁客户不够<a class="work-ref" href="https://ranchen.org/content/20261023-rancheng-article-product-and-media-company" title="AI 时代创业，既要做产品公司，也要做媒体公司" aria-label="P020 AI 时代创业，既要做产品公司，也要做媒体公司">P020</a>。

我先想到一种可能，就算新签单没少，不计取消，**只要完工比新签多，积压也会减少**。原文没列同期新签、完成和取消的数量，所以看不出需求是不是少了。

陈然说，Pure Global 早就用产品找客户了。他们把一部分原本按年收费的软件源码免费给了客户，还开放了部分数据库。后来孵化的 VayoMed，也在帮自己和别的生命科学企业做增长<a class="work-ref" href="https://ranchen.org/content/20261023-rancheng-article-product-and-media-company" title="AI 时代创业，既要做产品公司，也要做媒体公司" aria-label="P020 AI 时代创业，既要做产品公司，也要做媒体公司">P020</a>。

## 九成到底在算谁

在一场匿名交流中，有人针对部分中型公司提议，如果想继续做下去，就要做好减掉九成人的准备，不减人就很难转型。这段提议没有写明期限，也没说按整个公司算还是按一条业务算<a class="work-ref" id="cite-a0054" href="./#a0054" aria-label="查看匿名摘要 A0054">A0054</a>。

陈然在署名文章里建议给一条业务另组小队，设想让 6 人或 2 人去重做原来 60 人的工作<a class="work-ref" href="https://ranchen.org/content/20260819-rancheng-article-happy-ai-transformation" title="Happy AI Transformation" aria-label="P052 Happy AI Transformation">P052</a>。

陈然有两篇文章回忆的是同一次调整。2025 年，Pure Global 国内研发团队从高峰时的二十来人缩到基本只剩一两人<a class="work-ref" href="https://ranchen.org/content/20261028-rancheng-article-ai-transformation-layoff-window" title="2026，企业最后的裁员窗口" aria-label="P018 2026，企业最后的裁员窗口">P018</a><a class="work-ref" href="https://ranchen.org/content/20261124-ranchen-article-stop-romanticizing-ai-transformation" title="我旗帜鲜明地反对一切浪漫化 AI 转型的表达" aria-label="P008 我旗帜鲜明地反对一切浪漫化 AI 转型的表达">P008</a>。全公司实际解雇了多少人，文章里没说。

2026 年 7 月发文时，陈然反对由 AI 成本下降直接推算所有公司在 2027 年都要少掉九成人<a class="work-ref" href="https://ranchen.org/content/20260701-rancheng-article-company-does-not-need-you" title="你不喜欢公司，公司也不需要你" aria-label="P060 你不喜欢公司，公司也不需要你">P060</a>。8 月他又提醒，减人前得先看复杂难单能不能正常处理，现实里更常见的是空岗不补、抽调和旧岗位自然缩小<a class="work-ref" href="https://ranchen.org/content/20260819-rancheng-article-happy-ai-transformation" title="Happy AI Transformation" aria-label="P052 Happy AI Transformation">P052</a>。

2026 年 10 月，陈然在文章里明确主张大裁员。他担心新对手的成本可能只有老公司的 1%，也估计到 2027 年再减人，阻力会更大<a class="work-ref" href="https://ranchen.org/content/20261028-rancheng-article-ai-transformation-layoff-window" title="2026，企业最后的裁员窗口" aria-label="P018 2026，企业最后的裁员窗口">P018</a>。他的建议是让旧业务维持交付和现金流，另外组个小队重做一条业务，把省下的钱和精力投到自己的获客渠道上<a class="work-ref" href="https://ranchen.org/content/20261028-rancheng-article-ai-transformation-layoff-window" title="2026，企业最后的裁员窗口" aria-label="P018 2026，企业最后的裁员窗口">P018</a><a class="work-ref" href="https://ranchen.org/content/20260704-rancheng-article-ai-transformation-will-fail-like-coal-boss-internet" title="企业的 AI 转型都会失败，就像煤老板做不了互联网" aria-label="P059 企业的 AI 转型都会失败，就像煤老板做不了互联网">P059</a>。

## 算一笔工时账

假设一批订单原来要花 100 工时，其中 30 工时的环节快到原来的十倍，降到 3 工时，剩下 70 工时不变。在同等质量下，做完这批单子要 73 工时，整体少了 27%，如果订单量翻倍且结构不变，总工时会涨到 146。这么算下来，工时少了多少，不能直接当作裁员比例。

<section id="workload" aria-labelledby="workload-title" hidden>
  <div class="hours-heading">
    <strong id="workload-title">订单量变了，还能省多少时间？</strong>
    <button id="hours-reset" type="button">复位</button>
  </div>
  <p>假设原来这批订单共需 100 工时。订单难度、交付质量、每单其余环节的工时不变，暂不计新增复核与返工。</p>
  <div class="hours-control">
    <label for="hours-share">可以提速的工时占比</label>
    <output id="hours-share-value" for="hours-share">30%</output>
    <input type="range" id="hours-share" min="0" max="100" step="5" value="30">
  </div>
  <div class="hours-control">
    <label for="hours-speed">该环节的速度</label>
    <output id="hours-speed-value" for="hours-speed">10 倍</output>
    <input type="range" id="hours-speed" min="1" max="20" step="1" value="10">
  </div>
  <div class="hours-control">
    <label for="hours-volume">订单量相对原来</label>
    <output id="hours-volume-value" for="hours-volume">100%</output>
    <input type="range" id="hours-volume" min="50" max="200" step="5" value="100">
  </div>
  <div class="hours-results" aria-hidden="true">
    <span>原来</span><div><i id="hours-before"></i></div><b>100</b>
    <span>现在</span><div><i id="hours-after"></i></div><b id="hours-total">73</b>
  </div>
  <div id="hours-answer" role="status"></div>
  <small id="hours-arithmetic"></small>
</section>

省出来的零散工时，未必刚好凑成一个岗位。讨论里有人提醒，得看有没有持续的工作量<a class="work-ref" id="cite-b0439" href="./#b0439" aria-label="查看匿名摘要 B0439">B0439</a>。另一条匿名案例里提到，公司减人时各部门争来争去，过了一阵又有部门提出要招人<a class="work-ref" id="cite-d235" href="./#d235" aria-label="查看匿名摘要 D235">D235</a>。

**如果同样一批人能多接有利润的单子，交付质量和客户体验也没掉，到底在什么情况下裁人还比留人更划算？**

## 换到一笔报价上看

陈然回忆，撤掉只管传话的岗位后，工程师直接和客户聊了两周，才发现不少需求是自己想出来的<a class="work-ref" href="https://ranchen.org/content/20261027-rancheng-article-how-ai-reconstructs-silicon-valley" title="AI 如何重构硅谷：复盘我 2025 年 6 月在一场 CEO Club 上的分享" aria-label="P019 AI 如何重构硅谷：复盘我 2025 年 6 月在一场 CEO Club 上的分享">P019</a>。

在 Pure Global 简化报价规则的同时，他们也改了价格，陈然提议把改规则和改价的权力和责任交给同一个人<a class="work-ref" href="https://ranchen.org/content/20261022-rancheng-article-ai-coding-what-matters" title="什么重要，什么不重要：AI Coding 落地里的 Intellectual Honesty" aria-label="P021 什么重要，什么不重要：AI Coding 落地里的 Intellectual Honesty">P021</a>。

以前报价和项目评估有时能拖上几天甚至几周。重做以后，有些评估一两分钟就能做完<a class="work-ref" href="https://ranchen.org/content/20260819-rancheng-article-happy-ai-transformation" title="Happy AI Transformation" aria-label="P052 Happy AI Transformation">P052</a>。不过客户确认一笔报价要等多久，省下的工时里有多少算模型的功劳，光靠这两个时间看不出来。

碰到跨国注册的例外情况，还是得由专家来判断。陈然说这套模式还在验证<a class="work-ref" href="https://ranchen.org/content/20260814-ranchen-article-ai-native-distributor-playbook" title="THE AI Native Distributor Playbook" aria-label="P053 THE AI Native Distributor Playbook">P053</a>，他也写过换系统那段时间熬夜，交付出了问题，还得向老客户道歉<a class="work-ref" href="https://ranchen.org/content/20261124-ranchen-article-stop-romanticizing-ai-transformation" title="我旗帜鲜明地反对一切浪漫化 AI 转型的表达" aria-label="P008 我旗帜鲜明地反对一切浪漫化 AI 转型的表达">P008</a>。

陈然分析，员工会担心交出多年经验后，出事的风险还得自己扛。他主张在内部授权并分账，但没说明 Pure Global 的具体配比<a class="work-ref" href="https://ranchen.org/content/20260701-rancheng-article-company-does-not-need-you" title="你不喜欢公司，公司也不需要你" aria-label="P060 你不喜欢公司，公司也不需要你">P060</a><a class="work-ref" href="https://ranchen.org/content/20260711-rancheng-article-ai-killed-my-tolerance-for-stupidity" title="AI 杀死了我容忍弱智的能力" aria-label="P058 AI 杀死了我容忍弱智的能力">P058</a>。

## 广告和充值是两种钱

陈然做的考试站 Open Exam Prep 靠广告有收入<a class="work-ref" href="https://ranchen.org/content/20260622-rancheng-article-ai-will-always-find-way-to-make-you-happy" title="AI 会永远找到方法让你开心" aria-label="P061 AI 会永远找到方法让你开心">P061</a>。他也试过让用户充值，不过半年下来，用户充值总额还不到 100 美元<a class="work-ref" href="https://ranchen.org/content/20261002-rancheng-article-content-site-ad-revenue" title="做内容站，赚广告钱：我的被动收入打法" aria-label="P028 做内容站，赚广告钱：我的被动收入打法">P028</a>，这里面不算广告收入。

这个站点的选题来自他自己考过很多门考试，免费加广告的做法借鉴了他在 Tubi 的工作经历<a class="work-ref" href="https://ranchen.org/content/20261014-zhihu-answer-2094036866819436701" title="2026 年，为什么 OPC（一人公司）不再是口号，普通人又该如何抓住这波红利？" aria-label="P024 2026 年，为什么 OPC（一人公司）不再是口号，普通人又该如何抓住这波红利？">P024</a>。他建议有工作的人先做好本职，再自己找客户交付一次，看看扣掉成本还剩多少，有没有复购<a class="work-ref" href="https://ranchen.org/content/20260610-rancheng-article-dont-study-upgrades-on-titanic" title="请不要在泰坦尼克上研究如何升舱" aria-label="P066 请不要在泰坦尼克上研究如何升舱">P066</a>。

## 我会怎么试

如果让我自己试，我会挑一批报价单，把同类的普通单和有例外的难单分开，在不改其他条件的前提下，各自按三种做法来比。

- 第一组按旧规则人工报价，记下耗时、返工和错误。
- 第二组手工按简化规则报价，拿来和第一组比，只改规则，不动分工。
- 第三组在第二组的基础上加上 AI，看工时和错误有没有变化。

记录数据时，把客户等到最终确认的时间和员工实际投入的工时分成两列记。

凡是中间出错、需要其他人回头补活的时间，也要一并算进总工时里。只要错单变多，或者只是把原本的活转给了专家去处理，就立刻停下来排查原因。

想问问同行，带定制条款的报价跑到哪一步，还得由人来拍板？

## 陈然这几年怎么谈用人

下表按文章发表时间排列，文中回忆事件的发生时间可能早于发表日期。

<div id="work-timeline" class="work-timeline">

| 时间 | 记录 | 变化 | 来源 |
| --- | --- | --- | --- |
| 2022.12 | 标准化让小团队交付同等结果 | 小公司可凭更低人力成本参与竞争 | <a href="https://ranchen.org/content/20221231-zhihu-article-594137486" title="2022 还可以吧" aria-label="P250 2022 还可以吧">P250</a> |
| 2025.02 | 给 CTO 的沟通建议侧重培训与安抚 | 强调工具帮员工释放创造力 | <a href="https://ranchen.org/content/20250209-zhihu-article-22648574991" title="AI时代下CTO角色的演变与挑战" aria-label="P139 AI时代下CTO角色的演变与挑战">P139</a> |
| 2025.05 | 陈然谈微软裁员 | 他认为算力投入挤压人力预算 | <a href="https://ranchen.org/content/20250515-zhihu-answer-1906529898702573926" title="微软宣布全球裁员 6000 人，为 2023 年以来最大规模，为什么此时裁员？会对微软带来哪些影响？" aria-label="P108 微软宣布全球裁员 6000 人，为 2023 年以来最大规模，为什么此时裁员？会对微软带来哪些影响？">P108</a> |
| 2025.08 | 认为企业二次创业重于局部优化 | 提出流程、薪酬和分工都要重写 | <a href="https://ranchen.org/content/20250813-zhihu-article-1939324389721105458" title="在AI浪潮下，还在琢磨如何提升20%人效？醒醒吧，这根本不是问题的关键" aria-label="P096 在AI浪潮下，还在琢磨如何提升20%人效？醒醒吧，这根本不是问题的关键">P096</a> |
| 2025.09 | 谈在内部培养合伙人 | 主张重做业务时优先引进新人 | <a href="https://ranchen.org/content/20250901-zhihu-article-1946082346362213602" title="AI时代的终局：「全职员工」的消逝与「合伙人」及「小时工」的崛起" aria-label="P093 AI时代的终局：「全职员工」的消逝与「合伙人」及「小时工」的崛起">P093</a> <a href="https://ranchen.org/content/20250902-zhihu-article-1946469922453582720" title="AI革命的真正入场券：放弃“培训员工”，让“新合伙人”二次创业" aria-label="P092 AI革命的真正入场券：放弃“培训员工”，让“新合伙人”二次创业">P092</a> |
| 2026.06 | 核查局部提速能否改善收入或成本 | 认为相信十倍提效就要面对重构和减人 | <a href="https://ranchen.org/content/20260603-rancheng-article-ai-efficiency-is-boring" title="AI 提效已索然无味，下半场是什么？" aria-label="P069 AI 提效已索然无味，下半场是什么？">P069</a> <a href="https://ranchen.org/content/20260610-rancheng-article-dont-study-upgrades-on-titanic" title="请不要在泰坦尼克上研究如何升舱" aria-label="P066 请不要在泰坦尼克上研究如何升舱">P066</a> |
| 2026.07 | 反对推算所有公司明年都少九成人 | 主张旧业务保交付、另组小队重做 | <a href="https://ranchen.org/content/20260701-rancheng-article-company-does-not-need-you" title="你不喜欢公司，公司也不需要你" aria-label="P060 你不喜欢公司，公司也不需要你">P060</a> <a href="https://ranchen.org/content/20260704-rancheng-article-ai-transformation-will-fail-like-coal-boss-internet" title="企业的 AI 转型都会失败，就像煤老板做不了互联网" aria-label="P059 企业的 AI 转型都会失败，就像煤老板做不了互联网">P059</a> |
| 2026.08 | 提出一条业务 60 人缩为 6 人的设想 | 要求减人前先确认难单能正常处理 | <a href="https://ranchen.org/content/20260819-rancheng-article-happy-ai-transformation" title="Happy AI Transformation" aria-label="P052 Happy AI Transformation">P052</a> |
| 2026.10 | 回忆 2025 年国内研发缩编 | 积压减少后担心获客 | <a href="https://ranchen.org/content/20261028-rancheng-article-ai-transformation-layoff-window" title="2026，企业最后的裁员窗口" aria-label="P018 2026，企业最后的裁员窗口">P018</a> <a href="https://ranchen.org/content/20261023-rancheng-article-product-and-media-company" title="AI 时代创业，既要做产品公司，也要做媒体公司" aria-label="P020 AI 时代创业，既要做产品公司，也要做媒体公司">P020</a> |
| 2026.11 | 提及切换期曾熬夜交付并向老客户道歉 | 写到留下来的人同样面对工作压力 | <a href="https://ranchen.org/content/20261124-ranchen-article-stop-romanticizing-ai-transformation" title="我旗帜鲜明地反对一切浪漫化 AI 转型的表达" aria-label="P008 我旗帜鲜明地反对一切浪漫化 AI 转型的表达">P008</a> |

</div>

## 想先核对的五个问题

下面这五个问题是我读完材料后自己整理出来想试的，还没有实测过。

<div class="work-questions">
  <details><summary>积压变少时，怎么判断原因？</summary><p>选改造前后时长相同、订单类型可比的两个时段，分别核对新签、完工和取消数量，取消变多也会拉低积压。要看交付有没有变快，还得对比同类订单的交付周期。如果怀疑客户自己接走了部分工作，再去核查合同和客户反馈。</p></details>
  <details><summary>带折扣例外的报价，换人能算对吗？</summary><p>挑一笔带例外折扣的旧单，隐去原成交价，把当时用的同一版报价规则和同等条件交给没经手的同事复算一遍。结果对不上，再查差在哪一条规定，谁有权改。</p></details>
  <details><summary>看起来只在传话的岗位，撤掉会怎样？</summary><p>请那位看起来只在传话的同事讲讲，过去救过哪次急、拦下了什么问题。对照当时的记录确认，如果拿掉这次交接，哪项客户承诺会没人负责。</p></details>
  <details><summary>副业拿到第一单，扣完开销每小时挣了多少？</summary><p>先把售后和维护花掉的时间记下来，算算扣完开销后，每小时实际挣了多少钱。如果平台不再推荐，还有多少客户能直接找回来？</p></details>
  <details><summary>让 AI 给自己打高分，怎么核对？</summary><p>不要只看系统自己打的分，也别把停留时长当成好成绩，因为用户找不到答案也会停留很久。最直接的办法，是拿用户实际有没有办成事来核对。</p></details>
</div>

## 文章和讨论出处

标 P 的是陈然的署名文章，标 A、B、D 的只有匿名摘要。这些编号仅用来找出处，记录之间可能有重叠。

<div id="work-sources">
  <div id="work-query" hidden>
    <label for="work-search">查找资料</label><span id="work-count" role="status"></span>
    <div>
      <input type="search" id="work-search" placeholder="编号、文章名或关键词" autocomplete="off">
      <button id="work-clear" type="button" hidden>清空</button>
    </div>
  </div>
  <details>
    <summary>A　经营与用人（<span>5</span>）</summary>
    <ul>
      <li id="a0053" tabindex="-1"><b>A0053</b> <time datetime="2026-12">12 月</time> 优先干重要的活，对沉迷工具有所保留。</li>
      <li id="a0054" tabindex="-1"><b>A0054</b> <time datetime="2026-12">12 月</time> 针对一部分中型企业，有人建议，若想继续做下去，就要为裁掉九成人做准备，认为不减人无法转型。没说明按整个公司还是某条业务计算，也没有给期限。只是一条匿名建议，不能当成通用比例。 <a href="./#cite-a0054" class="work-back" aria-label="返回正文 A0054 的引用处">↩ 回正文</a></li>
      <li id="a0055" tabindex="-1"><b>A0055</b> <time datetime="2026-12">12 月</time> 讨论里提到一篇主张趁早调整人员规模的文章。这里只是转发。</li>
      <li id="a0056" tabindex="-1"><b>A0056</b> <time datetime="2026-12">12 月</time> 肯定出海的方向。</li>
      <li id="a0057" tabindex="-1"><b>A0057</b> <time datetime="2026-12">12 月</time> 有人觉得开拓海外客户时可以优先看利润更高的行业。</li>
    </ul>
  </details>
  <details>
    <summary>B　日常协作与个人实践（<span>26</span>）</summary>
    <ul>
      <li id="b0066" tabindex="-1"><b>B0066</b> <time datetime="2026-06">6 月</time> 自动执行前要把想达到的业务目标说清楚。</li>
      <li id="b0071" tabindex="-1"><b>B0071</b> <time datetime="2026-06">6 月</time> 将网站使用数据放回代码目录，让模型看到改动后的反馈。</li>
      <li id="b0132" tabindex="-1"><b>B0132</b> <time datetime="2026-06">6 月</time> 能不能感到模型进步，要先说清长任务怎么交付。</li>
      <li id="b0205" tabindex="-1"><b>B0205</b> <time datetime="2026-07">7 月</time> 分享关于企业 AI 转型为什么会失败的文章。</li>
      <li id="b0220" tabindex="-1"><b>B0220</b> <time datetime="2026-07">7 月</time> 替雇主把工作自动化，仍可能被替代。主张也给自己做事。</li>
      <li id="b0244" tabindex="-1"><b>B0244</b> <time datetime="2026-07">7 月</time> 跨时区、多语言团队用内部邮件助手。同事可把客户来信连同附件和往来记录一并转发给它。</li>
      <li id="b0330" tabindex="-1"><b>B0330</b> <time datetime="2026-07">7 月</time> 跨时区协作里，有人习惯会后再请同事用邮件讲清需求，便于助手跟进。</li>
      <li id="b0333" tabindex="-1"><b>B0333</b> <time datetime="2026-07">7 月</time> 会后邮件的讨论里还提过人员变动，但没有交代范围和人数，不用来推算裁员比例。</li>
      <li id="b0413" tabindex="-1"><b>B0413</b> <time datetime="2026-07">7 月</time> 询问大家副业的年度经常性收入到什么水平才愿意离职。</li>
      <li id="b0439" tabindex="-1"><b>B0439</b> <time datetime="2026-07">7 月</time> 长期需要多少全职人手，要看持续工作量。 <a href="./#cite-b0439" class="work-back" aria-label="返回正文 B0439 的引用处">↩ 回正文</a></li>
      <li id="b0463" tabindex="-1"><b>B0463</b> <time datetime="2026-07">7 月</time> 有人觉得普通人更能从工具使用者的经历中得到启发。</li>
      <li id="b0526" tabindex="-1"><b>B0526</b> <time datetime="2026-08">8 月</time> 有的检索结果绕来绕去，又回到了自己产出的内容，缺少外部反馈。</li>
      <li id="b0541" tabindex="-1"><b>B0541</b> <time datetime="2026-08">8 月</time> 有的副业还有收入，但反馈太慢，很难知道下一步该改哪里。</li>
      <li id="b0590" tabindex="-1"><b>B0590</b> <time datetime="2026-08">8 月</time> 优先解决独立赚钱这件事，再做感兴趣的事。</li>
      <li id="b0594" tabindex="-1"><b>B0594</b> <time datetime="2026-08">8 月</time> 找生意先看客流。</li>
      <li id="b0604" tabindex="-1"><b>B0604</b> <time datetime="2026-08">8 月</time> 查用户主动搜索的需求。</li>
      <li id="b0635" tabindex="-1"><b>B0635</b> <time datetime="2026-08">8 月</time> 有人打趣，工具让人更快生成文档、工单和代码，同事却要花更多时间去看。</li>
      <li id="b0658" tabindex="-1"><b>B0658</b> <time datetime="2026-08">8 月</time> 尝试让不同模型跑完日常检查、制作、测试等步骤，看谁会漏步骤。</li>
      <li id="b0714" tabindex="-1"><b>B0714</b> <time datetime="2026-09">9 月</time> 整理各模型使用的不同测试项目，比较哪些指标能放在一起看。</li>
      <li id="b0958" tabindex="-1"><b>B0958</b> <time datetime="2026-10">10 月</time> 分享谈 AI 编程如何落地的文章。</li>
      <li id="b0976" tabindex="-1"><b>B0976</b> <time datetime="2026-10">10 月</time> 认为更容易独自创造并拥有一门业务。</li>
      <li id="b0993" tabindex="-1"><b>B0993</b> <time datetime="2026-10">10 月</time> 讨论里再次提到关于大幅裁员的文章。此前的预期不能当成已经发生的事。</li>
      <li id="b0997" tabindex="-1"><b>B0997</b> <time datetime="2026-10">10 月</time> 希望用更低成本多做尝试。</li>
      <li id="b1145" tabindex="-1"><b>B1145</b> <time datetime="2026-12">12 月</time> 反思学校和职场路径如何影响对赚钱的态度。</li>
      <li id="b1206" tabindex="-1"><b>B1206</b> <time datetime="2026-12">12 月</time> 有人打算多做几个小应用看看收入，尚属设想。</li>
      <li id="b1227" tabindex="-1"><b>B1227</b> <time datetime="2026-12">12 月</time> 相比只学工具，更看重商业判断。先让生意跑通，再追求效率。</li>
    </ul>
  </details>
  <details>
    <summary>D　讨论中的不同看法（<span>9</span>）</summary>
    <ul>
      <li id="d119" tabindex="-1"><b>D119</b> <time datetime="2026-12">12 月</time> 有人说有了工具，甲方就不愿再将就乙方了。</li>
      <li id="d125" tabindex="-1"><b>D125</b> <time datetime="2026-12">12 月</time> 与 A0054 至 A0057 交流重合。</li>
      <li id="d133" tabindex="-1"><b>D133</b> <time datetime="2026-12">12 月</time> 有人觉得国内市场在缩小，自己接触到的外贸工厂却还在扩招。仅为个人观察。</li>
      <li id="d150" tabindex="-1"><b>D150</b> <time datetime="2026-12">12 月</time> 想减少一部分岗位的企业也可能在手续上卡很久，个案不能当统一规定。</li>
      <li id="d211" tabindex="-1"><b>D211</b> <time datetime="2026-12">12 月</time> 讨论中有人提议，每个观点配一件可以讲的事。</li>
      <li id="d223" tabindex="-1"><b>D223</b> <time datetime="2026-12">12 月</time> 有人说小公司减人后经营和沟通成本下降，无法判断其中有多少和 AI 有关。</li>
      <li id="d230" tabindex="-1"><b>D230</b> <time datetime="2026-12">12 月</time> 有人认为过去扩招也可能为限制对手。</li>
      <li id="d235" tabindex="-1"><b>D235</b> <time datetime="2026-12">12 月</time> 有公司减人时各部门反复争论，后来又有部门提出要招人。按部门摊指标，未必能去掉多余的中间环节。 <a href="./#cite-d235" class="work-back" aria-label="返回正文 D235 的引用处">↩ 回正文</a></li>
      <li id="d262" tabindex="-1"><b>D262</b> <time datetime="2026-12">12 月</time> 有人提到人的交接和协调成本。</li>
    </ul>
  </details>
  <details>
    <summary>P　陈然的署名文章（<span>55</span>）</summary>
    <ul>
      <li id="p000" tabindex="-1"><b>P000</b> <time datetime="2026-12-10">2026-12-10</time> <a href="https://ranchen.org/content/20261210-ranchen-article-no-obsession-with-good-products">我对做一个“好”的产品没有任何执念</a></li>
      <li id="p008" tabindex="-1" data-topics="裁员 研发 交付 客户 留任"><b>P008</b> <time datetime="2026-11-24">2026-11-24</time> <a href="https://ranchen.org/content/20261124-ranchen-article-stop-romanticizing-ai-transformation">我旗帜鲜明地反对一切浪漫化 AI 转型的表达</a></li>
      <li id="p009" tabindex="-1"><b>P009</b> <time datetime="2026-11-23">2026-11-23</time> <a href="https://ranchen.org/content/20261123-ranchen-article-road-to-one-trillion-tokens">万亿 Token 之路</a></li>
      <li id="p010" tabindex="-1"><b>P010</b> <time datetime="2026-11-22">2026-11-22</time> <a href="https://ranchen.org/content/20261122-ranchen-article-programmers-becoming-delivery-riders">硅谷 AI native 组织的新风向：程序员正在外卖骑手化</a></li>
      <li id="p011" tabindex="-1"><b>P011</b> <time datetime="2026-11-19">2026-11-19</time> <a href="https://ranchen.org/content/20261119-ranchen-article-the-real-ai-stack-i-want-end-of-2026">2026 年底我想要的真正的 AI</a></li>
      <li id="p014" tabindex="-1"><b>P014</b> <time datetime="2026-11-14">2026-11-14</time> <a href="https://ranchen.org/content/20261114-ranchen-article-mindfulness-cannot-save-ai-workers">冥想和正念，救不了 AI 时代的打工人</a></li>
      <li id="p018" tabindex="-1" data-topics="裁员 缩编 研发 渠道 成本"><b>P018</b> <time datetime="2026-10-28">2026-10-28</time> <a href="https://ranchen.org/content/20261028-rancheng-article-ai-transformation-layoff-window">2026，企业最后的裁员窗口</a></li>
      <li id="p019" tabindex="-1" data-topics="传话 项目管理 工程师 客户"><b>P019</b> <time datetime="2026-10-27">2026-10-27</time> <a href="https://ranchen.org/content/20261027-rancheng-article-how-ai-reconstructs-silicon-valley">AI 如何重构硅谷：复盘我 2025 年 6 月在一场 CEO Club 上的分享</a></li>
      <li id="p020" tabindex="-1" data-topics="项目 积压 获客 交付 渠道 VayoMed Pure Global"><b>P020</b> <time datetime="2026-10-23">2026-10-23</time> <a href="https://ranchen.org/content/20261023-rancheng-article-product-and-media-company">AI 时代创业，既要做产品公司，也要做媒体公司</a></li>
      <li id="p021" tabindex="-1" data-topics="报价 改价 定制 规则 测试 授权"><b>P021</b> <time datetime="2026-10-22">2026-10-22</time> <a href="https://ranchen.org/content/20261022-rancheng-article-ai-coding-what-matters">什么重要，什么不重要：AI Coding 落地里的 Intellectual Honesty</a></li>
      <li id="p024" tabindex="-1" data-topics="广告 考试站 充值 Tubi"><b>P024</b> <time datetime="2026-10-14">2026-10-14</time> <a href="https://ranchen.org/content/20261014-zhihu-answer-2094036866819436701">2026 年，为什么 OPC（一人公司）不再是口号，普通人又该如何抓住这波红利？</a></li>
      <li id="p028" tabindex="-1" data-topics="充值 考试站 Open Exam Prep 复购"><b>P028</b> <time datetime="2026-10-02">2026-10-02</time> <a href="https://ranchen.org/content/20261002-rancheng-article-content-site-ad-revenue">做内容站，赚广告钱：我的被动收入打法</a></li>
      <li id="p048" tabindex="-1"><b>P048</b> <time datetime="2026-08-27">2026-08-27</time> <a href="https://ranchen.org/content/20260827-rancheng-article-ai-real-priorities-information-sources">AI 时代的真优先级</a></li>
      <li id="p052" tabindex="-1" data-topics="工时 提速 报价 评估 裁员 人效 难单"><b>P052</b> <time datetime="2026-08-19">2026-08-19</time> <a href="https://ranchen.org/content/20260819-rancheng-article-happy-ai-transformation">Happy AI Transformation</a></li>
      <li id="p053" tabindex="-1" data-topics="专家 注册 交付 线索"><b>P053</b> <time datetime="2026-08-14">2026-08-14</time> <a href="https://ranchen.org/content/20260814-ranchen-article-ai-native-distributor-playbook">THE AI Native Distributor Playbook</a></li>
      <li id="p056" tabindex="-1"><b>P056</b> <time datetime="2026-07-13">2026-07-13</time> <a href="https://ranchen.org/content/20260713-rancheng-article-ai-equal-for-everyone">AI 面前人人平等</a></li>
      <li id="p057" tabindex="-1"><b>P057</b> <time datetime="2026-07-12">2026-07-12</time> <a href="https://ranchen.org/content/20260712-rancheng-article-vibe-coding-talk">Vibe Coding 从入门到进阶：校友联结实验室分享</a></li>
      <li id="p058" tabindex="-1" data-topics="分账 授权 专家 助手"><b>P058</b> <time datetime="2026-07-11">2026-07-11</time> <a href="https://ranchen.org/content/20260711-rancheng-article-ai-killed-my-tolerance-for-stupidity">AI 杀死了我容忍弱智的能力</a></li>
      <li id="p059" tabindex="-1" data-topics="重做业务 现金流"><b>P059</b> <time datetime="2026-07-04">2026-07-04</time> <a href="https://ranchen.org/content/20260704-rancheng-article-ai-transformation-will-fail-like-coal-boss-internet">企业的 AI 转型都会失败，就像煤老板做不了互联网</a></li>
      <li id="p060" tabindex="-1" data-topics="裁员 利益 分配 分账"><b>P060</b> <time datetime="2026-07-01">2026-07-01</time> <a href="https://ranchen.org/content/20260701-rancheng-article-company-does-not-need-you">你不喜欢公司，公司也不需要你</a></li>
      <li id="p061" tabindex="-1" data-topics="广告 考试站 充值 Open Exam Prep"><b>P061</b> <time datetime="2026-06-22">2026-06-22</time> <a href="https://ranchen.org/content/20260622-rancheng-article-ai-will-always-find-way-to-make-you-happy">AI 会永远找到方法让你开心</a></li>
      <li id="p062" tabindex="-1"><b>P062</b> <time datetime="2026-06-16">2026-06-16</time> <a href="https://ranchen.org/content/20260616-rancheng-article-silicon-valley-ordinary-people">硅谷普通人</a></li>
      <li id="p063" tabindex="-1"><b>P063</b> <time datetime="2026-06-16">2026-06-16</time> <a href="https://ranchen.org/content/20260616-rancheng-article-active-choice-a-or-b">去上班也是一种主动选择：是 A or B，不是 B or Not B</a></li>
      <li id="p064" tabindex="-1"><b>P064</b> <time datetime="2026-06-15">2026-06-15</time> <a href="https://ranchen.org/content/20260615-rancheng-article-200-dollar-coding-plan">200 刀的 coding plan，请无脑开</a></li>
      <li id="p066" tabindex="-1" data-topics="个人 收款 成本 复购 副业"><b>P066</b> <time datetime="2026-06-11">2026-06-11</time> <a href="https://ranchen.org/content/20260610-rancheng-article-dont-study-upgrades-on-titanic">请不要在泰坦尼克上研究如何升舱</a></li>
      <li id="p067" tabindex="-1"><b>P067</b> <time datetime="2026-06-10">2026-06-10</time> <a href="https://ranchen.org/content/20260610-rancheng-article-ai-readable-knowledge-base">过去十年创作的内容，终于变成了 AI 能读的知识库</a></li>
      <li id="p069" tabindex="-1"><b>P069</b> <time datetime="2026-06-03">2026-06-03</time> <a href="https://ranchen.org/content/20260603-rancheng-article-ai-efficiency-is-boring">AI 提效已索然无味，下半场是什么？</a></li>
      <li id="p070" tabindex="-1"><b>P070</b> <time datetime="2026-06-03">2026-06-03</time> <a href="https://ranchen.org/content/20260603-rancheng-article-dont-build-founder-ip">搞钱，就不要搞 Founder IP</a></li>
      <li id="p071" tabindex="-1"><b>P071</b> <time datetime="2026-06-03">2026-06-03</time> <a href="https://ranchen.org/content/20260603-rancheng-article-life-secret-is-beta">人生的秘密，竟然是 Beta</a></li>
      <li id="p074" tabindex="-1"><b>P074</b> <time datetime="2025-12-21">2025-12-21</time> <a href="https://ranchen.org/content/20251221-zhihu-article-1986380091756925429">“这事我能做”与“这事为何要我做”：AI 时代下的两种生存逻辑</a></li>
      <li id="p075" tabindex="-1"><b>P075</b> <time datetime="2025-12-15">2025-12-15</time> <a href="https://ranchen.org/content/20251215-zhihu-article-1984137194911339819">AI 又强了，So What？</a></li>
      <li id="p079" tabindex="-1"><b>P079</b> <time datetime="2025-11-07">2025-11-07</time> <a href="https://ranchen.org/content/20251107-zhihu-article-1970305136179012531">AI 时代，程序员的“终结”与“新生”：从“制造者”到“顾问”的思维变革</a></li>
      <li id="p086" tabindex="-1"><b>P086</b> <time datetime="2025-09-15">2025-09-15</time> <a href="https://ranchen.org/content/20250915-zhihu-answer-1951090463298818173">Alexandr Wang 和 Lecun，谁对 Meta 更重要？</a></li>
      <li id="p087" tabindex="-1"><b>P087</b> <time datetime="2025-09-12">2025-09-12</time> <a href="https://ranchen.org/content/20250912-zhihu-article-1950110752414359859">人工智能时代，我们终将成为“废人”还是“超人”？——答案或许在于你是否拥有“老板思维”</a></li>
      <li id="p088" tabindex="-1"><b>P088</b> <time datetime="2025-09-11">2025-09-11</time> <a href="https://ranchen.org/content/20250911-zhihu-article-1949643002139088665">在AI的喧嚣中，一个普通人如何自处？</a></li>
      <li id="p089" tabindex="-1"><b>P089</b> <time datetime="2025-09-10">2025-09-10</time> <a href="https://ranchen.org/content/20250910-zhihu-article-1949409825202114989">AI重构职场：再见，那个“老板是傻逼”的时代</a></li>
      <li id="p090" tabindex="-1"><b>P090</b> <time datetime="2025-09-09">2025-09-09</time> <a href="https://ranchen.org/content/20250909-zhihu-article-1948918848314118644">AI革命的终局与社会契约的重建：为何 UBI（全民基本收入）是唯一的答案</a></li>
      <li id="p092" tabindex="-1"><b>P092</b> <time datetime="2025-09-02">2025-09-02</time> <a href="https://ranchen.org/content/20250902-zhihu-article-1946469922453582720">AI革命的真正入场券：放弃“培训员工”，让“新合伙人”二次创业</a></li>
      <li id="p093" tabindex="-1"><b>P093</b> <time datetime="2025-09-01">2025-09-01</time> <a href="https://ranchen.org/content/20250901-zhihu-article-1946082346362213602">AI时代的终局：「全职员工」的消逝与「合伙人」及「小时工」的崛起</a></li>
      <li id="p096" tabindex="-1"><b>P096</b> <time datetime="2025-08-13">2025-08-13</time> <a href="https://ranchen.org/content/20250813-zhihu-article-1939324389721105458">在AI浪潮下，还在琢磨如何提升20%人效？醒醒吧，这根本不是问题的关键</a></li>
      <li id="p097" tabindex="-1"><b>P097</b> <time datetime="2025-08-12">2025-08-12</time> <a href="https://ranchen.org/content/20250812-zhihu-article-1938773973014917840">AI正在做的，200年前的纺织机早就干过了：我们这一代打工人的绝望与出路</a></li>
      <li id="p098" tabindex="-1"><b>P098</b> <time datetime="2025-08-11">2025-08-11</time> <a href="https://ranchen.org/content/20250811-zhihu-article-1938486356457288346">AI 裁员潮下，为什么我看到的真相是：所有公司都在「无限」招人？</a></li>
      <li id="p099" tabindex="-1"><b>P099</b> <time datetime="2025-08-10">2025-08-10</time> <a href="https://ranchen.org/content/20250810-zhihu-article-1938076750656538495">打工人与老板的核心区别：你真的理解“价值”吗？</a></li>
      <li id="p101" tabindex="-1"><b>P101</b> <time datetime="2025-08-04">2025-08-04</time> <a href="https://ranchen.org/content/20250804-zhihu-article-1935820433728444200">独行创业者的现金流引擎：揭秘10大可扩展被动收入的故事与战略</a></li>
      <li id="p108" tabindex="-1"><b>P108</b> <time datetime="2025-05-15">2025-05-15</time> <a href="https://ranchen.org/content/20250515-zhihu-answer-1906529898702573926">微软宣布全球裁员 6000 人，为 2023 年以来最大规模，为什么此时裁员？会对微软带来哪些影响？</a></li>
      <li id="p109" tabindex="-1"><b>P109</b> <time datetime="2025-04-30">2025-04-30</time> <a href="https://ranchen.org/content/20250430-zhihu-article-1900877262364087115">AI 时代的范式跃迁：时代红利属于 AI Native Company，而非 AI Native Product</a></li>
      <li id="p125" tabindex="-1"><b>P125</b> <time datetime="2025-03-11">2025-03-11</time> <a href="https://ranchen.org/content/20250311-zhihu-answer-122168016955">2025年，你们都有啥好的创业想法？</a></li>
      <li id="p128" tabindex="-1"><b>P128</b> <time datetime="2025-03-07">2025-03-07</time> <a href="https://ranchen.org/content/20250307-zhihu-article-28760088859">AI原生一代的崛起：当年轻程序员遇上AI编程</a></li>
      <li id="p136" tabindex="-1"><b>P136</b> <time datetime="2025-02-14">2025-02-14</time> <a href="https://ranchen.org/content/20250214-zhihu-article-23876912474">股权激励的演变：结构变迁与员工心态转变</a></li>
      <li id="p139" tabindex="-1"><b>P139</b> <time datetime="2025-02-09">2025-02-09</time> <a href="https://ranchen.org/content/20250209-zhihu-article-22648574991">AI时代下CTO角色的演变与挑战</a></li>
      <li id="p157" tabindex="-1"><b>P157</b> <time datetime="2025-01-14">2025-01-14</time> <a href="https://ranchen.org/content/20250114-zhihu-article-17847003996">8个角度带你理解 Employee vs Business Owner 对比 Mindset 区别到底有多大？</a></li>
      <li id="p179" tabindex="-1"><b>P179</b> <time datetime="2024-12-08">2024-12-08</time> <a href="https://ranchen.org/content/20241208-zhihu-answer-50932743963">创业不知道走什么路线?</a></li>
      <li id="p207" tabindex="-1"><b>P207</b> <time datetime="2024-06-17">2024-06-17</time> <a href="https://ranchen.org/content/20240617-zhihu-answer-3533785319">人工智能的发展是否会导致大量失业并引发社会问题？</a></li>
      <li id="p211" tabindex="-1"><b>P211</b> <time datetime="2024-06-10">2024-06-10</time> <a href="https://ranchen.org/content/20240610-zhihu-article-702421124">人到30，中年危机的提前到来</a></li>
      <li id="p250" tabindex="-1" data-topics="标准化 成本"><b>P250</b> <time datetime="2022-12-31">2022-12-31</time> <a href="https://ranchen.org/content/20221231-zhihu-article-594137486">2022 还可以吧</a></li>
    </ul>
  </details>
</div>
