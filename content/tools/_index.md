+++
title = "Tools · 常用小工具"
description = "本地文本对比、Unix 时间戳转换等常用小工具。"
layout = "single"
lang = "zh"
+++

欢迎来到 **Yousa Driven Development** 的工具台。这里会陆续放上一些日常开发/写作/排查时常用的小工具。  

<div class="tool-card">
  <h2>跨时区约时间</h2>
  <p>默认提供北京、洛杉矶、纽约时区快捷切换，在 00:00–24:00（30 分钟一格，支持快捷选段和矩形框选）选好可用时间后生成分享链接；朋友打开一键勾选或微调，自动匹配双方都合适的时间。纯前端本地运行。</p>
  <p><a class="cursor-btn" href="/tools/timezone-meet/">开始约时间 ↗</a></p>
</div>

<div class="tool-card">
  <h2>职场作战风格测试 · 陆军还是海军？</h2>
  <p>12 道打工人都遇过的真实两难局，没有标准答案。2 分钟测出你更适合守大盘（陆军）还是闯新坑（海军），顺便看看换个业务阶段最容易在哪翻车。纯本地算分，支持保存 PNG 分享卡。</p>
  <p><a class="cursor-btn" href="/tools/workstyle-quiz/">开始测测 ↗</a></p>
</div>

<div class="tool-card">
  <h2>文本对比</h2>
  <p>实时编辑与合并，并排/单栏视图，文件导入和报告导出。也可比较 JSON、文档和图片。浏览器本地处理，默认不自动保存文本。</p>
  <p><a class="cursor-btn" href="/tools/text-diff/">打开文本对比器 ↗</a></p>
</div>

<div class="tool-card" id="unix-time">
  <h2>Unix 时间戳转换</h2>
  <p>支持秒/毫秒时间戳自动识别，也可以把日期字符串转换回 Unix 时间。</p>

  <div class="tool-grid">
    <label>
      <span>Unix 时间戳</span>
      <input id="unixInput" type="text" placeholder="例如 1719897600 或 1719897600000" />
    </label>
    <label>
      <span>日期时间 (本地时区)</span>
      <input id="dateInput" type="datetime-local" />
    </label>
  </div>

  <div class="tool-actions">
    <button class="cursor-btn" id="btnToHuman">↗ 转成可读时间</button>
    <button class="cursor-btn cursor-btn--ghost" id="btnToUnix">↘ 转回 Unix 时间</button>
    <button class="cursor-btn cursor-btn--ghost" id="btnNow">⏱ 当前时间</button>
  </div>

  <div class="tool-result">
    <p><strong>ISO 8601:</strong> <span id="isoResult">-</span></p>
    <p><strong>本地字符串:</strong> <span id="localResult">-</span></p>
    <p><strong>Unix 秒:</strong> <span id="unixSeconds">-</span></p>
    <p><strong>Unix 毫秒:</strong> <span id="unixMillis">-</span></p>
  </div>
</div>
