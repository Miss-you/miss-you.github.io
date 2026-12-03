本文件记录 `scripts/verify.sh`、Hugo 构建、字数统计、前端工具与浏览器验收相关的问题和错题。维护规则见 [AGENTS.md](AGENTS.md)，模块索引见 [faq.md](../faq.md)。

## 常见问题

<a id="missing-lang-wordcount"></a>
### 中文文章字数显示为少量 `words`

- **现象**：中文文章在列表页或 `check-wordcount.sh` 中显示类似 `1 min · 131 words` 而非 `XXXX 字`。
- **原因**：文章 front matter 缺少 `lang: zh`，导致 Hugo 按英文分词统计字数。
- **处理**：在文章 front matter 补齐 `lang: zh`（英文为 `lang: en`），然后运行 `python3 check-posts.py` 和 `./check-wordcount.sh` 验证。
- **次数**：1（初始收录自根 AGENTS.md）
- **详情**：[AGENTS.md](../../../AGENTS.md)

## 错题

暂无。
