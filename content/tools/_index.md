+++
title = "Tools · 常用小工具"
description = "本地文本对比、Unix 时间戳转换等常用小工具。"
layout = "single"
lang = "zh"
+++

欢迎来到 **Yousa Driven Development** 的工具台。这里会陆续放上一些日常开发/写作/排查时常用的小工具。  

<div class="tool-card">
  <h2>职场作战风格测试 · 陆军还是海军？</h2>
  <p>12 道打工人都遇过的真实两难局，没有标准答案。2 分钟测出你更适合守大盘（陆军）还是闯新坑（海军），顺便看看换个业务阶段最容易在哪翻车。纯本地算分，支持保存 PNG 分享卡。</p>
  <p><a class="cursor-btn" href="/tools/workstyle-quiz/">开始测测 ↗</a></p>
</div>

<div class="tool-card">
  <h2>文本对比 · 预览版</h2>
  <p>实时编辑与合并，并排/单栏视图，文件导入和报告导出。也可比较 JSON、文档和图片。浏览器本地处理，默认不自动保存文本。</p>
  <p><a class="cursor-btn" href="/tools/text-diff-preview/">打开预览版 ↗</a></p>
</div>

<div class="tool-card">
  <h2>文本对比</h2>
  <p>并排比较两份文本，标出行级和行内变化。纯前端计算，文本不上传、不自动保存。</p>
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

<script>
  (() => {
    const unixInput = document.getElementById("unixInput");
    const dateInput = document.getElementById("dateInput");
    const isoResult = document.getElementById("isoResult");
    const localResult = document.getElementById("localResult");
    const unixSeconds = document.getElementById("unixSeconds");
    const unixMillis = document.getElementById("unixMillis");

    const toHuman = () => {
      const raw = unixInput.value.trim();
      if (!raw) return;
      let num = Number(raw);
      if (Number.isNaN(num)) return;
      if (raw.length === 10) num = num * 1000;
      const date = new Date(num);
      if (isNaN(date.getTime())) return;

      dateInput.value = new Date(num - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      isoResult.textContent = date.toISOString();
      localResult.textContent = date.toLocaleString();
      unixSeconds.textContent = Math.floor(num / 1000);
      unixMillis.textContent = num;
    };

    const toUnix = () => {
      if (!dateInput.value) return;
      const date = new Date(dateInput.value);
      const ms = date.getTime();
      if (isNaN(ms)) return;
      unixInput.value = Math.floor(ms / 1000);
      isoResult.textContent = date.toISOString();
      localResult.textContent = date.toLocaleString();
      unixSeconds.textContent = Math.floor(ms / 1000);
      unixMillis.textContent = ms;
    };

    const fillNow = () => {
      const now = Date.now();
      unixInput.value = Math.floor(now / 1000);
      dateInput.value = new Date(now - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
      toHuman();
    };

    document.getElementById("btnToHuman").addEventListener("click", toHuman);
    document.getElementById("btnToUnix").addEventListener("click", toUnix);
    document.getElementById("btnNow").addEventListener("click", fillNow);

    unixInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") toHuman();
    });
    dateInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") toUnix();
    });

    fillNow();
  })();
</script>
