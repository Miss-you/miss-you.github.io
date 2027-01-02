本文件记录 `scripts/verify.sh`、Hugo 构建、字数统计、前端工具与浏览器验收相关的问题和错题。维护规则见 [AGENTS.md](AGENTS.md)，模块索引见 [faq.md](../faq.md)。

## 常见问题

<a id="missing-lang-wordcount"></a>
### 中文文章字数显示为少量 `words`

- **现象**：中文文章在列表页或 `check-wordcount.sh` 中显示类似 `1 min · 131 words` 而非 `XXXX 字`。
- **原因**：文章 front matter 缺少 `lang: zh`，导致 Hugo 按英文分词统计字数。
- **处理**：在文章 front matter 补齐 `lang: zh`（英文为 `lang: en`），然后运行 `python3 check-posts.py` 和 `./check-wordcount.sh` 验证。
- **次数**：1（初始收录自根 AGENTS.md）
- **详情**：[AGENTS.md](../../../AGENTS.md)

<a id="draft-preview-output"></a>
### 本地预览后，生产 SEO 检查报草稿有多个一级标题

- **现象**　运行带 `-D` 的 Hugo 预览后，`verify.sh` 的 `single-h1` 检查报错，报错文件对应的文章却都标有 `draft: true`。
- **原因**　预览和生产构建共用了 `public/`。生产构建没有清除上次预览留下的草稿页面，SEO 检查仍会扫描这些文件。
- **处理**　停止预览，确认 `public/` 只含生成物后将它移到独立目录，再运行 `./scripts/verify.sh --with-browser`。也可以在预览时用 `hugo server -D --buildFuture --renderToMemory` 隔离输出。
- **次数**　1（2027 年 1 月 2 日验证分享会页面时，隔离输出后 4 篇草稿的报错全部消失）
- **详情**　[验证脚本](../../../scripts/verify.sh) 与 [SEO 检查](../../../scripts/check-seo.py)

## 错题

暂无。
